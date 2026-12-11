import {GW,NODE,json,failure,rows,config,assignment,audit,canRead,sourceSnapshots} from './data.js';
const validEmail=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export function validRelease(d){return /^fishlake-sentinel-gateway-[A-Za-z0-9._-]{1,32}$/.test(d.version||'')&&/^[0-9a-f]{64}$/.test(d.sha256||'')&&/^https:\/\/raw\.githubusercontent\.com\/canyoncountryadventure\/firmware\/[0-9a-f]{40}\/downloads\/Fishlake-Sentinel-Gateway-v1\/Fishlake-Sentinel-Gateway-v1\.bin$/.test(d.url||'');}
export async function fishlakeApi(request,env,actor){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 const a=await assignment(env);if(!canRead(actor,a))return failure('Forbidden',403);
 if(method!=='GET'&&request.headers.get('origin')!==url.origin)return failure('Origin mismatch',403);
 if(path==='/api/fishlake'&&method==='GET'){
  const [c,h,events,alerts,pumps]=await Promise.all([
   config(env),env.DB.prepare('SELECT * FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first(),
   rows(env.DB,'SELECT id,state,reason,observed_at,received_at,payload FROM fishlake_events ORDER BY observed_at DESC,id DESC LIMIT 200'),
   rows(env.DB,'SELECT * FROM fishlake_alerts ORDER BY opened_at DESC LIMIT 60'),
   rows(env.DB,'SELECT observed_at,received_at,pump_telemetry FROM readings WHERE station_id=? AND client_id=? AND pump_telemetry IS NOT NULL ORDER BY received_at DESC LIMIT 100',a.station_id,a.client_id)
  ]);
  const data={actor:{role:actor.role,email:actor.email},station:{id:a.station_id,name:a.station_name,node:NODE},gateway:GW,health:h?{received_at:h.received_at,...JSON.parse(h.body)}:null,events:events.map(e=>({...e,payload:JSON.parse(e.payload)})),alerts,pumps:pumps.map(p=>({...p,pumps:JSON.parse(p.pump_telemetry)})),offline_minutes:a.offline_minutes,gateway_offline_minutes:a.gateway_offline_minutes};
  data.current_auto=sourceSnapshots(data.events,true).current;
  const seeedData=actor.role==='admin'?await rows(env.DB,"SELECT * FROM fishlake_sentinel_seeed_test_packets ORDER BY received_at DESC,id DESC LIMIT 200"):[];
  if(actor.role==='admin')Object.assign(data,{config:c,operations:a,seeed_poll:await env.DB.prepare("SELECT * FROM fishlake_poll_overrides WHERE node_num=3257761772").first(),seeed_test:seeedData,seeed_current:sourceSnapshots(seeedData).current,credential_ready:!!env.FISHLAKE_GATEWAY_KEY,email_ready:!!env.RESEND_API_KEY&&!!env.ALERT_FROM,releases:await rows(env.DB,'SELECT * FROM fishlake_releases ORDER BY created_at DESC LIMIT 30'),actions:await rows(env.DB,'SELECT * FROM fishlake_actions ORDER BY created_at DESC,rowid DESC LIMIT 30')});
  return json(data);
 }
 if(actor.role!=='admin')return failure('Administrator access required',403);
 if(method!=='POST')return failure('Not found',404);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return failure('Expected JSON');
 const text=await request.text();if(text.length>4096)return failure('Request too large',413);
 let d;try{d=JSON.parse(text);if(!d||Array.isArray(d))throw Error();}catch{return failure('Invalid JSON');}
 if(path==='/api/fishlake/provision'){
  if(!env.FISHLAKE_GATEWAY_KEY)return failure('Gateway credential not provisioned',503);
  await audit(env,actor.email,'credential-revealed',{gateway:GW});
  return json({command:'py -m meshtastic --port <COM_PORT> --set mqtt.password '+env.FISHLAKE_GATEWAY_KEY});
 }
 const c=await config(env);if(!c)return failure('Gateway configuration missing',503);
 if(d.expected_revision!==c.revision)return failure('Settings changed. Refresh before saving.',409);
 if(path==='/api/fishlake/settings'){
  if(typeof d.poll_enabled!=='boolean'||![5,10,15,30,60].includes(d.poll_minutes)||![0,12,24,168].includes(d.reboot_hours)||typeof d.verbose!=='boolean')return failure('Invalid gateway settings');
  if(typeof d.notifications_enabled!=='boolean'||!validEmail(d.recipient)||!Number.isInteger(d.offline_minutes)||d.offline_minutes<5||d.offline_minutes>1440||!Number.isInteger(d.gateway_offline_minutes)||d.gateway_offline_minutes<5||d.gateway_offline_minutes>1440)return failure('Invalid notification settings');
  if(d.seeed_poll_minutes!==undefined&&(![5,10,15,30,60].includes(d.seeed_poll_minutes)||typeof d.seeed_poll_enabled!=='boolean'))return failure('Invalid Seeed polling settings');
  if(d.notifications_enabled&&(!env.RESEND_API_KEY||!env.ALERT_FROM))return failure('Email delivery is not configured. Add the email provider before enabling notifications.',409);
  const changed=await env.DB.prepare('UPDATE fishlake_sentinel_config SET revision=revision+1,poll_enabled=?,poll_minutes=?,reboot_hours=?,verbose=? WHERE gateway_id=? AND revision=? RETURNING revision').bind(+d.poll_enabled,d.poll_minutes,d.reboot_hours,+d.verbose,GW,c.revision).first();
  if(!changed)return failure('Settings changed. Refresh before saving.',409);
  await env.DB.prepare('UPDATE fishlake_operations SET notifications_enabled=?,recipient=?,offline_minutes=?,gateway_offline_minutes=? WHERE gateway_id=?').bind(+d.notifications_enabled,d.recipient,d.offline_minutes,d.gateway_offline_minutes,GW).run();
  if(d.seeed_poll_minutes!==undefined)await env.DB.prepare('UPDATE fishlake_poll_overrides SET enabled=?,interval_minutes=? WHERE node_num=3257761772').bind(+d.seeed_poll_enabled,d.seeed_poll_minutes).run();
  await audit(env,actor.email,'settings',d);return json({ok:true,revision:changed.revision});
 }
 if(path==='/api/fishlake/read-now'){
  const h=await env.DB.prepare('SELECT received_at,body FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
  if(!h||Date.now()-Date.parse(h.received_at)>900000||JSON.parse(h.body).auto_dm_state?.poll_protocol!==2)return failure('Read now requires a recent Fishlake V1 gateway report with cloud polling support. Use DM: POLL FISHLAKE.',409);
  await env.DB.prepare('UPDATE fishlake_operations SET force_poll_revision=force_poll_revision+1,force_poll_requested_at=CURRENT_TIMESTAMP WHERE gateway_id=?').bind(GW).run();
  await env.DB.prepare('UPDATE fishlake_sentinel_config SET revision=revision+1 WHERE gateway_id=?').bind(GW).run();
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
  const existing=await env.DB.prepare('SELECT * FROM fishlake_releases WHERE version=?').bind(d.version).first();
  if(existing&&(existing.url!==d.url||existing.sha256!==digest))return failure('Release version already refers to another image',409);
  if(!existing)await env.DB.prepare('INSERT INTO fishlake_releases(id,version,url,sha256,size_bytes) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),d.version,d.url,digest,bytes.length).run();
  await audit(env,actor.email,'release-verified',{version:d.version,sha256:digest});return json({ok:true});
 }
 if(path==='/api/fishlake/firmware'){
  if(d.action==='disable'){
   await env.DB.prepare('UPDATE fishlake_sentinel_config SET ota_enabled=0,revision=revision+1 WHERE gateway_id=?').bind(GW).run();
   await audit(env,actor.email,'ota-disabled',{});return json({ok:true});
  }
  if(d.action!=='approve')return failure('Invalid firmware action');
  const r=await env.DB.prepare('SELECT * FROM fishlake_releases WHERE id=?').bind(d.release_id).first();
  if(!r||!validRelease(r))return failure('Verified Fishlake release not found',404);
  const h=await env.DB.prepare('SELECT * FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
  if(!h||Date.now()-Date.parse(h.received_at)>900000||!/loader_ready=1/.test(JSON.parse(h.body).note||''))return failure('A recent Fishlake heartbeat confirming the recovery loader is required.',409);
  if(c.ota_enabled)return failure('Disable the pending update before approving another.',409);
  const changed=await env.DB.prepare('UPDATE fishlake_sentinel_config SET ota_enabled=1,ota_version=?,ota_url=?,ota_sha256=?,revision=revision+1 WHERE gateway_id=? AND revision=? AND ota_enabled=0 RETURNING revision').bind(r.version,r.url,r.sha256,GW,c.revision).first();
  if(!changed)return failure('Settings changed. Refresh before approving.',409);
  await audit(env,actor.email,'ota-approved',{version:r.version,sha256:r.sha256});return json({ok:true});
 }
 return failure('Not found',404);
}
