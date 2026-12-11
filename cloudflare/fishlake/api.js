import {GW,NODE,json,failure,rows,config,assignment,audit,canRead,sourceSnapshots} from './data.js';
const validEmail=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export function validRelease(d){return /^fishlake-sentinel-gateway-[A-Za-z0-9._-]{1,32}$/.test(d.version||'')&&/^[0-9a-f]{64}$/.test(d.sha256||'')&&/^https:\/\/raw\.githubusercontent\.com\/canyoncountryadventure\/firmware\/[0-9a-f]{40}\/downloads\/Fishlake-Sentinel-Gateway-v1\/Fishlake-Sentinel-Gateway-v1\.bin$/.test(d.url||'');}
async function fishlakeEmailReady(env){try{return !!(await env.FISHLAKE_MAIL?.status())?.ready}catch{return false;}}
async function savePreference(env,a,email,mask){
 const now=new Date().toISOString();
 await env.FISHLAKE_DB.prepare("INSERT INTO fishlake_email_subscribers(client_id,email,active,created_at,updated_at,active_since,alert_mask) VALUES(?,?,?,?,?,?,?) ON CONFLICT(client_id,email) DO UPDATE SET active=excluded.active,alert_mask=excluded.alert_mask,updated_at=excluded.updated_at,active_since=CASE WHEN fishlake_email_subscribers.alert_mask<>excluded.alert_mask OR fishlake_email_subscribers.active<>excluded.active THEN excluded.active_since ELSE fishlake_email_subscribers.active_since END").bind(a.client_id,email,Number(mask!==0),now,now,now,mask).run();
}
const validMask=m=>Number.isInteger(m)&&m>=0&&m<=15;
export async function fishlakeApi(request,env,actor){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 const a=await assignment(env);if(!canRead(actor,a))return failure('Forbidden',403);
 if(method!=='GET'&&request.headers.get('origin')!==url.origin)return failure('Origin mismatch',403);
 if(path==='/api/fishlake'&&method==='GET'){
  const [c,h,events,alerts,pumps]=await Promise.all([
   config(env),env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first(),
   rows(env.FISHLAKE_DB,'SELECT id,state,reason,observed_at,received_at,payload FROM fishlake_events WHERE node_num=3257761772 ORDER BY observed_at DESC,id DESC LIMIT 200'),
   rows(env.FISHLAKE_DB,'SELECT * FROM fishlake_alerts ORDER BY opened_at DESC LIMIT 60'),
   rows(env.FISHLAKE_DB,'SELECT observed_at,received_at,pump_telemetry FROM fishlake_pump_readings WHERE station_id=? AND client_id=? ORDER BY received_at DESC LIMIT 100',a.station_id,a.client_id)
  ]);
  const data={actor:{role:actor.role,email:actor.email},station:{id:a.station_id,name:a.station_name,node:NODE},gateway:GW,health:h?{received_at:h.received_at,...JSON.parse(h.body)}:null,events:events.map(e=>({...e,payload:JSON.parse(e.payload)})),alerts,pumps:pumps.map(p=>({...p,pumps:JSON.parse(p.pump_telemetry)})),offline_minutes:a.offline_minutes,gateway_offline_minutes:a.gateway_offline_minutes};
  data.current_auto=sourceSnapshots(data.events,true).current;
  const own=await env.FISHLAKE_DB.prepare('SELECT active,alert_mask FROM fishlake_email_subscribers WHERE client_id=? AND email=? COLLATE NOCASE').bind(a.client_id,actor.email||'').first();
  data.subscription={active:!!own?.active&&!!own?.alert_mask,mask:own?.active?own.alert_mask:0,notifications_enabled:!!a.notifications_enabled,station_offline_email:!!a.station_offline_email,gateway_offline_email:!!a.gateway_offline_email};
  if(actor.role==='admin')Object.assign(data,{config:c,operations:a,credential_ready:!!env.FISHLAKE_GATEWAY_KEY,email_ready:await fishlakeEmailReady(env),releases:await rows(env.FISHLAKE_DB,'SELECT * FROM fishlake_releases ORDER BY created_at DESC LIMIT 30'),actions:await rows(env.FISHLAKE_DB,'SELECT * FROM fishlake_actions ORDER BY created_at DESC,rowid DESC LIMIT 30')});
  if(actor.role==='admin'){data.subscribers=await rows(env.FISHLAKE_DB,'SELECT email,active,alert_mask,created_at,updated_at,active_since FROM fishlake_email_subscribers WHERE client_id=? ORDER BY active DESC,email',a.client_id);data.subscriber_deliveries=await rows(env.FISHLAKE_DB,'SELECT d.email,d.phase,d.created_at,d.sent_at,d.error,d.attempts,d.cancelled_at,f.kind FROM fishlake_subscriber_deliveries d JOIN fishlake_alerts f ON f.id=d.alert_id WHERE d.client_id=? ORDER BY d.created_at DESC,d.id DESC LIMIT 100',a.client_id);try{data.sender_status=await env.FISHLAKE_MAIL?.status();}catch{data.sender_status=null;}}
  return json(data);
 }

 if(path==='/api/fishlake/pump-history'&&method==='GET'){
  const hours=Number(url.searchParams.get('hours')||24);
  if(![6,12,24,72,168,336,720].includes(hours))return failure('Invalid pump history range');
  const now=new Date(),cutoff=new Date(now.getTime()-hours*3600000).toISOString();
  const raw=await rows(env.FISHLAKE_DB,'SELECT observed_at,received_at,pump_telemetry,level FROM fishlake_pump_readings WHERE station_id=? AND client_id=? AND observed_at>=? AND observed_at<=? ORDER BY observed_at DESC,id DESC LIMIT 12001',a.station_id,a.client_id,cutoff,now.toISOString());
  const samples=[];
  for(const r of raw.slice(0,12000).reverse()){
   try{const p=JSON.parse(r.pump_telemetry);if(p&&typeof p==='object'&&!Array.isArray(p))samples.push({at:r.observed_at,pumps:{'1':p['1']||null,'2':p['2']||null},level:typeof r.level==='number'?r.level:null});}catch{}
  }
  return json({hours,from:cutoff,to:now.toISOString(),truncated:raw.length>12000,samples});
 }

 if(path==='/api/fishlake/subscription'&&method==='POST'){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return failure('Expected JSON');
  const body=await request.text();if(body.length>1024)return failure('Request too large',413);
  let d;try{d=JSON.parse(body)}catch{return failure('Invalid JSON');}
  if(!d||!validMask(d.mask)||!validEmail(actor.email)||Object.keys(d).some(k=>!['mask','expected_revision'].includes(k)))return failure('Select valid email preferences');
  await savePreference(env,a,actor.email.trim().toLowerCase(),d.mask);
  return json({ok:true,message:d.mask?'Email preferences saved.':'Unsubscribed from Fishlake alerts.'});
 }
 if(actor.role!=='admin')return failure('Administrator access required',403);
 if(method!=='POST')return failure('Not found',404);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return failure('Expected JSON');
 const text=await request.text();if(text.length>4096)return failure('Request too large',413);
 let d;try{d=JSON.parse(text);if(!d||Array.isArray(d))throw Error();}catch{return failure('Invalid JSON');}

 if(path==='/api/fishlake/subscribers'){
  const email=typeof d.email==='string'?d.email.trim().toLowerCase():'';
  if(!validEmail(email)||!validMask(d.mask)||(d.mask!==0&&d.permission!==true))return failure('Enter a valid email, choose alerts and confirm permission');
  await savePreference(env,a,email,d.mask);
  await audit(env,actor.email,'subscription-updated',{email,mask:d.mask});
  return json({ok:true,message:d.mask?'Subscriber preferences saved.':'Subscriber disabled.'});
 }
 if(path==='/api/fishlake/email-policy'){
  if(typeof d.station_offline_email!=='boolean'||typeof d.gateway_offline_email!=='boolean')return failure('Invalid email policy');
  const now=new Date().toISOString();
  await env.FISHLAKE_DB.prepare("UPDATE fishlake_operations SET station_email_since=CASE WHEN station_offline_email=0 AND ?=1 THEN ? ELSE station_email_since END,gateway_email_since=CASE WHEN gateway_offline_email=0 AND ?=1 THEN ? ELSE gateway_email_since END,station_offline_email=?,gateway_offline_email=? WHERE gateway_id=?").bind(+d.station_offline_email,now,+d.gateway_offline_email,now,+d.station_offline_email,+d.gateway_offline_email,GW).run();
  await audit(env,actor.email,'email-policy',{station_offline_email:d.station_offline_email,gateway_offline_email:d.gateway_offline_email});
  return json({ok:true,message:'Offline email policy saved.'});
 }
 if(path==='/api/fishlake/test-email'){
  if(!(await fishlakeEmailReady(env)))return failure('Email provider unavailable',503);
  const kinds={alarm:'Alarm contact active',restoration:'Alarm restored',station:'Station offline',gateway:'Gateway offline'};
  if(!Object.hasOwn(kinds,d.kind))return failure('Select a test notification type');
  const to=actor.email,subject='TEST: Fishlake / '+a.station_name+' / '+kinds[d.kind],text='TEST ONLY. No real alarm condition is implied. '+kinds[d.kind]+'. Dashboard: https://fishlake.canyoncountryecological.com/';
  try{const r=await env.FISHLAKE_MAIL.send({to,subject,text,key:'fishlake-test-'+crypto.randomUUID()});if(!r.ok)throw Error('Provider rejected');await audit(env,actor.email,'test-email',{kind:d.kind,provider_id:r.id});return json({ok:true,message:'Test accepted by email provider for '+to+'. Check your inbox.'});}catch{return failure('Email provider rejected the test',503);}
 }
 if(path==='/api/fishlake/provision'){
  if(!env.FISHLAKE_GATEWAY_KEY)return failure('Gateway credential not provisioned',503);
  await audit(env,actor.email,'credential-revealed',{gateway:GW});
  return json({command:'py -m meshtastic --port <COM_PORT> --set mqtt.password '+env.FISHLAKE_GATEWAY_KEY});
 }
 const c=await config(env);if(!c)return failure('Gateway configuration missing',503);
 if(d.expected_revision!==c.revision)return failure('Settings changed. Refresh before saving.',409);
 if(path==='/api/fishlake/settings'){
  if(typeof d.poll_enabled!=='boolean'||![5,10,15,30,60].includes(d.poll_minutes)||![0,12,24,168].includes(d.reboot_hours)||typeof d.verbose!=='boolean')return failure('Invalid gateway settings');
  if(typeof d.notifications_enabled!=='boolean'||!Number.isInteger(d.offline_minutes)||d.offline_minutes<5||d.offline_minutes>1440||!Number.isInteger(d.gateway_offline_minutes)||d.gateway_offline_minutes<5||d.gateway_offline_minutes>1440)return failure('Invalid notification settings');
  if(d.notifications_enabled&&!(await fishlakeEmailReady(env)))return failure('Email delivery is not configured. Add the email provider before enabling notifications.',409);
  const changed=await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET revision=revision+1,poll_enabled=?,poll_minutes=?,reboot_hours=?,verbose=? WHERE gateway_id=? AND revision=? RETURNING revision').bind(+d.poll_enabled,d.poll_minutes,d.reboot_hours,+d.verbose,GW,c.revision).first();
  if(!changed)return failure('Settings changed. Refresh before saving.',409);
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_operations SET notifications_enabled=?,offline_minutes=?,gateway_offline_minutes=? WHERE gateway_id=?').bind(+d.notifications_enabled,d.offline_minutes,d.gateway_offline_minutes,GW).run();
  await audit(env,actor.email,'settings',d);return json({ok:true,revision:changed.revision});
 }
 if(path==='/api/fishlake/read-now'){
  const h=await env.FISHLAKE_DB.prepare('SELECT received_at,body FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
  if(!h||Date.now()-Date.parse(h.received_at)>900000||(JSON.parse(h.body).auto_dm_state?.poll_protocol!==3||JSON.parse(h.body).auto_dm_state?.node!==NODE))return failure('Read now requires a recent Fishlake V1 gateway report with Seeed station polling support. Use DM: POLL SEEED.',409);
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_operations SET force_poll_revision=force_poll_revision+1,force_poll_requested_at=CURRENT_TIMESTAMP WHERE gateway_id=?').bind(GW).run();
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET revision=revision+1 WHERE gateway_id=?').bind(GW).run();
  await audit(env,actor.email,'read-now',{node:NODE});return json({ok:true,message:'Queued for the next gateway sync (up to five minutes).'});
 }
 if(path==='/api/fishlake/release'){
  if(!validRelease(d))return failure('Use an immutable Fishlake application URL, version and SHA-256.');
  const r=await fetch(d.url,{redirect:'error'});if(!r.ok)return failure('Firmware download failed',422);
  if(Number(r.headers.get('content-length'))>0x5a0000)return failure('Application too large',422);
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(bytes.length<4096||bytes.length>=0x5a0000||bytes[0]!==0xe9||!new TextDecoder().decode(bytes).includes('Fishlake Sentinel Gateway V1'))return failure('Not a Fishlake application image',422);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==d.sha256)return failure('Firmware SHA-256 mismatch',422);
  const existing=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_releases WHERE version=?').bind(d.version).first();
  if(existing&&(existing.url!==d.url||existing.sha256!==digest))return failure('Release version already refers to another image',409);
  if(!existing)await env.FISHLAKE_DB.prepare('INSERT INTO fishlake_releases(id,version,url,sha256,size_bytes) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),d.version,d.url,digest,bytes.length).run();
  await audit(env,actor.email,'release-verified',{version:d.version,sha256:digest});return json({ok:true});
 }
 if(path==='/api/fishlake/firmware'){
  if(d.action==='disable'){
   await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET ota_enabled=0,revision=revision+1 WHERE gateway_id=?').bind(GW).run();
   await audit(env,actor.email,'ota-disabled',{});return json({ok:true});
  }
  if(d.action!=='approve')return failure('Invalid firmware action');
  const r=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_releases WHERE id=?').bind(d.release_id).first();
  if(!r||!validRelease(r))return failure('Verified Fishlake release not found',404);
  const h=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
  if(!h||Date.now()-Date.parse(h.received_at)>900000||!/loader_ready=1/.test(JSON.parse(h.body).note||''))return failure('A recent Fishlake heartbeat confirming the recovery loader is required.',409);
  if(c.ota_enabled)return failure('Disable the pending update before approving another.',409);
  const changed=await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET ota_enabled=1,ota_version=?,ota_url=?,ota_sha256=?,revision=revision+1 WHERE gateway_id=? AND revision=? AND ota_enabled=0 RETURNING revision').bind(r.version,r.url,r.sha256,GW,c.revision).first();
  if(!changed)return failure('Settings changed. Refresh before approving.',409);
  await audit(env,actor.email,'ota-approved',{version:r.version,sha256:r.sha256});return json({ok:true});
 }
 return failure('Not found',404);
}
