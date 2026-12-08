import {rateReading} from '../../lib/watershed-rating.js';
import {readingValue,temperatureAlertText} from './rule-values.js';
import {ApiError,all,first,run,decodeReading,decodeRule,parse,now} from './app-common.js';
import {stations} from './app-data.js';
import {alertDashboardUrl,publicAlertAllowed} from './rules.js';
export async function sendEmail(env,to,subject,text,idempotencyKey){
 if(env.ALERTS_ENABLED!=='true')throw new ApiError('Email delivery is disabled in this environment',503);
 if(!env.EMAIL_PROVIDER_KEY||!env.EMAIL_SENDER)throw new ApiError('Email delivery unavailable',503);
 const response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(7000),headers:{Authorization:'Bearer '+env.EMAIL_PROVIDER_KEY,'Content-Type':'application/json',...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},body:JSON.stringify({from:env.EMAIL_SENDER,to:[to],subject,text})});
 const result=await response.json();if(!response.ok||!result.id)throw new ApiError('Email provider rejected request',503);
 return result.id;
}
function alertText(rule,reading,value,curve,origin){
 let subject=`${rule.station_name} alert: ${rule.parameter} ${value} (${rule.direction} ${rule.threshold})`;
 let body=`${rule.station_name}\n${rule.parameter}: ${value}\nThreshold: ${rule.direction} ${rule.threshold}\nMeasured: ${new Date(reading.observed_at).toISOString()}\n`;
 if(rule.parameter==='temperature_c')({subject,body}=temperatureAlertText(rule,value,reading.observed_at));
 if(rule.parameter==='battery_percent'){
  subject=`${rule.station_name} alert: Battery ${value}% (${rule.direction} ${rule.threshold}%)`;
  body=`${rule.station_name}\nBattery: ${value}%\nThreshold: ${rule.direction} ${rule.threshold}%\nMeasured: ${new Date(reading.observed_at).toISOString()}\n`;
 }
 if(rule.parameter==='discharge_cfs'){
  const rated=rateReading(reading,curve);
  body+=`Stage: ${reading.metrics.water_level_ft} ft\nRating curve: v${rated.rating_curve_version}; ${rated.discharge_rating_status}\nDischarge is estimated from stage.\n`;
 }
 if(!body.includes('Dashboard:'))body+='Dashboard: '+alertDashboardUrl(rule)+'\n';
 return {subject:'Moab Watersheds: '+subject,body};
}
export async function evaluateQueue(env,limit=50){
 const db=env.DB,readings=await all(db,"SELECT o.*,q.reading_id FROM native_ingest_alert_queue q JOIN creek_observations o ON o.source_id=q.reading_id WHERE q.status='pending' ORDER BY q.reading_id LIMIT ?",limit);
 if(!readings.length)return {processed:0};
 const [rawRules,list]=await Promise.all([all(db,"SELECT * FROM alert_rules WHERE enabled=1 AND json_array_length(recipients)>0 AND parameter!='offline_hours'"),stations(db,true)]);
 const rules=rawRules.map(decodeRule),curves=new Map(list.filter(s=>s.rating_curve?.active===true).map(s=>[s.node_num,s.rating_curve]));
 for(const raw of readings){
  const reading=decodeReading(raw),age=Date.now()-Date.parse(reading.observed_at),statements=[];
  if(Number.isFinite(age)&&age<=3*3600000&&age>=-5*60000&&reading.telemetry_type!=='mx2501')for(const rule of rules.filter(r=>r.node_num===reading.node_num)){
   const curve=curves.get(reading.node_num),value=readingValue(reading,rule.parameter,curve);if(value===null)continue;
   const text=alertText(rule,reading,value,curve,env.APP_ORIGIN);
   statements.push(db.prepare('INSERT INTO native_alert_evaluations(reading_id,rule_id,revision,value,observed_at,subject,body) VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(reading.source_id,rule.id,rule.revision,value,reading.observed_at,text.subject,text.body));
  }
  statements.push(db.prepare("UPDATE native_ingest_alert_queue SET status='processed' WHERE reading_id=?").bind(reading.source_id));
  await db.batch(statements);
 }
 return {processed:readings.length};
}
export async function evaluateOffline(env){
 const rows=await all(env.DB,"SELECT r.*,COALESCE((SELECT MAX(o.received_at) FROM creek_observations o WHERE o.node_num=r.node_num),r.created_at) AS last_received FROM alert_rules r WHERE enabled=1 AND parameter='offline_hours' AND json_array_length(recipients)>0");
 let changed=0;
 for(const rule of rows){
  const time=Date.parse(rule.last_received);if(!Number.isFinite(time))continue;
  const age=Math.max(0,(Date.now()-time)/3600000),offline=age>=rule.threshold;
  if(Boolean(rule.active)===offline)continue;
  const subject=`Moab Watersheds: ${rule.station_name} has not delivered telemetry for ${rule.threshold} hours`;
  const body=`${rule.station_name} has not delivered telemetry for ${age.toFixed(1)} hours.\nAlert threshold: ${rule.threshold} hours.\nLast received packet: ${new Date(time).toISOString()}\nThis email is sent once per outage and resets after new telemetry is received.\nDashboard: ${alertDashboardUrl(rule)}\n`;
  await run(env.DB,'INSERT INTO native_offline_evaluations(rule_id,revision,last_received,offline,subject,body) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING',rule.id,rule.revision,rule.last_received,Number(offline),subject,body);changed++;
 }
 return {checked:rows.length,changed};
}
export async function dispatch(env,limit=4){
 if(env.ALERTS_ENABLED!=='true')return {sent:0,configured:Boolean(env.EMAIL_PROVIDER_KEY),disabled:true};
 await run(env.DB,`UPDATE alert_deliveries SET status='cancelled',error='Rule disabled, deleted, or recipient removed'
  WHERE status IN ('pending','sending') AND NOT EXISTS(SELECT 1 FROM alert_rules r,json_each(r.recipients) e WHERE r.id=alert_deliveries.rule_id AND e.value=alert_deliveries.recipient AND (r.enabled=1 OR (alert_deliveries.reading_id IS NULL AND (alert_deliveries.subject LIKE 'Test:%' OR alert_deliveries.subject LIKE 'Moab Watersheds test:%'))))`);
 let sent=0;
 for(let i=0;i<limit;i++){
  const row=await first(env.DB,`UPDATE alert_deliveries SET status='sending',attempts=attempts+1,next_attempt_at=?
   WHERE id=(SELECT id FROM alert_deliveries WHERE status IN ('pending','sending') AND julianday(next_attempt_at)<=julianday(?) ORDER BY id LIMIT 1)
   RETURNING *`,new Date(Date.now()+120000).toISOString(),now());
  if(!row)break;
  if(Date.now()-Date.parse(row.created_at)>23*3600000){await run(env.DB,"UPDATE alert_deliveries SET status='failed',error='Retry window expired; review before resending' WHERE id=?",row.id);continue;}
  const rule=await first(env.DB,'SELECT * FROM alert_rules WHERE id=?',row.rule_id);
  if(!rule||(rule.owner_email&&(!publicAlertAllowed(rule)||row.recipient!==rule.owner_email))){await run(env.DB,"UPDATE alert_deliveries SET status='cancelled',error='Invalid public subscription scope or missing rule' WHERE id=?",row.id);continue;}
  try{
   const body=String(row.body).replace(/^Dashboard: .*$/gm,'Dashboard: '+alertDashboardUrl(rule));
   const providerId=await sendEmail(env,row.recipient,row.subject,body,'watershed-alert-'+row.id);
   await run(env.DB,"UPDATE alert_deliveries SET status='sent',sent_at=?,provider_id=?,error=NULL WHERE id=?",now(),providerId,row.id);sent++;
  }catch{
   await run(env.DB,"UPDATE alert_deliveries SET status=?,error='Email send failed; check service credentials and sender',next_attempt_at=? WHERE id=?",row.attempts>=10?'failed':'pending',new Date(Date.now()+300000).toISOString(),row.id);
  }
 }
 return {sent,configured:Boolean(env.EMAIL_PROVIDER_KEY)};
}
export async function processAlerts(env){const evaluation=await evaluateQueue(env);const offline=await evaluateOffline(env);const delivery=await dispatch(env);return {...evaluation,offline,...delivery};}
export async function latestRuleValue(db,rule){
 const station=await first(db,'SELECT rating_curve FROM creek_stations WHERE node_num=?',rule.node_num),curve=station?.rating_curve?parse(station.rating_curve):null;
 const rows=await all(db,'SELECT source_id AS id,* FROM creek_observations WHERE node_num=? ORDER BY observed_at DESC,source_id DESC LIMIT 50',rule.node_num);
 for(const raw of rows){const row=decodeReading(raw);if(row.telemetry_type==='mx2501')continue;const value=readingValue(row,rule.parameter,curve?.active===true?curve:null);if(value!==null)return {reading:rateReading(row,curve),value};}
 throw new ApiError('No usable current value is available for this rule');
}
