import {ApiError,json,all,first,run,decodeRule,now,parse} from './app-common.js';
import {owner,ownerCookie,clearOwnerCookie,secureEqual,normalizeEmails,rateLimit} from './app-auth.js';
import {STATIONS,PARAMETERS,validateRule,storedRule,displayRule,alertDashboardUrl,publicAlertAllowed} from './rules.js';
import {dispatch,latestRuleValue} from './app-alerts.js';
import {KNOWN_STATIONS} from '../../lib/ingest-packet.js';
const BATTERY_WINDOWS=[24,168,720,2160];
async function batteryHistory(db,hours,days){
 const bucket=days?(days===7?7200:days===30?21600:43200):(hours===24?1800:hours===168?7200:hours===720?21600:43200);
 const rows=await all(db,`WITH values_found AS(SELECT o.node_num,o.observed_at,COALESCE(json_extract(o.metrics,'$.battery_level'),json_extract(o.metrics,'$.battery_percent'),json_extract(o.metrics,'$.battery_pct')) AS battery FROM creek_observations o JOIN creek_stations s USING(node_num) WHERE s.enabled=1 AND o.telemetry_type='device' AND o.observed_at>=? AND (o.node_num!=1252758033 OR o.observed_at>='2026-12-07T00:00:00Z')),
   ranked AS(SELECT node_num,observed_at,CAST(battery AS REAL) AS percent,ROW_NUMBER() OVER(PARTITION BY node_num,CAST(unixepoch(observed_at)/? AS INTEGER) ORDER BY observed_at DESC) AS rank FROM values_found WHERE typeof(battery) IN ('integer','real') AND battery BETWEEN 0 AND 100)
   SELECT node_num,observed_at,percent FROM ranked WHERE rank=1 ORDER BY node_num,observed_at`,new Date(Date.now()-hours*3600000).toISOString(),bucket);
 return {...(days?{days}:{hours}),sampled_hours:bucket/3600,generated_at:now(),series:[...STATIONS.filter(([id])=>id!==1222051909),[4294967400,'SPRK']].map(([id,name])=>({node_num:id,name,source:'watersheds',points:rows.filter(r=>r.node_num===id).map(r=>({at:r.observed_at,percent:r.percent}))}))};
}
export async function admin(request,env,body={}){
 if(body.action==='login'&&request.method==='POST'){
  await rateLimit(request,env,'owner-login',20,600);
  if(typeof body.password!=='string'||body.password.length>256||!await secureEqual(body.password,env.OWNER_PASSWORD))throw new ApiError('Incorrect owner password',401);
  return json({ok:true,authenticated:true},200,{'Set-Cookie':await ownerCookie(env)});
 }
 if(!await owner(request,env))throw new ApiError('Sign in to manage alerts',401);
 if(request.method==='GET'&&new URL(request.url).searchParams.get('auth_probe')==='1')return json({ok:true,authenticated:true});
 if(body.action==='logout')return json({ok:true},200,{'Set-Cookie':clearOwnerCookie()});
 const db=env.DB;
 if(request.method==='GET'){
  const [rules,history,control]=await Promise.all([all(db,'SELECT * FROM alert_rules ORDER BY id'),all(db,'SELECT id,rule_id,recipient,subject,status,attempts,error,created_at,sent_at FROM alert_deliveries ORDER BY id DESC LIMIT 50'),first(db,'SELECT * FROM cc01_gateway_control WHERE id=1')]);
  return json({ok:true,rules:rules.map(r=>displayRule(decodeRule(r))),temperature_unit:'F',history,email:{configured:Boolean(env.EMAIL_PROVIDER_KEY&&env.EMAIL_SENDER),sender:env.EMAIL_SENDER||''},stations:STATIONS,parameters:PARAMETERS,gateway_control:control});
 }
 if(body.action==='battery_history_hours'){
  const hours=Number(body.hours);if(!BATTERY_WINDOWS.includes(hours))throw new ApiError('Choose 24 hours, 7 days, 30 days, or 90 days');
  return json({ok:true,...await batteryHistory(db,hours)});
 }
 if(body.action==='battery_history'){
  const days=Number(body.days);if(![7,30,60].includes(days))throw new ApiError('Choose 7, 30, or 60 days');
  return json({ok:true,...await batteryHistory(db,days*24,days)});
 }
 if(body.action==='save_gateway_control'){
  const node=Number(body.authorized_admin_node);if(typeof body.water_enabled!=='boolean'||!Number.isSafeInteger(node)||node<1||node>4294967295)throw new ApiError('Choose WATER READ on/off and an authorized Meshtastic node ID');
  const row=await first(db,'UPDATE cc01_gateway_control SET water_enabled=?,hobo_enabled=0,authorized_admin_node=?,version=version+1,updated_at=? WHERE id=1 RETURNING version',Number(body.water_enabled),node,now());
  if(!row)throw new ApiError('Gateway control not initialized',503);return json({ok:true,version:row.version});
 }
 if(body.action==='save_rule'){
  let rule;try{rule=validateRule(storedRule(body));}catch(e){throw new ApiError(e.message);}
  rule.station_name=KNOWN_STATIONS.get(rule.node_num)||rule.station_name;
  let emails=normalizeEmails(body.recipients||[]);
  if(body.id){const existing=await first(db,'SELECT owner_email FROM alert_rules WHERE id=?',Number(body.id));if(existing?.owner_email){if(![1949224949,1252758033,2004386937,2425602407,1222051909,1577197109].includes(rule.node_num))throw new ApiError('Public subscriptions must use a public station',403);if(emails.length!==1||emails[0]!==existing.owner_email)throw new ApiError('Public subscriptions must retain their verified email address');}}
  const recipients=JSON.stringify(emails);
  if(body.id){
   const row=await first(db,'UPDATE alert_rules SET node_num=?,station_name=?,parameter=?,direction=?,threshold=?,reset_value=?,enabled=?,recipients=?,active=0,last_observed_at=?,updated_at=?,revision=revision+1 WHERE id=? RETURNING id',rule.node_num,rule.station_name,rule.parameter,rule.direction,rule.threshold,rule.reset_value,Number(rule.enabled),recipients,now(),now(),Number(body.id));
   if(!row)throw new ApiError('Rule not found',404);
  }else await run(db,"INSERT INTO alert_rules(id,node_num,station_name,parameter,direction,threshold,reset_value,enabled,recipients,last_observed_at) SELECT (SELECT next_id FROM app_sequences WHERE name='alert_rules'),?,?,?,?,?,?,?,?,?",rule.node_num,rule.station_name,rule.parameter,rule.direction,rule.threshold,rule.reset_value,Number(rule.enabled),recipients,now());
  return json({ok:true});
 }
 if(body.action==='delete_rule'){await run(db,'DELETE FROM alert_rules WHERE id=?',Number(body.id));return json({ok:true});}
 if(['test','station_update'].includes(body.action)){
  const raw=await first(db,'SELECT * FROM alert_rules WHERE id=?',Number(body.id));if(!raw)throw new ApiError('Rule not found',404);
  const rule=decodeRule(raw);if(!rule.recipients.length)throw new ApiError('Save at least one recipient first');
  if(rule.owner_email&&(!publicAlertAllowed(rule)||rule.recipients.length!==1||rule.recipients[0]!==rule.owner_email))throw new ApiError('Invalid public subscription scope',403);
  if(!env.EMAIL_PROVIDER_KEY)throw new ApiError('Connect the email service first');
  if(env.ALERTS_ENABLED!=='true')throw new ApiError('Email delivery is disabled in this environment',503);
  let subject,content,readingId=null,value,unit;
  if(body.action==='test'){
   const recent=await first(db,"SELECT id FROM alert_deliveries WHERE rule_id=? AND reading_id IS NULL AND julianday(created_at)>julianday('now','-1 minute') LIMIT 1",rule.id);if(recent)throw new ApiError('Wait one minute before another test');
   subject='Moab Watersheds test: '+rule.station_name;content='Your Moab Watersheds email notifications are connected. This is a test, not a threshold event.\n\nDashboard: '+alertDashboardUrl(rule)+'\n';
  }else{
   const latest=await latestRuleValue(db,rule);value=latest.value;readingId=latest.reading.id;
   if(rule.parameter==='temperature_c')value=value*9/5+32;
   unit=rule.parameter==='discharge_cfs'?' cfs':rule.parameter==='water_level_ft'?' ft':rule.parameter==='temperature_c'?' °F':rule.parameter==='battery_percent'?'%':' hours';
   subject='Watershed update: '+rule.station_name;content=`${rule.station_name} update\n\nLatest ${PARAMETERS[rule.parameter]}: ${value}${unit}\nObserved: ${latest.reading.observed_at}\nDashboard: ${alertDashboardUrl(rule)}\n`;
  }
  await db.batch(rule.recipients.map(email=>db.prepare('INSERT INTO alert_deliveries(rule_id,reading_id,recipient,subject,body) VALUES(?,?,?,?,?) ON CONFLICT(rule_id,reading_id,recipient) DO NOTHING').bind(rule.id,readingId,email,subject,content)));
  return json({ok:true,...(value!==undefined?{value,unit}:{}),...await dispatch(env,20)});
 }
 throw new ApiError('Unknown action');
}
