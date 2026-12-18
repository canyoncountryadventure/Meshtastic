import {active} from './v2.js';
export const GW='heltec-fishlake', NODE=3257761772;
export const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff'}});
export const failure=(error,status=400)=>json({error},status);
export const rows=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
export const config=env=>env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_sentinel_config WHERE gateway_id=?').bind(GW).first();
export const assignment=async env=>{const o=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_operations WHERE gateway_id=?').bind(GW).first();if(!o)return null;const s=await env.DB.prepare('SELECT name FROM stations WHERE id=? AND client_id=?').bind(o.station_id,o.client_id).first();return s?{...o,station_name:s.name}:null;};
export const audit=(env,actor,action,detail)=>env.FISHLAKE_DB.prepare('INSERT INTO fishlake_actions(id,actor,action,detail) VALUES(?,?,?,?)').bind(crypto.randomUUID(),actor,action,JSON.stringify(detail)).run();
export function canRead(actor,a){return !!actor&&!!a&&(actor.role==='admin'||actor.clients?.includes(a.client_id));}
export function sourceSnapshots(records,automaticOnly=false){
 const after=(a,b)=>{const delta=(a-b)>>>0;return delta!==0&&delta<0x80000000;};
 const fields=r=>{const p=typeof r.payload==='string'?JSON.parse(r.payload):r.payload||r;return {seq:r.seq??p.seq,up:r.node_uptime_ms??r.up_ms??p.up_ms,reason:r.reason??p.reason};};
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
export async function acceptAlarm(env,d){
 const a=await assignment(env);if(!a)throw Error('Fishlake station assignment missing');
 const at=observationTime(d),now=new Date().toISOString();
 await env.FISHLAKE_DB.prepare('INSERT OR IGNORE INTO '+(d.node===NODE?'fishlake_events':'fishlake_dynamic_events')+'(gateway_id,station_id,node_num,packet_id,seq,up_ms,state,reason,observed_at,received_at,payload) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  .bind(GW,a.station_id,d.node,d.packet_id,d.seq,d.up_ms,d.state,d.reason,at,now,JSON.stringify(d)).run();
 // A valid physical report commissions this dedicated path. Historical queued packets stay historical.
 await evaluateAlerts(env);
}
export async function evaluateAlerts(env,now=Date.now()){
 const a=await assignment(env);if(!a)return;
 const mapping=await active(env);
 const history=mapping.node_num===null?[]:await rows(env.FISHLAKE_DB,"SELECT * FROM fishlake_all_events WHERE node_num=? AND (? IS NULL OR observed_at>=?) ORDER BY received_at DESC,id DESC LIMIT 256",mapping.node_num,mapping.node_since,mapping.node_since);
 const {current:latest,known}=sourceSnapshots(history,true);
 const h=await env.FISHLAKE_DB.prepare('SELECT received_at FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
 const stamp=new Date(now).toISOString();
 const set=async(kind,active)=>{
  if(active)await env.FISHLAKE_DB.prepare('INSERT OR IGNORE INTO fishlake_alerts(id,kind,opened_at) VALUES(?,?,?)').bind(crypto.randomUUID(),kind,stamp).run();
  else await env.FISHLAKE_DB.prepare('UPDATE fishlake_alerts SET closed_at=? WHERE kind=? AND closed_at IS NULL').bind(stamp,kind).run();
 };
 // UNKNOWN never clears a known alarm. No alarm decisions are inferred from diagnostic DM replies.
 if(known)await set('alarm',known.state==='ALARM');
 if(latest)await set('station-offline',now-Date.parse(latest.observed_at)>a.offline_minutes*60000);else if(mapping.node_num!==null&&mapping.node_since&&now-Date.parse(mapping.node_since)>a.offline_minutes*60000)await set('station-offline',true);
 if(h)await set('gateway-offline',now-Date.parse(h.received_at)>a.gateway_offline_minutes*60000);
 await evaluatePumpAlerts(env,a,mapping,now);
}

export async function evaluatePumpAlerts(env,a,mapping,now=Date.now()){
 const db=env.FISHLAKE_DB,stamp=new Date(now).toISOString(),n=mapping?.node_num??null;
 // Retire obsolete assignments without sending a false restoration.
 await db.prepare('UPDATE fishlake_pump_alerts SET retired_at=? WHERE retired_at IS NULL AND (node_num IS NOT ? OR (? IS NOT NULL AND opened_at<?))').bind(stamp,n,mapping?.node_since??null,mapping?.node_since??null).run();
 if(n===null)return;
 const saved=await db.prepare('SELECT body,updated_at FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first();
 if(!saved)return;const plan=JSON.parse(saved.body);
 if(plan.node!==n||![5,10,15,30,60].includes(plan.report_minutes))return;
 const row=await db.prepare("SELECT observed_at,telemetry FROM fishlake_pump_intervals_v2 WHERE node_num=? AND station_id=? AND client_id=? AND (? IS NULL OR observed_at>=?) AND json_extract(payload,'$.reason')=0 ORDER BY observed_at DESC,received_at DESC LIMIT 1").bind(n,a.station_id,a.client_id,mapping.node_since,mapping.node_since).first();
 if(!row)return; // Never alarm for missing instrumentation before first automatic report.
 const at=Date.parse(row.observed_at),age=now-at,maxAge=2*plan.report_minutes*60000;
 if(!Number.isFinite(at)||age<0)return;
 const set=async(kind,isActive)=>{
  if(isActive)await db.prepare('INSERT OR IGNORE INTO fishlake_pump_alerts(id,node_num,kind,opened_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),n,kind,stamp).run();
  else await db.prepare('UPDATE fishlake_pump_alerts SET closed_at=? WHERE node_num=? AND kind=? AND closed_at IS NULL AND retired_at IS NULL').bind(stamp,n,kind).run();
 };
 await set('pump-telemetry-overdue',age>maxAge);
 if(age>maxAge)return; // Stale, replayed, unknown or invalid data cannot assert or clear a motor condition.
 const pumps=JSON.parse(row.telemetry);
 for(const id of ['1','2']){
  const p=pumps[id],threshold=plan.pumps?.[Number(id)-1]?.high_a;
  if(!p||p.quality_flags!==0)continue;
  if(typeof p.fault==='boolean')await set('pump'+id+'-fault',p.fault);
  const configuredAt=Date.parse(saved.updated_at.replace(' ','T')+(saved.updated_at.includes('Z')?'':'Z'));
  if(typeof threshold==='number'&&Number.isFinite(threshold)&&threshold>0&&Number.isFinite(configuredAt)&&at>=configuredAt&&Number.isFinite(p.run_avg_a)&&p.run_sample_seconds>0)await set('pump'+id+'-high-current',p.run_avg_a>threshold);
 }
}

const emailMountainTime=value=>{if(!value)return 'Not recorded';const raw=String(value),t=new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)?raw:raw.replace(' ','T')+'Z');if(!Number.isFinite(t.getTime()))return 'Not recorded';const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZoneName:'short'}).formatToParts(t),v=k=>parts.find(p=>p.type===k)?.value||'';return v('month')+' '+v('day')+', '+v('year')+' at '+v('hour')+':'+v('minute')+':'+v('second')+' '+v('dayPeriod')+' '+v('timeZoneName');};
export async function deliverAlerts(env){
 const a=await assignment(env);
 if(!a?.notifications_enabled||!env.FISHLAKE_MAIL)return;
 try{if(!(await env.FISHLAKE_MAIL.status()).ready)return;}catch{return;}
 const db=env.FISHLAKE_DB,now=new Date().toISOString(),client=a.client_id;
 // Explicit opt-in per type; restoration can be selected independently. No historical notifications before preference activation.
 await db.batch([
  db.prepare("INSERT OR IGNORE INTO fishlake_subscriber_deliveries(id,alert_id,client_id,email,phase,created_at) SELECT lower(hex(randomblob(16))),f.id,s.client_id,s.email,'alarm',? FROM fishlake_all_alerts f JOIN fishlake_email_subscribers s ON s.client_id=? JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' WHERE s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NULL AND f.opened_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 1)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))").bind(now,client),
  db.prepare("INSERT OR IGNORE INTO fishlake_subscriber_deliveries(id,alert_id,client_id,email,phase,created_at) SELECT lower(hex(randomblob(16))),f.id,s.client_id,s.email,'restored',? FROM fishlake_all_alerts f JOIN fishlake_email_subscribers s ON s.client_id=? JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' WHERE s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NOT NULL AND f.closed_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 2)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))").bind(now,client),
  db.prepare("UPDATE fishlake_subscriber_deliveries AS d SET cancelled_at=?,claim_until=NULL WHERE d.client_id=? AND d.sent_at IS NULL AND d.cancelled_at IS NULL AND (d.claim_until IS NULL OR d.claim_until<CURRENT_TIMESTAMP) AND NOT EXISTS(SELECT 1 FROM fishlake_email_subscribers s JOIN fishlake_operations o ON o.client_id=s.client_id AND o.gateway_id='heltec-fishlake' JOIN fishlake_all_alerts f ON f.id=d.alert_id WHERE s.client_id=d.client_id AND s.email=d.email AND s.active_since<=d.created_at AND ((d.phase='alarm' AND s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NULL AND f.opened_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 1)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0))) OR (d.phase='restored' AND s.active=1 AND o.notifications_enabled=1 AND f.closed_at IS NOT NULL AND f.closed_at>=s.active_since AND ((f.kind='alarm' AND (s.alert_mask & 2)<>0) OR (f.kind='station-offline' AND (s.alert_mask & 4)<>0) OR (f.kind='gateway-offline' AND (s.alert_mask & 8)<>0) OR (f.kind IN ('pump1-fault','pump2-fault') AND (s.pump_alert_mask & 1)<>0) OR (f.kind IN ('pump1-high-current','pump2-high-current') AND (s.pump_alert_mask & 2)<>0) OR (f.kind='pump-telemetry-overdue' AND (s.pump_alert_mask & 4)<>0)))))").bind(now,client)
 ]);
 const queue=await rows(db,"SELECT d.id FROM fishlake_subscriber_deliveries d WHERE d.client_id=? AND d.sent_at IS NULL AND d.cancelled_at IS NULL AND (d.claim_until IS NULL OR d.claim_until<CURRENT_TIMESTAMP) ORDER BY d.created_at,d.id LIMIT 20",client);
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