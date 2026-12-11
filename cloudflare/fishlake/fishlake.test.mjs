import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {fishlakeApi,validRelease} from './api.js';
import receiver,{validAlarm} from './receiver.js';
import {acceptAlarm,evaluateAlerts,observationTime,sourceSnapshots,NODE,GW} from './data.js';
import {page} from './page.js';
function setup(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec("CREATE TABLE clients(id TEXT PRIMARY KEY,name TEXT,alert_email TEXT);CREATE TABLE stations(id TEXT PRIMARY KEY,client_id TEXT,name TEXT);CREATE TABLE readings(station_id TEXT,client_id TEXT,observed_at TEXT,received_at TEXT,pump_telemetry TEXT);INSERT INTO clients VALUES('fish','Fishlake NF','operator@example.test');INSERT INTO stations VALUES('doctor','fish','Doctor Creek');CREATE TABLE fishlake_sentinel_config(gateway_id TEXT PRIMARY KEY,revision INTEGER,poll_enabled INTEGER,poll_minutes INTEGER,reboot_hours INTEGER,verbose INTEGER,ota_enabled INTEGER,ota_version TEXT,ota_url TEXT,ota_sha256 TEXT);INSERT INTO fishlake_sentinel_config VALUES('heltec-fishlake',1,1,5,0,0,0,NULL,NULL,NULL);CREATE TABLE fishlake_sentinel_health(gateway_id TEXT PRIMARY KEY,received_at TEXT,body TEXT);");
 sqlite.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
 const DB={prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return{results:sqlite.prepare(sql).all(...args)};},async run(){return{meta:sqlite.prepare(sql).run(...args)};}};}};
 return{sqlite,env:{DB,FISHLAKE_GATEWAY_KEY:'fl_'+'a'.repeat(27)}};
}
const admin={role:'admin',email:'owner@example.test'};
const req=(path='',body,origin='https://fishlake.example')=>new Request('https://fishlake.example/api/fishlake'+path,body?{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}:{});
const packet=(state='ALARM',seq=1,reason='CHANGE',ago=0)=>({gateway:GW,node:NODE,packet_id:seq,state,reason,raw:state==='ALARM'?0:1,seq,up_ms:seq*10000,changes:seq,lost:0,gateway_dropped:0,received_utc:Math.floor((Date.now()-ago)/1000),age_ms:ago,rssi:-80,snr:4});
test('Fishlake tenant and owner permissions are enforced before read or mutation',async()=>{
 const{env}=setup();for(const actor of [null,{role:'client',clients:['other']},{role:'viewer'}])assert.equal((await fishlakeApi(req(),env,actor)).status,403);
 assert.equal((await fishlakeApi(req(),env,{role:'client',clients:['fish'],email:'client@example.test'})).status,200);
 assert.equal((await fishlakeApi(req('/provision',{}),env,{role:'client',clients:['fish']})).status,403);
 assert.equal((await fishlakeApi(req('/provision',{},'https://evil.test'),env,admin)).status,403);
 const data=await(await fishlakeApi(req(),env,{role:'client',clients:['fish']})).json();assert.equal(data.config,undefined);assert.equal(data.operations,undefined);assert.equal(data.credential_ready,undefined);
});
test('receiver fails closed for missing/wrong credentials and rejects other source identities',async()=>{
 const{env}=setup();const request=(p,key)=>new Request('https://receiver.test/v1/alarm',{method:'POST',headers:{'X-Ingest-Key':key},body:JSON.stringify(p)});
 assert.equal((await receiver.fetch(request(packet(),'wrong'),env)).status,401);
 assert.equal((await receiver.fetch(request(packet(),'wrong'),{DB:env.DB})).status,503);
 assert.equal(validAlarm({...packet(),node:1949224949}),false);
 assert.equal((await receiver.fetch(request({...packet(),gateway:'heltec-moab'},env.FISHLAKE_GATEWAY_KEY),env)).status,422);
 assert.equal((await receiver.fetch(request(packet(),env.FISHLAKE_GATEWAY_KEY),env)).status,200);
});
test('duplicate alarms produce one event/alert, UNKNOWN and diagnostic replies never clear alarms',async()=>{
 const{env,sqlite}=setup();const p=packet();await acceptAlarm(env,p);await acceptAlarm(env,p);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM fishlake_events').get().n,1);assert.equal(sqlite.prepare('SELECT count(*) n FROM fishlake_alerts').get().n,1);
 await acceptAlarm(env,packet('UNKNOWN',2));await acceptAlarm(env,packet('NORMAL',3,'DM'));assert.equal(sqlite.prepare("SELECT count(*) n FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL").get().n,1);
 await acceptAlarm(env,packet('NORMAL',4));assert.equal(sqlite.prepare("SELECT count(*) n FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL").get().n,0);
});
test('backlogged observations cannot overwrite newer alarm state and offline uses observation age',async()=>{
 const{env,sqlite}=setup();await acceptAlarm(env,packet('ALARM',2));await acceptAlarm(env,packet('NORMAL',1,'CHANGE',3600000));
 assert.equal(sqlite.prepare("SELECT count(*) n FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL").get().n,1);
 await evaluateAlerts(env,Date.now()+16*60000);assert.equal(sqlite.prepare("SELECT count(*) n FROM fishlake_alerts WHERE kind='station-offline' AND closed_at IS NULL").get().n,1);
 const observed=observationTime({...packet(),received_utc:4294967295,age_ms:60000},Date.now());assert.ok(Date.now()-Date.parse(observed)>=60000);
});
test('settings require revision, enforce intervals, and cannot claim unconfigured mail delivery',async()=>{
 const{env}=setup(),settings={expected_revision:1,poll_enabled:true,poll_minutes:5,reboot_hours:0,verbose:false,notifications_enabled:false,recipient:'operator@example.test',offline_minutes:15,gateway_offline_minutes:15};
 assert.equal((await fishlakeApi(req('/settings',{...settings,poll_minutes:1}),env,admin)).status,400);
 assert.equal((await fishlakeApi(req('/settings',{...settings,notifications_enabled:true}),env,admin)).status,409);
 assert.equal((await fishlakeApi(req('/settings',settings),env,admin)).status,200);
 assert.equal((await fishlakeApi(req('/settings',settings),env,admin)).status,409);
});
test('cloud read and OTA remain unavailable without live capability/loader evidence',async()=>{
 const{env,sqlite}=setup();assert.equal((await fishlakeApi(req('/read-now',{expected_revision:1}),env,admin)).status,409);
 sqlite.prepare('INSERT INTO fishlake_sentinel_health VALUES(?,?,?)').run(GW,new Date().toISOString(),JSON.stringify({auto_dm_state:{poll_protocol:2,node:1222051909}}));
 assert.equal((await fishlakeApi(req('/read-now',{expected_revision:1}),env,admin)).status,409);
 sqlite.prepare('UPDATE fishlake_sentinel_health SET body=?').run(JSON.stringify({auto_dm_state:{poll_protocol:3,node:NODE}}));
 assert.equal((await fishlakeApi(req('/read-now',{expected_revision:1}),env,admin)).status,200);
 assert.equal(sqlite.prepare('SELECT force_poll_revision FROM fishlake_operations').get().force_poll_revision,1);
 assert.equal(validRelease({version:'heltec-moab-v20',url:'https://github.com/foo',sha256:'a'.repeat(64)}),false);
 const good={version:'fishlake-sentinel-gateway-v1-r2',url:'https://raw.githubusercontent.com/canyoncountryadventure/firmware/'+'a'.repeat(40)+'/downloads/Fishlake-Sentinel-Gateway-v1/Fishlake-Sentinel-Gateway-v1.bin',sha256:'b'.repeat(64)};assert.equal(validRelease(good),true);assert.equal(validRelease({...good,url:good.url.replace('Fishlake-Sentinel-Gateway-v1.bin','CCA-Heltec-Remote-Loader.bin')}),false);
});
test('Fishlake page script parses and does not point controls at Moab endpoints',()=>{
 new Function(page.match(/<script>([\s\S]*)<\/script>/)[1]);assert.doesNotMatch(page,/\/api\/mesh|\/api\/firmware|heltec-moab/);assert.match(page,/Awaiting pump instrumentation/);
});
test('Seeed is the live station, retired RAK is rejected, and legacy gateways stop RAK polling',async()=>{
 const{env,sqlite}=setup();
 const receive=p=>receiver.fetch(new Request('https://receiver.test/v1/alarm',{method:'POST',headers:{'X-Ingest-Key':env.FISHLAKE_GATEWAY_KEY},body:JSON.stringify(p)}),env);
 const result=await receive(packet('ALARM'));assert.equal(result.status,200);assert.equal((await result.json()).stored,true);
 assert.equal((await receive({...packet(),node:1222051909})).status,422);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM fishlake_events').get().n,1);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM fishlake_alerts WHERE closed_at IS NULL').get().n,1);
 const view=await(await fishlakeApi(req(),env,{role:'client',clients:['fish']})).json();
 assert.equal(view.station.node,3257761772);assert.equal(view.current_auto.state,'ALARM');
 for(const legacy of [false,true]){
  const headers={'X-Ingest-Key':env.FISHLAKE_GATEWAY_KEY,'X-CCA-Gateway-Version':legacy?'fishlake-v1-dual':'fishlake-v1-seeed-station'};
  const c=await(await receiver.fetch(new Request('https://receiver.test/v10/config',{headers}),env)).json();
  assert.deepEqual(c.nodes.map(x=>x.id),legacy?[1222051909,NODE]:[NODE]);
  assert.equal(c.auto_dm.find(x=>x.id===NODE).enabled,true);
  if(legacy)assert.equal(c.auto_dm.find(x=>x.id===1222051909).enabled,false);
 }
});
test('station replacement preserves old assignment and packets as archives',()=>{
 const{sqlite}=setup();sqlite.prepare("INSERT INTO fishlake_sentinel_seeed_test_packets(node_num,packet_id,node_uptime_ms,seq,state,reason,raw,received_at,age_ms,rssi,snr,changes,node_lost,gateway_dropped) VALUES(3257761772,7,70000,7,'NORMAL','CHANGE',1,?,0,-40,5,2,0,0)").run(new Date().toISOString());sqlite.exec('PRAGMA ignore_check_constraints=ON;UPDATE fishlake_operations SET node_num=1222051909;PRAGMA ignore_check_constraints=OFF;');
 sqlite.exec(readFileSync(new URL('promote-seeed.sql',import.meta.url),'utf8'));
 assert.equal(sqlite.prepare('SELECT node_num FROM fishlake_operations').get().node_num,NODE);
 assert.equal(sqlite.prepare('SELECT node_num FROM fishlake_operations_rak_archive').get().node_num,1222051909);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM fishlake_events').get().n,1);
 const measured=sqlite.prepare('SELECT state,payload FROM fishlake_events').get();assert.equal(measured.state,'NORMAL');assert.equal(JSON.parse(measured.payload).commissioning_record,1);
});

test('the observed delayed UNKNOWN cannot replace newer NORMAL in status or alarm decisions',async()=>{
 const normal={id:2,seq:14,node_uptime_ms:1150530,state:'NORMAL',reason:'CHANGE',received_at:'2026-12-11T16:12:07.340Z'};
 const old={id:3,seq:13,node_uptime_ms:1147867,state:'UNKNOWN',reason:'CHANGE',received_at:'2026-12-11T16:12:10.309Z'};
 assert.equal(sourceSnapshots([old,normal]).current,normal);
 const boot={id:4,seq:1,node_uptime_ms:20,state:'UNKNOWN',reason:'BOOT',received_at:'2026-12-11T16:13:00Z'};
 const clear={id:5,seq:2,node_uptime_ms:5000,state:'NORMAL',reason:'CHANGE',received_at:'2026-12-11T16:13:05Z'};
 assert.equal(sourceSnapshots([clear,old,normal,boot]).current,clear);
 const{env,sqlite}=setup();
 await acceptAlarm(env,{...packet('ALARM',14),up_ms:1150530});
 await acceptAlarm(env,{...packet('NORMAL',13),up_ms:1147867});
 assert.equal(sqlite.prepare("SELECT count(*) n FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL").get().n,1);
 await acceptAlarm(env,{...packet('NORMAL',15),up_ms:1200000});
 assert.equal(sqlite.prepare("SELECT count(*) n FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL").get().n,0);
});
