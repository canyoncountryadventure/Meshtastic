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
 await env.FISHLAKE_DB.prepare('INSERT OR IGNORE INTO fishlake_events(gateway_id,station_id,node_num,packet_id,seq,up_ms,state,reason,observed_at,received_at,payload) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  .bind(GW,a.station_id,NODE,d.packet_id,d.seq,d.up_ms,d.state,d.reason,at,now,JSON.stringify(d)).run();
 // A valid physical report commissions this dedicated path. Historical queued packets stay historical.
 await evaluateAlerts(env);
}
export async function evaluateAlerts(env,now=Date.now()){
 const a=await assignment(env);if(!a)return;
 const history=await rows(env.FISHLAKE_DB,"SELECT * FROM fishlake_events WHERE node_num=3257761772 ORDER BY received_at DESC,id DESC LIMIT 256");
 const {current:latest,known}=sourceSnapshots(history,true);
 const h=await env.FISHLAKE_DB.prepare('SELECT received_at FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
 const stamp=new Date(now).toISOString();
 const set=async(kind,active)=>{
  if(active)await env.FISHLAKE_DB.prepare('INSERT OR IGNORE INTO fishlake_alerts(id,kind,opened_at) VALUES(?,?,?)').bind(crypto.randomUUID(),kind,stamp).run();
  else await env.FISHLAKE_DB.prepare('UPDATE fishlake_alerts SET closed_at=? WHERE kind=? AND closed_at IS NULL').bind(stamp,kind).run();
 };
 // UNKNOWN never clears a known alarm. No alarm decisions are inferred from diagnostic DM replies.
 if(known)await set('alarm',known.state==='ALARM');
 if(latest)await set('station-offline',now-Date.parse(latest.observed_at)>a.offline_minutes*60000);
 if(h)await set('gateway-offline',now-Date.parse(h.received_at)>a.gateway_offline_minutes*60000);
}
const emailMountainTime=value=>{if(!value)return 'Not recorded';const raw=String(value),t=new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)?raw:raw.replace(' ','T')+'Z');if(!Number.isFinite(t.getTime()))return 'Not recorded';const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZoneName:'short'}).formatToParts(t),v=k=>parts.find(p=>p.type===k)?.value||'';return v('month')+' '+v('day')+', '+v('year')+' at '+v('hour')+':'+v('minute')+':'+v('second')+' '+v('dayPeriod')+' '+v('timeZoneName');};
export async function deliverAlerts(env){
 const a=await assignment(env);
 if(!a?.notifications_enabled||!env.FISHLAKE_MAIL)return;
 const pending=await rows(env.FISHLAKE_DB,"SELECT * FROM fishlake_alerts WHERE ((closed_at IS NULL AND sent_at IS NULL) OR (closed_at IS NOT NULL AND sent_at IS NOT NULL AND recovery_sent_at IS NULL)) AND (claim_until IS NULL OR claim_until<CURRENT_TIMESTAMP) ORDER BY opened_at LIMIT 20");
 for(const alert of pending){
  const claimed=await env.FISHLAKE_DB.prepare("UPDATE fishlake_alerts SET claim_until=datetime('now','+2 minutes') WHERE id=? AND (claim_until IS NULL OR claim_until<CURRENT_TIMESTAMP) AND ((closed_at IS NULL AND sent_at IS NULL) OR (closed_at IS NOT NULL AND sent_at IS NOT NULL AND recovery_sent_at IS NULL)) RETURNING *").bind(alert.id).first();
  if(!claimed)continue;
  const recovery=!!claimed.closed_at,kind=claimed.kind,label={'alarm':'alarm contact active','station-offline':'station stopped reporting','gateway-offline':'gateway stopped checking in'}[kind];
  let ok=false,error='';
  try{const r=await env.FISHLAKE_MAIL.send({to:a.recipient,subject:(recovery?'RESTORED: ':'ALERT: ')+'Fishlake / '+a.station_name+' / '+label,text:'Fishlake: '+a.station_name+' — '+(recovery?'restored after ': '')+label+'.\nOpened: '+emailMountainTime(claimed.opened_at)+'\nDashboard: https://fishlake.canyoncountryecological.com/',key:'fishlake-'+claimed.id+(recovery?'-restored':'-alarm')});ok=!!r.ok;error=ok?'':'Email provider rejected request';}catch{error='Email provider unavailable';}
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_alerts SET '+(recovery?'recovery_sent_at':'sent_at')+'=?,delivery_error=?,claim_until=NULL WHERE id=?').bind(ok?new Date().toISOString():null,error||null,claimed.id).run();
 }
}