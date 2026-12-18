import {active} from './v2.js';
import {deliverNtfy} from './notifications.js';
export const GW='heltec-fishlake', NODE=3257761772;
export const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff'}});
export const failure=(error,status=400)=>json({error},status);
export const rows=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
export const config=env=>env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_sentinel_config WHERE gateway_id=?').bind(GW).first();
export const assignment=env=>env.FISHLAKE_DB.prepare('SELECT o.*,x.station_name FROM fishlake_operations o JOIN fishlake_runtime x ON x.id=1 WHERE o.gateway_id=?').bind(GW).first();
export const audit=(env,actor,action,detail)=>env.FISHLAKE_DB.prepare('INSERT INTO fishlake_actions(id,actor,action,detail) VALUES(?,?,?,?)').bind(crypto.randomUUID(),actor,action,JSON.stringify(detail)).run();
export function canRead(actor,a){return !!actor&&!!a&&(actor.role==='admin'||actor.clients?.includes(a.client_id));}
export function sourceSnapshots(records,automaticOnly=false){
 const after=(a,b)=>{const delta=(a-b)>>>0;return delta!==0&&delta<0x80000000;};
 const fields=r=>{const p=r.seq!=null&&r.up_ms!=null?r:typeof r.payload==='string'?JSON.parse(r.payload):r.payload||r;return {seq:r.seq??p.seq,up:r.node_uptime_ms??r.up_ms??p.up_ms,reason:r.reason??p.reason};};
 let current=null,known=null;
 for(const record of [...records].sort((a,b)=>String(a.received_at||'').localeCompare(String(b.received_at||''))||(a.id||0)-(b.id||0))){
  if(automaticOnly&&record.reason==='DM')continue;
  const incoming=fields(record),previous=current&&fields(current);
  const newer=!previous||(incoming.reason==='BOOT'&&incoming.seq<previous.seq&&incoming.up<previous.up)||
   (incoming.up!==previous.up?after(incoming.up,previous.up):after(incoming.seq,previous.seq));
  if(newer){current=record;if(record.state!=='UNKNOWN')known=record;}
 }
 return {current,known};
}
export function observationTime(d,now=Date.now()){
 const inferred=now-d.age_ms,reported=d.received_utc*1000;
 // Never let a future/broken gateway clock suppress later real observations.
 return new Date(reported>=1700000000000&&reported<=now+60000?Math.min(reported,inferred):inferred).toISOString();
}
// One compact read for stable operation; no history is read on a normal cron.
export async function runtimeContext(env){
 return env.FISHLAKE_DB.prepare(`SELECT x.*,o.client_id,o.station_id,o.notifications_enabled,o.offline_minutes,o.gateway_offline_minutes,
 r.node_num,r.node_since,h.received_at AS health_at,n.enabled AS ntfy_enabled,n.topic AS ntfy_topic,n.verified_topic,
 EXISTS(SELECT 1 FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL) AS alarm_open,
 EXISTS(SELECT 1 FROM fishlake_alerts WHERE kind='station-offline' AND closed_at IS NULL) AS station_open,
 EXISTS(SELECT 1 FROM fishlake_alerts WHERE kind='gateway-offline' AND closed_at IS NULL) AS gateway_open,
 EXISTS(SELECT 1 FROM fishlake_pump_alerts WHERE kind='pump-telemetry-overdue' AND node_num=r.node_num AND closed_at IS NULL AND retired_at IS NULL) AS overdue_open,
 EXISTS(SELECT 1 FROM fishlake_subscriber_deliveries d WHERE d.client_id=o.client_id AND d.sent_at IS NULL AND d.cancelled_at IS NULL AND (d.claim_until IS NULL OR d.claim_until<CURRENT_TIMESTAMP)) AS email_due,
 EXISTS(SELECT 1 FROM fishlake_ntfy_outbox WHERE topic=n.topic AND sent_at IS NULL AND due_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now') AND (claim_until IS NULL OR claim_until<=strftime('%Y-%m-%dT%H:%M:%fZ','now'))) AS ntfy_due
 FROM fishlake_runtime x JOIN fishlake_operations o ON o.gateway_id='heltec-fishlake'
 JOIN fishlake_registry_applied r ON r.gateway_id=o.gateway_id
 LEFT JOIN fishlake_sentinel_health h ON h.gateway_id=o.gateway_id JOIN fishlake_ntfy_settings n ON n.id=1 WHERE x.id=1`).first();
}
export async function acceptAlarm(env,d,a){
 a=a||await assignment(env);if(!a)throw Error('Fishlake station assignment missing');
 const at=observationTime(d),now=new Date().toISOString();
 return env.FISHLAKE_DB.prepare('INSERT OR IGNORE INTO '+(d.node===NODE?'fishlake_events':'fishlake_dynamic_events')+'(gateway_id,station_id,node_num,packet_id,seq,up_ms,state,reason,observed_at,received_at,payload) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
 .bind(GW,a.station_id,d.node,d.packet_id,d.seq,d.up_ms,d.state,d.reason,at,now,JSON.stringify(d)).run();
}
async function initializeAlarm(env,c){
 if(c.alarm_ready)return c;
 const table=c.node_num===NODE?'fishlake_events':'fishlake_dynamic_events';
 const history=c.node_num===null?[]:await rows(env.FISHLAKE_DB,`SELECT id,node_num,seq,up_ms,state,reason,observed_at,received_at FROM ${table} WHERE node_num=? AND (? IS NULL OR observed_at>=?) ORDER BY received_at DESC,id DESC LIMIT 256`,c.node_num,c.node_since,c.node_since);
 const {current,known}=sourceSnapshots(history,true);
 await env.FISHLAKE_DB.prepare('UPDATE fishlake_runtime SET alarm_ready=1,alarm_current=?,alarm_known=? WHERE id=1 AND alarm_ready=0 AND alarm_gen=?').bind(current?JSON.stringify(current):null,known?JSON.stringify(known):null,c.alarm_gen).run();
 return runtimeContext(env);
}
const stale=(at,minutes,now)=>!!at&&now-Date.parse(at)>minutes*60000;
async function setAlarm(env,c,kind,on,was,now){
 if(on===was)return false;
 const db=env.FISHLAKE_DB,stamp=new Date(now).toISOString();
 // Refuse stale evaluations if the relevant source changed while awaiting D1.
 const guard=kind==='gateway-offline'?"(SELECT received_at FROM fishlake_sentinel_health WHERE gateway_id='heltec-fishlake') IS ?":'EXISTS(SELECT 1 FROM fishlake_runtime WHERE id=1 AND alarm_gen=?)';
 const arg=kind==='gateway-offline'?c.health_at:c.alarm_gen;
 if(on)await db.prepare('INSERT OR IGNORE INTO fishlake_alerts(id,kind,opened_at) SELECT ?,?,? WHERE '+guard+' AND NOT EXISTS(SELECT 1 FROM fishlake_alerts WHERE kind=? AND closed_at IS NULL)').bind(crypto.randomUUID(),kind,stamp,arg,kind).run();
 else await db.prepare('UPDATE fishlake_alerts SET closed_at=? WHERE kind=? AND closed_at IS NULL AND '+guard).bind(stamp,kind,arg).run();
 return true;
}
export async function evaluateAlerts(env,now=Date.now(),scope='all'){
 let c=await runtimeContext(env);if(!c)return;
 let changed=false;
 if(scope==='all'||scope==='alarm'||!c.alarm_ready){
  if(!c.alarm_ready){c=await initializeAlarm(env,c);changed=true;}
  if(c.alarm_ready){
   const latest=c.alarm_current&&JSON.parse(c.alarm_current),known=c.alarm_known&&JSON.parse(c.alarm_known);
   if(known)changed=await setAlarm(env,c,'alarm',known.state==='ALARM',!!c.alarm_open,now)||changed;
   if(latest||c.node_num!==null&&c.node_since)
    changed=await setAlarm(env,c,'station-offline',stale(latest?.observed_at||c.node_since,c.offline_minutes,now),!!c.station_open,now)||changed;
  }
 }
 if((scope==='all'||scope==='health')&&c.health_at)changed=await setAlarm(env,c,'gateway-offline',stale(c.health_at,c.gateway_offline_minutes,now),!!c.gateway_open,now)||changed;
 // A changed assignment or config must be reconciled even if the only packet is a heartbeat.
 if(scope==='all'||scope==='pump'||c.pump_gen!==c.pump_done){
  changed=await evaluatePumpAlerts(env,c,now)||changed;
 }
 if(changed)c=await runtimeContext(env);
 await deliverAlerts(env,c);
}
export async function evaluatePumpAlerts(env,c,now=Date.now()){
 const db=env.FISHLAKE_DB,stamp=new Date(now).toISOString(),n=c.node_num,gen=c.pump_gen;
 const guard='EXISTS(SELECT 1 FROM fishlake_runtime WHERE id=1 AND pump_gen=?)';
 const due=(at,max)=>!!at&&Number.isFinite(Date.parse(at))&&now-Date.parse(at)>max;
 const set=(kind,on)=>on?
 db.prepare('INSERT OR IGNORE INTO fishlake_pump_alerts(id,node_num,kind,opened_at) SELECT ?,?,?,? WHERE '+guard+' AND NOT EXISTS(SELECT 1 FROM fishlake_pump_alerts WHERE node_num=? AND kind=? AND closed_at IS NULL AND retired_at IS NULL)').bind(crypto.randomUUID(),n,kind,stamp,gen,n,kind):
 db.prepare('UPDATE fishlake_pump_alerts SET closed_at=? WHERE node_num=? AND kind=? AND closed_at IS NULL AND retired_at IS NULL AND '+guard).bind(stamp,n,kind,gen);
 if(c.pump_gen===c.pump_done){
  if(n===null||!c.pump_at||!c.pump_max_age)return false;
  const overdue=due(c.pump_at,c.pump_max_age);
  if(overdue===!!c.overdue_open)return false;
  await set('pump-telemetry-overdue',overdue).run();return true;
 }
 const statements=[db.prepare('UPDATE fishlake_pump_alerts SET retired_at=? WHERE retired_at IS NULL AND (node_num IS NOT ? OR (? IS NOT NULL AND opened_at<?)) AND '+guard).bind(stamp,n,c.node_since,c.node_since,gen)];
 let at=null,max=null;
 if(n!==null){
  const saved=await db.prepare('SELECT body,updated_at FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first();
  const plan=saved&&JSON.parse(saved.body);
  if(plan?.node===n&&[5,10,15,30,60].includes(plan.report_minutes)){
   const row=await db.prepare("SELECT observed_at,telemetry FROM fishlake_pump_intervals_v2 WHERE node_num=? AND station_id=? AND client_id=? AND (? IS NULL OR observed_at>=?) AND json_extract(payload,'$.reason')=0 ORDER BY observed_at DESC,received_at DESC LIMIT 1").bind(n,c.station_id,c.client_id,c.node_since,c.node_since).first();
   if(row&&Number.isFinite(Date.parse(row.observed_at))&&Date.parse(row.observed_at)<=now){
    at=row.observed_at;max=2*plan.report_minutes*60000;
    const overdue=due(at,max);
    if(overdue!==!!c.overdue_open)statements.push(set('pump-telemetry-overdue',overdue));
    if(!overdue){
     const opened=new Set((await rows(db,'SELECT kind FROM fishlake_pump_alerts WHERE node_num=? AND closed_at IS NULL AND retired_at IS NULL',n)).map(r=>r.kind));
     const pumps=JSON.parse(row.telemetry),configuredAt=Date.parse(saved.updated_at.replace(' ','T')+(saved.updated_at.includes('Z')?'':'Z'));
     for(const id of ['1','2']){
      const p=pumps[id],threshold=plan.pumps?.[Number(id)-1]?.high_a;
      if(!p||p.quality_flags!==0)continue;
      const update=(kind,on)=>{if(on!==opened.has(kind))statements.push(set(kind,on));};
      if(typeof p.fault==='boolean')update('pump'+id+'-fault',p.fault);
      if(typeof threshold==='number'&&Number.isFinite(threshold)&&threshold>0&&Number.isFinite(configuredAt)&&Date.parse(at)>=configuredAt&&Number.isFinite(p.run_avg_a)&&p.run_sample_seconds>0)update('pump'+id+'-high-current',p.run_avg_a>threshold);
     }
    }
   }
  }
 }
 statements.push(db.prepare('UPDATE fishlake_runtime SET pump_done=?,pump_at=?,pump_max_age=? WHERE id=1 AND pump_gen=?').bind(gen,at,max,gen));
 await db.batch(statements);return true;
}

const emailMountainTime=value=>{if(!value)return 'Not recorded';const raw=String(value),t=new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)?raw:raw.replace(' ','T')+'Z');if(!Number.isFinite(t.getTime()))return 'Not recorded';const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZoneName:'short'}).formatToParts(t),v=k=>parts.find(p=>p.type===k)?.value||'';return v('month')+' '+v('day')+', '+v('year')+' at '+v('hour')+':'+v('minute')+':'+v('second')+' '+v('dayPeriod')+' '+v('timeZoneName');};
export async function deliverAlerts(env,c){
 const a=c||await runtimeContext(env);
 if(!a?.notifications_enabled)return;
 if(a.ntfy_enabled&&a.ntfy_topic===a.verified_topic){if(a.ntfy_due)await deliverNtfy(env,a);return;}
 if(!env.FISHLAKE_MAIL||(!a.email_due&&a.notify_gen===a.notify_done))return;
 try{if(!(await env.FISHLAKE_MAIL.status()).ready)return;}catch{return;}
 const db=env.FISHLAKE_DB,now=new Date().toISOString(),client=a.client_id;
 // Explicit opt-in per type; restoration can be selected independently. No historical notifications before preference activation.
 if(a.notify_gen!==a.notify_done)await db.batch([
  db.prepare("INSERT OR IGNORE INTO fishlake_subscriber_deliveries(id,alert_id,client_id,email,phase,created_at) SELECT lower(hex(randomblob(16))),f.id,s.client_id,s.email,'alarm',? FROM fishlake_all_alerts f JOIN fishlake_email_subscribers s ON s.client_id=? JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' WHERE s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NULL AND f.opened_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 1)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))").bind(now,client),
  db.prepare("INSERT OR IGNORE INTO fishlake_subscriber_deliveries(id,alert_id,client_id,email,phase,created_at) SELECT lower(hex(randomblob(16))),f.id,s.client_id,s.email,'restored',? FROM fishlake_all_alerts f JOIN fishlake_email_subscribers s ON s.client_id=? JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' WHERE s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NOT NULL AND f.closed_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 2)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))").bind(now,client),
  db.prepare("UPDATE fishlake_subscriber_deliveries AS d SET cancelled_at=?,claim_until=NULL WHERE d.client_id=? AND d.sent_at IS NULL AND d.cancelled_at IS NULL AND (d.claim_until IS NULL OR d.claim_until<CURRENT_TIMESTAMP) AND NOT EXISTS(SELECT 1 FROM fishlake_email_subscribers s JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' JOIN fishlake_all_alerts f ON f.id=d.alert_id WHERE s.client_id=d.client_id AND s.email=d.email AND s.active_since<=d.created_at AND ((d.phase='alarm' AND s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NULL AND f.opened_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 1)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))) OR (d.phase='restored' AND s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NOT NULL AND f.closed_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 2)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0)))))").bind(now,client)
 ,db.prepare("UPDATE fishlake_runtime SET notify_done=? WHERE id=1 AND notify_gen=?").bind(a.notify_gen,a.notify_gen)
 ]);
 const queue=await rows(db,"SELECT d.id FROM fishlake_subscriber_deliveries d WHERE d.client_id=? AND d.sent_at IS NULL AND d.cancelled_at IS NULL AND (d.claim_until IS NULL OR d.claim_until<CURRENT_TIMESTAMP) ORDER BY d.created_at,d.id LIMIT 4",client);
 for(const item of queue){
  const claim=await db.prepare("UPDATE fishlake_subscriber_deliveries AS d SET claim_until=datetime('now','+2 minutes'),attempts=attempts+1 WHERE id=? AND client_id=? AND sent_at IS NULL AND cancelled_at IS NULL AND (claim_until IS NULL OR claim_until<CURRENT_TIMESTAMP) AND EXISTS(SELECT 1 FROM fishlake_email_subscribers s JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' JOIN fishlake_all_alerts f ON f.id=d.alert_id WHERE s.client_id=d.client_id AND s.email=d.email AND s.active_since<=d.created_at AND ((d.phase='alarm' AND s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NULL AND f.opened_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 1)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))) OR (d.phase='restored' AND s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NOT NULL AND f.closed_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 2)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))))) RETURNING *").bind(item.id,client).first();
  if(!claim)continue;
  const alert=await db.prepare('SELECT * FROM fishlake_all_alerts WHERE id=?').bind(claim.alert_id).first();
  const recovery=claim.phase==='restored',label={'alarm':'alarm contact active','station-offline':'station stopped reporting','gateway-offline':'gateway stopped checking in','pump1-fault':'Pump 1 reported fault','pump2-fault':'Pump 2 reported fault','pump1-high-current':'Pump 1 high average running current','pump2-high-current':'Pump 2 high average running current','pump-telemetry-overdue':'pump telemetry overdue'}[alert?.kind];
  let ok=false,error='';
  try{if(!label)throw Error('Missing alert');const r=await env.FISHLAKE_MAIL.send({to:claim.email,subject:(recovery?'RESTORED: ':'ALERT: ')+'Fishlake / '+a.station_name+' / '+label,text:'Fishlake: '+a.station_name+' - '+(recovery?'restored after ':'')+label+'.\nOpened: '+emailMountainTime(alert.opened_at)+(recovery?'\nRestored: '+emailMountainTime(alert.closed_at):'')+'\nDashboard and email preferences: https://fishlake.canyoncountryecological.com/',key:'fishlake-'+claim.id});ok=!!r.ok;error=ok?'':'Email provider rejected request';}catch{error='Email provider unavailable or rejected request';}
  if(ok){const at=new Date().toISOString();await db.batch([db.prepare('UPDATE fishlake_subscriber_deliveries SET sent_at=?,error=NULL,claim_until=NULL WHERE id=? AND client_id=?').bind(at,claim.id,client),db.prepare('UPDATE '+(alert.kind.startsWith('pump')?'fishlake_pump_alerts':'fishlake_alerts')+' SET '+(recovery?'recovery_sent_at':'sent_at')+'=COALESCE('+(recovery?'recovery_sent_at':'sent_at')+',?),delivery_error=NULL WHERE id=?').bind(at,claim.alert_id)]);}
  else await db.prepare("UPDATE fishlake_subscriber_deliveries SET error=?,claim_until=datetime('now','+5 minutes') WHERE id=? AND client_id=?").bind(error,claim.id,client).run();
 }
}