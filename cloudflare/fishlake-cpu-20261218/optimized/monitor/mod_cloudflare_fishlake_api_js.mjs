import {validTopic,publishNtfy} from './fishlake-notifications.mjs';
import {GW,NODE,json,failure,rows,config,assignment,audit,canRead,sourceSnapshots} from './mod_cloudflare_fishlake_data_js.mjs';
const validEmail=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export function validRelease(d){return /^fishlake-sentinel-gateway-[A-Za-z0-9._-]{1,32}$/.test(d.version||'')&&/^[0-9a-f]{64}$/.test(d.sha256||'')&&/^https:\/\/raw\.githubusercontent\.com\/canyoncountryadventure\/firmware\/[0-9a-f]{40}\/downloads\/Fishlake-Sentinel-Gateway-v[12]\/Fishlake-Sentinel-Gateway-v[12]\.bin$/.test(d.url||'');}
async function fishlakeEmailReady(env){try{return !!(await env.FISHLAKE_MAIL?.status())?.ready}catch{return false;}}
async function savePreference(env,a,email,mask){
 const now=new Date().toISOString();
 await env.FISHLAKE_DB.prepare("INSERT INTO fishlake_email_subscribers(client_id,email,active,created_at,updated_at,active_since,alert_mask,pump_alert_mask) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(client_id,email) DO UPDATE SET active=excluded.active,alert_mask=excluded.alert_mask,pump_alert_mask=excluded.pump_alert_mask,updated_at=excluded.updated_at,active_since=CASE WHEN fishlake_email_subscribers.alert_mask<>excluded.alert_mask OR fishlake_email_subscribers.pump_alert_mask<>excluded.pump_alert_mask OR fishlake_email_subscribers.active<>excluded.active THEN excluded.active_since ELSE fishlake_email_subscribers.active_since END").bind(a.client_id,email,Number(mask!==0),now,now,now,mask&15,(mask>>4)&7).run();
}
const validMask=m=>Number.isInteger(m)&&m>=0&&m<=127;
export async function fishlakeApi(request,env,actor){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 const a=await assignment(env);if(!canRead(actor,a))return failure('Forbidden',403);
 if(method!=='GET'&&request.headers.get('origin')!==url.origin)return failure('Origin mismatch',403);
 if(path==='/api/fishlake'&&method==='GET'){
  const db=env.FISHLAKE_DB;
  const delta=await db.prepare("SELECT x.dashboard_gen,x.alarm_ready,x.alarm_current,x.pump_ui_gen,h.received_at,h.body,m.revision AS applied_revision,m.node_num,m.protocol,n.enabled AS ntfy_enabled,n.topic,n.event_mask,n.verified_topic FROM fishlake_runtime x JOIN fishlake_registry_applied m ON m.gateway_id='heltec-fishlake' LEFT JOIN fishlake_sentinel_health h ON h.gateway_id=m.gateway_id JOIN fishlake_ntfy_settings n ON n.id=1 WHERE x.id=1").first();
  const rev=delta?[delta.dashboard_gen,delta.applied_revision,delta.node_num,delta.protocol].join(':'):null;
  if(rev&&url.searchParams.get('since')===rev&&delta.alarm_ready){
   return json({unchanged:true,revision:rev,health:delta.received_at?{received_at:delta.received_at,...JSON.parse(delta.body)}:null,current_auto:delta.alarm_current?JSON.parse(delta.alarm_current):null,pump_version:delta.pump_ui_gen});
  }
  const mapping=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_registry_applied WHERE gateway_id=?').bind(GW).first();
  const [c,h,events,alerts,pumps]=await Promise.all([
   config(env),env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first(),
   rows(env.FISHLAKE_DB,'SELECT id,node_num,state,reason,observed_at,received_at,payload FROM fishlake_all_events WHERE node_num=? AND (? IS NULL OR observed_at>=?) ORDER BY observed_at DESC,id DESC LIMIT 200',mapping.node_num,mapping.node_since,mapping.node_since),
   rows(env.FISHLAKE_DB,'SELECT * FROM fishlake_all_alerts WHERE closed_at IS NULL UNION ALL SELECT * FROM (SELECT * FROM fishlake_all_alerts WHERE closed_at IS NOT NULL ORDER BY opened_at DESC LIMIT 60) ORDER BY opened_at DESC'),
   rows(env.FISHLAKE_DB,"SELECT observed_at,received_at,pump_telemetry FROM fishlake_pump_readings WHERE station_id=? AND client_id=? AND (? IS NOT NULL) AND (CASE WHEN substr(id,1,5)='flp2:' THEN json_extract(measurements_json,'$.node')=? ELSE ?=3257761772 END) AND (? IS NULL OR observed_at>=?) ORDER BY received_at DESC LIMIT 100",a.station_id,a.client_id,mapping.node_num,mapping.node_num,mapping.node_num,mapping.node_since,mapping.node_since)
  ]);
  const data={actor:{role:actor.role,email:actor.email},station:{id:a.station_id,name:a.station_name,node:mapping.node_num},gateway:GW,health:h?{received_at:h.received_at,...JSON.parse(h.body)}:null,events:events.map(e=>({...e,payload:JSON.parse(e.payload)})),alerts,pumps:pumps.map(p=>({...p,pumps:JSON.parse(p.pump_telemetry)})),offline_minutes:a.offline_minutes,gateway_offline_minutes:a.gateway_offline_minutes};
  data.current_auto=delta?.alarm_ready?(delta.alarm_current?JSON.parse(delta.alarm_current):null):sourceSnapshots(data.events,true).current;data.revision=rev;data.pump_version=delta?.pump_ui_gen;data.ntfy={enabled:!!delta?.ntfy_enabled,mask:delta?.event_mask??3,configured:!!delta?.topic,verified:!!delta?.topic&&delta.topic===delta.verified_topic};if(actor.role==='admin'){data.ntfy.topic=delta?.topic||'';data.ntfy.deliveries=await rows(db,'SELECT kind,phase,created_at,sent_at,attempts,error FROM fishlake_ntfy_outbox ORDER BY created_at DESC LIMIT 30');}
  const own=await env.FISHLAKE_DB.prepare('SELECT active,(alert_mask | (pump_alert_mask << 4)) AS alert_mask FROM fishlake_email_subscribers WHERE client_id=? AND email=? COLLATE NOCASE').bind(a.client_id,actor.email||'').first();
  data.subscription={active:!!own?.active&&!!own?.alert_mask,mask:own?.active?own.alert_mask:0,notifications_enabled:!!a.notifications_enabled};
  if(actor.role==='admin')Object.assign(data,{config:c,operations:a,credential_ready:!!env.FISHLAKE_GATEWAY_KEY,email_ready:!data.ntfy.enabled&&await fishlakeEmailReady(env),releases:await rows(env.FISHLAKE_DB,'SELECT * FROM fishlake_releases ORDER BY created_at DESC LIMIT 30'),actions:await rows(env.FISHLAKE_DB,'SELECT * FROM fishlake_actions ORDER BY created_at DESC,rowid DESC LIMIT 30')});
  if(actor.role==='admin'){data.node_replacement=await env.FISHLAKE_DB.prepare('SELECT desired_node,requested_at FROM fishlake_node_replacement WHERE gateway_id=?').bind(GW).first();data.subscribers=await rows(env.FISHLAKE_DB,'SELECT email,active,(alert_mask | (pump_alert_mask << 4)) AS alert_mask,created_at,updated_at,active_since FROM fishlake_email_subscribers WHERE client_id=? ORDER BY active DESC,email',a.client_id);data.subscriber_deliveries=await rows(env.FISHLAKE_DB,'SELECT d.email,d.phase,d.created_at,d.sent_at,d.error,d.attempts,d.cancelled_at,f.kind FROM fishlake_subscriber_deliveries d JOIN fishlake_all_alerts f ON f.id=d.alert_id WHERE d.client_id=? ORDER BY d.created_at DESC,d.id DESC LIMIT 100',a.client_id);data.sender_status=null;}
{const p=await env.FISHLAKE_DB.prepare('SELECT revision,body,updated_at FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first();data.commissioning_plan=p?{revision:p.revision,updated_at:p.updated_at,...JSON.parse(p.body)}:null;data.registry={applied:mapping,desired_revision:c.revision+(p?.revision||0),acknowledged:mapping?.protocol===4&&mapping.revision===c.revision+(p?.revision||0)};const desired=data.commissioning_plan?.node??null,applied=mapping?.node_num??null;const inventory=await rows(env.FISHLAKE_DB,'SELECT node_num,make_type FROM fishlake_node_inventory');const make=n=>inventory.find(x=>x.node_num===n)?.make_type||'Unknown';data.approved_nodes=[...new Set([applied,desired].filter(n=>n!==null))].map(n=>({node:n,make_type:make(n),applied:n===applied,desired:n===desired}));if(actor.role!=='admin'){const cp=data.commissioning_plan;data.readonly_admin={gateway:{revision:c.revision,reboot_hours:c.reboot_hours,verbose:!!c.verbose,ota_enabled:!!c.ota_enabled,ota_version:c.ota_enabled?c.ota_version:null,legacy_poll_enabled:!!c.poll_enabled,legacy_poll_minutes:c.poll_minutes},plan:cp?{revision:cp.revision,name:cp.name,alarm_poll:cp.alarm_poll,alarm_poll_minutes:cp.alarm_poll_minutes,pump_poll:cp.pump_poll,pump_poll_minutes:cp.pump_poll_minutes,report_minutes:cp.report_minutes,alarm_mv:cp.alarm_mv,normal_mv:cp.normal_mv,alarm_confirm_ms:cp.alarm_confirm_ms,normal_confirm_ms:cp.normal_confirm_ms,heartbeat_normal_seconds:cp.heartbeat_normal_seconds,heartbeat_alarm_seconds:cp.heartbeat_alarm_seconds,pumps:cp.pumps.map(x=>Object.fromEntries(['offset_v','amps_per_v','run_on_a','run_off_a','baseline_a','high_a','startup_peak_a','settle_seconds'].map(k=>[k,x[k]])))}:null,registry:{desired_revision:data.registry.desired_revision,applied_revision:mapping?.revision??null,acknowledged:data.registry.acknowledged,applied_at:mapping?.applied_at??null},nodes:data.approved_nodes,notifications_enabled:!!a.notifications_enabled};delete data.commissioning_plan;delete data.registry;delete data.approved_nodes;}}
  return json(data);
 }

 if(path==='/api/fishlake/pump-history'&&method==='GET'){
  const mapping=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_registry_applied WHERE gateway_id=?').bind(GW).first();
  const hours=Number(url.searchParams.get('hours')||24);
  if(![6,12,24,72,168,336,720].includes(hours))return failure('Invalid pump history range');
  const before=url.searchParams.get('before'),beforeId=url.searchParams.get('before_id'),anchor=url.searchParams.get('to'),now=anchor?new Date(anchor):new Date();if(!Number.isFinite(now.getTime())||now.getTime()>Date.now()+60000||before&&(!Number.isFinite(Date.parse(before))||!beforeId||beforeId.length>160))return failure('Invalid history cursor');const cutoff=new Date(now.getTime()-hours*3600000).toISOString();
  const raw=await rows(env.FISHLAKE_DB,"SELECT id,observed_at,received_at,pump_telemetry,level,json_extract(measurements_json,'$.interval_start_ms') AS interval_start_ms,json_extract(measurements_json,'$.interval_end_ms') AS interval_end_ms FROM fishlake_pump_readings WHERE station_id=? AND client_id=? AND observed_at>=? AND observed_at<=? AND (? IS NOT NULL) AND (CASE WHEN substr(id,1,5)='flp2:' THEN json_extract(measurements_json,'$.node')=? ELSE ?=3257761772 END) AND (? IS NULL OR observed_at>=?) AND (? IS NULL OR observed_at<? OR (observed_at=? AND id<?)) ORDER BY observed_at DESC,id DESC LIMIT 129",a.station_id,a.client_id,cutoff,now.toISOString(),mapping.node_num,mapping.node_num,mapping.node_num,mapping.node_since,mapping.node_since,before,before,before,beforeId);
  const samples=[];
  for(const r of raw.slice(0,128).reverse()){
   try{const p=JSON.parse(r.pump_telemetry);if(p&&typeof p==='object'&&!Array.isArray(p))samples.push({at:r.observed_at,received_at:r.received_at,interval_seconds:Number.isFinite(r.interval_start_ms)&&Number.isFinite(r.interval_end_ms)?((r.interval_end_ms-r.interval_start_ms)>>>0)/1000:null,pumps:{'1':p['1']||null,'2':p['2']||null},level:typeof r.level==='number'?r.level:null});}catch{}
  }
  return json({hours,from:cutoff,to:now.toISOString(),truncated:false,next:raw.length>128?{before:raw[127].observed_at,before_id:raw[127].id}:null,samples});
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
  if(!validEmail(email)||!validMask(d.mask))return failure('Enter a valid email and choose alerts');
  await savePreference(env,a,email,d.mask);
  await audit(env,actor.email,'subscription-updated',{email,mask:d.mask});
  return json({ok:true,message:d.mask?'Subscriber preferences saved.':'Subscriber disabled.'});
 }
 if(path==='/api/fishlake/test-email'){
  if(!(await fishlakeEmailReady(env)))return failure('Email provider unavailable',503);
  const kinds={alarm:'Alarm contact active',restoration:'Alarm restored',station:'Station offline',gateway:'Gateway offline',pumpfault:'Pump reported fault',pumphigh:'High average running current',pumpmissing:'Pump telemetry overdue'};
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
 if(path==='/api/fishlake/ntfy-test'){
  if(!validTopic(d.topic))return failure('Use a unique ntfy topic of 12–80 letters, digits, underscores or hyphens.');
  const n=await env.FISHLAKE_DB.prepare('SELECT topic,enabled FROM fishlake_ntfy_settings WHERE id=1').first();
  if(n.enabled&&n.topic!==d.topic)return failure('Disable the current ntfy topic before testing a new one.',409);
  try{await publishNtfy(env,d.topic,'Fishlake test','Test notification from Fishlake monitoring.');}
  catch{return failure('ntfy rejected the test; existing notification delivery was not changed.',503);}
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_ntfy_settings SET topic=?,verified_topic=?,verified_at=? WHERE id=1 AND (enabled=0 OR topic=?)').bind(d.topic,d.topic,new Date().toISOString(),d.topic).run();
  await audit(env,actor.email,'ntfy-test',{verified:true});return json({ok:true,message:'Test accepted by ntfy. Confirm receipt on the subscribed phone before enabling push.'});
 }
 if(path==='/api/fishlake/ntfy-settings'){
  if(typeof d.enabled!=='boolean'||!validMask(d.mask))return failure('Invalid ntfy preferences.');
  const n=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_ntfy_settings WHERE id=1').first();
  if(d.enabled&&(!validTopic(d.topic)||d.topic!==n.verified_topic||d.topic!==n.topic||!d.mask))return failure('Test this exact topic successfully and select notification events before enabling.',409);
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_ntfy_settings SET enabled=?,event_mask=? WHERE id=1').bind(Number(d.enabled),d.mask).run();
  await audit(env,actor.email,'ntfy-settings',{enabled:d.enabled,mask:d.mask});return json({ok:true,message:d.enabled?'ntfy push enabled. Fishlake email processing is paused.':'ntfy disabled. Existing email delivery is available.'});
 }
if(path==='/api/fishlake/node-make'){
  const p=await env.FISHLAKE_DB.prepare('SELECT body FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first(),m=await env.FISHLAKE_DB.prepare('SELECT node_num FROM fishlake_registry_applied WHERE gateway_id=?').bind(GW).first();
  if(!Number.isInteger(d.node)||![p?JSON.parse(p.body).node:null,m?.node_num].includes(d.node)||!['Seeed','RAK','Heltec','Other','Unknown'].includes(d.make_type))return failure('Select a saved or applied station node and its radio make');
  await env.FISHLAKE_DB.prepare('INSERT INTO fishlake_node_inventory(node_num,make_type,updated_at) VALUES(?,?,?) ON CONFLICT(node_num) DO UPDATE SET make_type=excluded.make_type,updated_at=excluded.updated_at').bind(d.node,d.make_type,new Date().toISOString()).run();await audit(env,actor.email,'node-make',{node:d.node,make_type:d.make_type});return json({ok:true,message:'Radio make saved.'});
 }
 if(path==='/api/fishlake/node-registry'){
  const db=env.FISHLAKE_DB,old=await db.prepare('SELECT revision,body FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first();
  if(!old||d.plan_revision!==old.revision)return failure('Registry changed. Refresh before saving.',409);
  const plan=JSON.parse(old.body),n=d.node,valid=Number.isInteger(n)&&n>=4&&n<4294967295&&n!==2454991152;
  if(!valid||!['add','remove'].includes(d.action))return failure('Select a valid station node ID and action');
  if(d.action==='add'){
   if(plan.node!==null)return failure('The current Fishlake receiver supports one station. Remove the desired node before adding another.',409);
   if(!['Seeed','RAK','Heltec','Other','Unknown'].includes(d.make_type))return failure('Select the radio make');
   plan.node=n;
  }else{
   if(plan.node!==n)return failure('This node is not in the desired registry or removal is already pending.',409);
   plan.node=null;
  }
  const now=new Date().toISOString(),statements=[db.prepare('UPDATE fishlake_commissioning_plan SET revision=revision+1,body=?,updated_at=?,updated_by=? WHERE gateway_id=? AND revision=? RETURNING revision').bind(JSON.stringify(plan),now,actor.email,GW,old.revision)];
  if(d.action==='add')statements.push(db.prepare("INSERT INTO fishlake_node_inventory(node_num,make_type,updated_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM fishlake_commissioning_plan WHERE gateway_id=? AND revision=? AND updated_at=? AND json_extract(body,'$.node')=?) ON CONFLICT(node_num) DO UPDATE SET make_type=excluded.make_type,updated_at=excluded.updated_at").bind(n,d.make_type,now,GW,old.revision+1,now,n));
  const result=await db.batch(statements);
  if(!result[0]?.results?.length)return failure('Registry changed. Refresh before saving.',409);
  await audit(env,actor.email,'registry-'+d.action,{node:n,revision:old.revision+1,make_type:d.action==='add'?d.make_type:null});
  return json({ok:true,message:d.action==='add'?'Node added to desired registry. Awaiting gateway acknowledgement.':'Removal queued. Node remains applied until the gateway acknowledges the new registry.'});
 }
 if(path==='/api/fishlake/commissioning-plan'){
 const p=d.plan, validNode=n=>n===null||(Number.isInteger(n)&&n>=4&&n<4294967295&&n!==2454991152), inRange=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b, nullable=(n,a,b)=>n===null||inRange(n,a,b), integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b, mins=n=>[5,10,15,30,60].includes(n);
 if(!p||!validNode(p.node)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||typeof p.alarm_poll!=='boolean'||typeof p.pump_poll!=='boolean'||!mins(p.alarm_poll_minutes)||!mins(p.pump_poll_minutes)||!mins(p.report_minutes)||!integer(p.alarm_mv,0,3300)||!integer(p.normal_mv,0,3300)||p.alarm_mv>=p.normal_mv||!integer(p.alarm_confirm_ms,1,60000)||!integer(p.normal_confirm_ms,1,60000)||!integer(p.heartbeat_normal_seconds,15,3600)||!integer(p.heartbeat_alarm_seconds,15,3600)||!Array.isArray(p.pumps)||p.pumps.length!==2||!Number.isInteger(d.plan_revision))return failure('Invalid commissioning plan');
 for(const x of p.pumps){if(!x||!nullable(x.offset_v,0,3.3)||!nullable(x.amps_per_v,0.000001,10000)||!nullable(x.run_on_a,0,1000)||!nullable(x.run_off_a,0,1000)||!nullable(x.baseline_a,0,1000)||!nullable(x.high_a,0,1000)||!nullable(x.startup_peak_a,0,1000)||!nullable(x.settle_seconds,0,600)||(x.run_on_a!==null&&x.run_off_a!==null&&x.run_off_a>=x.run_on_a))return failure('Invalid pump calibration or thresholds; off current must be below on current');}
 const currentPlan=await env.FISHLAKE_DB.prepare('SELECT revision,body FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first();if(!currentPlan||currentPlan.revision!==d.plan_revision)return failure('Commissioning plan changed; refresh before saving',409);if(p.node!==JSON.parse(currentPlan.body).node)return failure('Manage station nodes in Approved node registry',409);
 const clean={node:p.node,name:p.name.trim(),alarm_poll:p.alarm_poll,alarm_poll_minutes:p.alarm_poll_minutes,pump_poll:p.pump_poll,pump_poll_minutes:p.pump_poll_minutes,report_minutes:p.report_minutes,alarm_mv:p.alarm_mv,normal_mv:p.normal_mv,alarm_confirm_ms:p.alarm_confirm_ms,normal_confirm_ms:p.normal_confirm_ms,heartbeat_normal_seconds:p.heartbeat_normal_seconds,heartbeat_alarm_seconds:p.heartbeat_alarm_seconds,pumps:p.pumps.map(x=>Object.fromEntries(['offset_v','amps_per_v','run_on_a','run_off_a','baseline_a','high_a','startup_peak_a','settle_seconds'].map(k=>[k,x[k]])))};
 const changed=await env.FISHLAKE_DB.prepare('UPDATE fishlake_commissioning_plan SET revision=revision+1,body=?,updated_at=?,updated_by=? WHERE gateway_id=? AND revision=? RETURNING revision').bind(JSON.stringify(clean),new Date().toISOString(),actor.email,GW,d.plan_revision).first();
 if(!changed)return failure('Commissioning plan changed; refresh before saving',409);
 await audit(env,actor.email,'commissioning-plan-saved',{revision:changed.revision,node:clean.node});return json({ok:true,message:'Plan saved. V2 registry and polling settings synchronize at next gateway check-in; calibration and alarm thresholds are recorded only.'});
 }
 if(path==='/api/fishlake/node-replacement')return failure('Use Approved node registry',410);
 if(path==='/api/fishlake/notification-settings'){
  if(typeof d.notifications_enabled!=='boolean'||!Number.isInteger(d.offline_minutes)||d.offline_minutes<5||d.offline_minutes>1440||!Number.isInteger(d.gateway_offline_minutes)||d.gateway_offline_minutes<5||d.gateway_offline_minutes>1440)return failure('Invalid notification settings');
  if(d.notifications_enabled&&!(await fishlakeEmailReady(env)))return failure('Email delivery is not configured. Add the email provider before enabling notifications.',409);
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_operations SET notifications_enabled=?,offline_minutes=?,gateway_offline_minutes=? WHERE gateway_id=?').bind(+d.notifications_enabled,d.offline_minutes,d.gateway_offline_minutes,GW).run();
  await audit(env,actor.email,'notification-settings',d);return json({ok:true,message:'Fishlake email settings saved.'});
 }
 if(path==='/api/fishlake/settings'){
  if(typeof d.poll_enabled!=='boolean'||![5,10,15,30,60].includes(d.poll_minutes)||![0,12,24,168].includes(d.reboot_hours)||typeof d.verbose!=='boolean')return failure('Invalid gateway settings');
  if(Object.hasOwn(d,'notifications_enabled')){
  if(typeof d.notifications_enabled!=='boolean'||!Number.isInteger(d.offline_minutes)||d.offline_minutes<5||d.offline_minutes>1440||!Number.isInteger(d.gateway_offline_minutes)||d.gateway_offline_minutes<5||d.gateway_offline_minutes>1440)return failure('Invalid notification settings');
  if(d.notifications_enabled&&!(await fishlakeEmailReady(env)))return failure('Email delivery is not configured. Add the email provider before enabling notifications.',409);
  }
  const changed=await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET revision=revision+1,poll_enabled=?,poll_minutes=?,reboot_hours=?,verbose=? WHERE gateway_id=? AND revision=? RETURNING revision').bind(+d.poll_enabled,d.poll_minutes,d.reboot_hours,+d.verbose,GW,c.revision).first();
  if(!changed)return failure('Settings changed. Refresh before saving.',409);
  if(Object.hasOwn(d,'notifications_enabled')){await env.FISHLAKE_DB.prepare('UPDATE fishlake_operations SET notifications_enabled=?,offline_minutes=?,gateway_offline_minutes=? WHERE gateway_id=?').bind(+d.notifications_enabled,d.offline_minutes,d.gateway_offline_minutes,GW).run();}
  await audit(env,actor.email,'settings',d);return json({ok:true,revision:changed.revision});
 }
 if(path==='/api/fishlake/read-now'){
  const h=await env.FISHLAKE_DB.prepare('SELECT received_at,body FROM fishlake_sentinel_health WHERE gateway_id=?').bind(GW).first();
  const m=await env.FISHLAKE_DB.prepare('SELECT * FROM fishlake_registry_applied WHERE gateway_id=?').bind(GW).first(),p=await env.FISHLAKE_DB.prepare('SELECT revision,body FROM fishlake_commissioning_plan WHERE gateway_id=?').bind(GW).first(),cap=h&&JSON.parse(h.body).auto_dm_state;
  if(!h||Date.now()-Date.parse(h.received_at)>900000||m.node_num===null||cap?.node!==m.node_num||!(cap.poll_protocol===3&&m.protocol===3||cap.poll_protocol===4&&m.protocol===4&&m.revision===c.revision+p.revision&&JSON.parse(p.body).node===m.node_num))return failure('Read now requires a recent gateway heartbeat acknowledging the current station.',409);
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_operations SET force_poll_revision=force_poll_revision+1,force_poll_requested_at=CURRENT_TIMESTAMP WHERE gateway_id=?').bind(GW).run();
  await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET revision=revision+1 WHERE gateway_id=?').bind(GW).run();
  await audit(env,actor.email,'read-now',{node:m.node_num});return json({ok:true,message:'Queued for the next gateway sync (up to five minutes).'});
 }
 if(path==='/api/fishlake/release'){
  if(!validRelease(d))return failure('Use an immutable Fishlake application URL, version and SHA-256.');
  const r=await fetch(d.url,{redirect:'error'});if(!r.ok)return failure('Firmware download failed',422);
  if(Number(r.headers.get('content-length'))>0x5a0000)return failure('Application too large',422);
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(bytes.length<4096||bytes.length>=0x5a0000||bytes[0]!==0xe9||!(/Fishlake Sentinel Gateway V[12]/.test(new TextDecoder().decode(bytes))))return failure('Not a Fishlake application image',422);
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
  if(JSON.parse(h.body).firmware==='FISHLAKE-GATEWAY-V1'&&r.url.includes('/Fishlake-Sentinel-Gateway-v2/'))return failure('V1 firmware rejects V2 directory URLs. Install V2 by USB or verified V1-compatible bridge release.',409);
  if(c.ota_enabled)return failure('Disable the pending update before approving another.',409);
  const changed=await env.FISHLAKE_DB.prepare('UPDATE fishlake_sentinel_config SET ota_enabled=1,ota_version=?,ota_url=?,ota_sha256=?,revision=revision+1 WHERE gateway_id=? AND revision=? AND ota_enabled=0 RETURNING revision').bind(r.version,r.url,r.sha256,GW,c.revision).first();
  if(!changed)return failure('Settings changed. Refresh before approving.',409);
  await audit(env,actor.email,'ota-approved',{version:r.version,sha256:r.sha256});return json({ok:true});
 }
 return failure('Not found',404);
}