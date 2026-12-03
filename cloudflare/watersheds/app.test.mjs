import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appFetch} from './app.js';
import {database} from './test-db.mjs';
import {ownerCookie,subscriberCookie,hash} from './app-auth.js';
import {evaluateQueue,evaluateOffline,dispatch} from './app-alerts.js';
import {replayBackups} from './app-backup.js';
import {runNativeAcceptance} from './native-acceptance.js';
import {normalizePackets,storeNativePackets} from './native.js';

const packet=(id,type='mx2001',payload={water_level_ft:1,temperature_c:10},node=1949224949)=>({from:node,type,packet_id:id,timestamp:Math.floor(Date.now()/1000),payload,radio:{rssi:-90,snr:5,hops_away:2}});
async function call(env,path,body,headers={}){
 const pending=[];const request=new Request(env.APP_ORIGIN+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const response=await appFetch(request,env,{waitUntil(p){pending.push(p);}});const data=await response.json();await Promise.all(pending);return {response,data,status:response.status};
}
const send=(env,body)=>call(env,'/api/ingest',body,{'x-ingest-key':env.INGEST_KEY});
const signedOwner=async env=>(await ownerCookie(env)).split(';')[0];
function rule(sqlite,extra={}){const r={id:1,node_num:1949224949,station_name:'Pack Creek',parameter:'water_level_ft',direction:'above',threshold:2,reset_value:1.5,recipients:JSON.stringify(['a@example.test','b@example.test']),...extra};const keys=Object.keys(r);sqlite.prepare('INSERT INTO alert_rules('+keys.join(',')+') VALUES('+keys.map(()=>'?').join(',')+')').run(...keys.map(k=>r[k]));}

test('production health rejects missing, failed, stale and invalid scheduler state and recovers',async()=>{
 const {env,sqlite}=database();env.APP_MODE='production';env.ALERTS_ENABLED='true';
 assert.equal((await call(env,'/health')).status,503);
 for(const value of ['broken',JSON.stringify({ok:true,at:'invalid'}),JSON.stringify({ok:false,at:new Date().toISOString()}),JSON.stringify({ok:true,at:new Date(Date.now()-360000).toISOString()}),JSON.stringify({ok:true,at:new Date(Date.now()+120000).toISOString()})]){
  sqlite.prepare("INSERT OR REPLACE INTO app_state(key,value) VALUES('scheduler_health',?)").run(value);
  assert.equal((await call(env,'/health')).status,503,value);
 }
 sqlite.prepare("UPDATE app_state SET value=? WHERE key='scheduler_health'").run(JSON.stringify({ok:true,at:new Date().toISOString()}));
 const healthy=await call(env,'/api/health');assert.equal(healthy.status,200);assert.equal(healthy.data.scheduler.fresh,true);
 for(const name of ['INGEST_ENABLED','ALERTS_ENABLED','BACKUP']){
  const previous=env[name];env[name]=name==='BACKUP'?undefined:'false';
  assert.equal((await call(env,'/health')).status,503,name);env[name]=previous;
 }
});
test('isolated staging health does not require a production cron',async()=>{
 const {env}=database();const result=await call(env,'/health');
 assert.equal(result.status,200);assert.equal(result.data.scheduler.fresh,false);
});

test('complete application passes the native packet acceptance suite',async()=>{
 const {env}=database();const original=globalThis.fetch;globalThis.fetch=()=>{throw new Error('Unexpected external request');};
 try{const result=await runNativeAcceptance(env,appFetch,'application-local-v1');assert.equal(result.ok,true);assert.equal(result.checks,19);}finally{globalThis.fetch=original;}
});
test('owner login preserves credentials, signs a secure session and rejects CSRF/tampering',async()=>{
 const {env}=database();
 assert.equal((await call(env,'/api/system-admin-auth',{action:'login',password:'wrong'})).status,401);
 assert.equal((await call(env,'/api/system-admin-auth',{action:'login',password:env.OWNER_PASSWORD},{Origin:'https://hostile.test'})).status,403);
 const login=await call(env,'/api/system-admin-auth',{action:'login',password:env.OWNER_PASSWORD});assert.equal(login.status,200);
 const cookie=login.response.headers.get('set-cookie');assert.match(cookie,/HttpOnly; Secure; SameSite=Strict; Path=\//);
 const headers={Cookie:cookie.split(';')[0]};assert.equal((await call(env,'/api/private-stations',undefined,headers)).data.authenticated,true);
 assert.equal((await call(env,'/api/system-admin-auth',undefined,headers)).status,200);
 assert.equal((await call(env,'/api/private-stations',undefined,{Cookie:headers.Cookie.slice(0,-1)+'x'})).data.authenticated,false);
 assert.equal((await call(env,'/api/system-admin-auth')).status,401);
});
test('Moab publishes wired air readings only; other private telemetry stays withheld',async()=>{
 const {env,sqlite}=database();
 await send(env,packet(1));await send(env,packet(2,'device',{battery_percent:99},2740603892));
 const data=(await call(env,'/api/watershed-readings?hours=24')).data;
 assert.equal(data.readings.some(r=>r.node_num===2740603892),false);assert.equal(data.stations.some(r=>r.node_num===2740603892),true);
 const moab=await call(env,'/api/watershed-readings?node=2740603892');assert.equal(moab.status,200);assert.equal(moab.data.readings.length,0);
 const privateData=await call(env,'/api/watershed-readings?node=2740603892',undefined,{Cookie:await signedOwner(env)});
 assert.equal(privateData.status,200);assert.equal(privateData.data.readings[0].metrics.battery_percent,99);
 const catalog=await call(env,'/api/rating-curves');assert.equal(catalog.status,200);
});
test('production preview permits owner reads and blocks mutations before cutover',async()=>{
 const {env,sqlite}=database();env.ADMIN_WRITE_ENABLED='false';env.INGEST_ENABLED='false';
 const login=await call(env,'/api/system-admin-auth',{action:'login',password:env.OWNER_PASSWORD});assert.equal(login.status,200);
 const headers={Cookie:login.response.headers.get('set-cookie').split(';')[0]};
 assert.equal((await call(env,'/api/watershed-alerts',undefined,headers)).status,200);
 assert.equal((await call(env,'/api/watershed-alerts',{action:'save_gateway_control',water_enabled:false,authorized_admin_node:1},headers)).status,503);
 assert.equal((await call(env,'/api/qaqc',{action:'review'},headers)).status,503);
 assert.equal((await send(env,packet(1))).status,503);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM creek_observations').get().n,0);
});
test('rating, calibration measurements, pH and water-quality JSON survive D1 reads',async()=>{
 const {env,sqlite}=database();
 sqlite.prepare('UPDATE creek_stations SET rating_curve=? WHERE node_num=1949224949').run(JSON.stringify({active:true,coefficient_a:2,stage_offset_ft:0,exponent_b:2,curve_version:7,valid_stage_min_ft:1,valid_stage_max_ft:3}));
 await send(env,packet(1,'mx2001',{water_level_ft:2,temperature_c:0}));
 await send(env,packet(2,'mx2501',{protocol:1,logger_model:'MX2501',logger_mac:'D6:72:72:0F:FD:05',sequence:1,ph:7.2,temperature_c:0,electrode_mv:-4}));
 sqlite.exec("INSERT INTO water_quality_sites(site_id,site_code,drainage,site_name,sort_order) VALUES(1,'PC','Pack','Pack',1);INSERT INTO water_quality_records(record_id,site_id,sampled_at,measurements,source_document,source_row_number) VALUES(1,1,'2026-12-01T00:00:00Z','{\"ph\":7.5}','test',1)");
 const data=(await call(env,'/api/watershed-readings?hours=24&node=1949224949')).data;
 assert.equal(data.readings.find(r=>r.telemetry_type==='mx2001').discharge_cfs,8);
 assert.equal(data.readings.find(r=>r.telemetry_type==='mx2001').temperature_c,0);
 assert.equal((await call(env,'/api/pack-creek-ph?node=1949224949&hours=12')).data.latest.ph,7.2);
 assert.equal((await call(env,'/api/water-quality')).data.samples[0].measurements.ph,7.5);
});
test('strict crossings, hysteresis, duplicate retries, stale readings and pH separation preserve alert semantics',async()=>{
 const {env,sqlite}=database();rule(sqlite);
 for(const [i,level]of [[1,2],[2,2.1],[3,2.2],[4,1.5],[5,1.49],[6,2.1]]){const body={...packet(i,'mx2001',{water_level_ft:level,temperature_c:10}),observed_at:new Date(Date.now()-60000+i*1000).toISOString()};delete body.timestamp;await send(env,body);await evaluateQueue(env);}
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM alert_deliveries').get().n,4);
 await send(env,packet(6,'mx2001',{water_level_ft:3,temperature_c:10}));await evaluateQueue(env);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM alert_deliveries').get().n,4);
 const stale={...packet(8),timestamp:Math.floor(Date.now()/1000)-4*3600,payload:{water_level_ft:100,temperature_c:10}};await send(env,stale);await evaluateQueue(env);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM alert_deliveries').get().n,4);
});
test('email dispatch claims each recipient once, uses existing idempotency namespace and retries provider failures',async()=>{
 const {env,sqlite}=database();rule(sqlite);await send(env,packet(1,'mx2001',{water_level_ft:3,temperature_c:10}));await evaluateQueue(env);
 const enabled={...env,ALERTS_ENABLED:'true'},original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{calls.push({url,init});return Response.json({id:'provider-'+calls.length});};
 try{assert.equal((await dispatch(enabled)).sent,2);assert.equal((await dispatch(enabled)).sent,0);assert.equal(calls.length,2);assert.match(calls[0].init.headers['Idempotency-Key'],/^watershed-alert-/);}finally{globalThis.fetch=original;}
});
test('offline alerts send once per outage and cancel pending notices when a station resumes',async()=>{
 const {env,sqlite}=database();rule(sqlite,{parameter:'offline_hours',threshold:1,reset_value:0,created_at:new Date(Date.now()-3*3600000).toISOString()});
 await evaluateOffline(env);await evaluateOffline(env);assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM alert_deliveries').get().n,2);
 await send(env,packet(1));await evaluateOffline(env);assert.equal(sqlite.prepare('SELECT active FROM alert_rules').get().active,0);
 assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM alert_deliveries WHERE status='cancelled'").get().n,2);
});
test('subscribers can manage only their own public station rules and one-time links cannot be reused',async()=>{
 const {env,sqlite}=database(),email='a@example.test',cookie=(await subscriberCookie(env,email)).split(';')[0];
 const body={action:'save_rule',node_num:1949224949,parameter:'water_level_ft',direction:'above',threshold:2,reset_value:1,enabled:true};
 assert.equal((await call(env,'/api/watershed-public',body,{Cookie:cookie})).status,200);
 const other=(await subscriberCookie(env,'b@example.test')).split(';')[0];
 assert.equal((await call(env,'/api/watershed-public',{action:'delete_rule',id:1},{Cookie:other})).status,404);
 assert.equal((await call(env,'/api/watershed-public',{...body,node_num:2740603892},{Cookie:cookie})).status,403);
 assert.equal((await call(env,'/api/watershed-public',undefined,{Cookie:cookie})).data.rules.length,1);
 const token='a'.repeat(43);sqlite.prepare('INSERT INTO watershed_public_email_access(email,token_hash,token_expires_at) VALUES(?,?,?)').run('verify@example.test',await hash(token),new Date(Date.now()+600000).toISOString());
 assert.equal((await call(env,'/api/watershed-public',{action:'verify',token})).status,200);
 assert.equal((await call(env,'/api/watershed-public',{action:'verify',token})).status,401);
});
test('QA catalog, comparison, settings, review and audit use D1 and never modify raw measurements',async()=>{
 const {env,sqlite}=database();const firstPacket=packet(1);await send(env,firstPacket);await send(env,packet(2,'water_distance',{water_level_ft:1.1,stage_calibrated:true}));
 const headers={Cookie:await signedOwner(env)};
 assert.equal((await call(env,'/api/qaqc')).status,401);
 const catalog=await call(env,'/api/qaqc',undefined,headers);assert.equal(catalog.status,200);assert.ok(catalog.data.series.length>=3);
 const series=await call(env,'/api/qaqc?op=series&node=1949224949&series=mx2001%7Cstage_ft&hours=72',undefined,headers);assert.equal(series.status,200);assert.equal(series.data.points.length,1);assert.equal(series.data.peer.length,1);
 const id=series.data.points[0].id;
 assert.equal((await call(env,'/api/qaqc',{action:'review',node_num:1949224949,series_key:'mx2001|stage_ft',observation_id:id,decision:'rejected',note:'Test review only'},headers)).status,200);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM qaqc_audit').get().n,1);
 assert.deepEqual(JSON.parse(sqlite.prepare('SELECT raw FROM creek_observations WHERE source_id=?').get(id).raw),firstPacket);
 const compare=await call(env,'/api/qaqc',{action:'compare',hours:72,series:[{node_num:1949224949,series_key:'mx2001|stage_ft'},{node_num:1949224949,series_key:'water_distance|stage_ft'}]},headers);assert.equal(compare.status,200);assert.equal(compare.data.series[0].points[0].review,'rejected');
});
test('database outages are acknowledged only after durable backup and replay preserves packet identities',async()=>{
 const {env,sqlite,kv}=database();const broken={prepare(){throw new Error('D1 unavailable');},batch(){throw new Error('D1 unavailable');}};
 const result=await send({...env,DB:broken},packet(77));assert.equal(result.status,201);assert.equal(result.data.backed_up,1);assert.equal(kv.size,1);
 assert.equal((await send({...env,DB:broken,BACKUP:undefined},packet(78))).status,503);
 const replay=await replayBackups(env);assert.equal(replay.replayed,1);assert.equal(kv.size,0);assert.equal(sqlite.prepare('SELECT packet_id FROM creek_observations').get().packet_id,'mesh:1949224949:77');
});

const blePacket=timestamp=>({from:2740603892,type:'telemetry',packet_id:3422552066,timestamp,payload:{temperature:0,temperature_c:0,source:'heltec_ble',logger_model:'MX2203'}});
test('direct BLE packet IDs can restart without dropping later observations or duplicating legacy retries',async()=>{
 const {env,sqlite}=database(),old=blePacket(1793266470),next=blePacket(1795541657);
 const {rows}=await normalizePackets(old),legacy={...rows[0],packet_id:rows[0].legacy_packet_id};delete legacy.legacy_packet_id;
 await storeNativePackets(env.DB,[legacy]);
 assert.equal((await send(env,old)).data.stored,0);
 assert.equal((await send(env,next)).data.stored,1);
 assert.equal((await send(env,next)).data.stored,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM creek_observations').get().n,2);
 assert.match(sqlite.prepare('SELECT packet_id FROM creek_observations WHERE packet_id!=?').get(legacy.packet_id).packet_id,/:ble:2026-11-24T17:34:17.000Z$/);
});
test('BLE outage spool distinguishes restarted IDs and clears a replay already present under its legacy ID',async()=>{
 const {env,sqlite,kv}=database(),old=blePacket(1793266470),next=blePacket(1795541657),broken={prepare(){throw Error('D1 unavailable');},batch(){throw Error('D1 unavailable');}};
 const {rows}=await normalizePackets(old),legacy={...rows[0],packet_id:rows[0].legacy_packet_id};delete legacy.legacy_packet_id;
 await storeNativePackets(env.DB,[legacy]);
 assert.equal((await send({...env,DB:broken},old)).status,201);
 assert.equal((await send({...env,DB:broken},next)).status,201);assert.equal(kv.size,2);
 assert.equal((await replayBackups(env)).replayed,2);assert.equal(kv.size,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM creek_observations').get().n,2);
});
test('legacy BLE deletion tombstones block resurrection while allowing a later measurement with the reused radio ID',async()=>{
 const {env,sqlite}=database(),old=blePacket(1793266470),next=blePacket(1795541657),{rows}=await normalizePackets(old);
 sqlite.prepare('INSERT INTO telemetry_deleted_observations(original_source_id,removal_reason,observation) VALUES(1,?,?)').run('Test deleted legacy observation',JSON.stringify({packet_id:rows[0].legacy_packet_id,observed_at:rows[0].observed_at}));
 assert.equal((await send(env,old)).data.stored,0);assert.equal((await send(env,next)).data.stored,1);
});
