import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {stablePacketId} from '../../lib/google-sheets-backup.js';
import {PRIVATE_STATION_IDS} from '../../lib/private-station-policy.js';
import {KNOWN_STATIONS,PAUSED_INGEST_NODES} from '../../lib/ingest-packet.js';
import {handleNative,normalizePackets,packetIdentity} from './native.js';
import {runNativeAcceptance} from './native-acceptance.js';

function database(){
 const sqlite=new DatabaseSync(':memory:');
 for(const file of ['schema.sql','native-schema.sql'])sqlite.exec(readFileSync(new URL(file,import.meta.url),'utf8'));
 const stats={queries:0};
 const db={prepare(sql){let values=[];return {bind(...v){values=v;return this;},async first(){stats.queries++;return sqlite.prepare(sql).get(...values)||null;},async all(){stats.queries++;return {results:sqlite.prepare(sql).all(...values)};},async run(){stats.queries++;return {meta:sqlite.prepare(sql).run(...values)};},exec(){stats.queries++;return {results:sqlite.prepare(sql).all(...values)};}};},async batch(statements){
  sqlite.exec('BEGIN IMMEDIATE');try{const results=statements.map(s=>s.exec());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}
 }};
 for(const [node,name] of KNOWN_STATIONS)sqlite.prepare('INSERT INTO creek_stations(node_num,station_name,waterbody) VALUES(?,?,?)').run(node,name,name);
 sqlite.exec('INSERT INTO cc01_gateway_control(id) VALUES(1)');
 return {sqlite,db,stats,env:{DB:db,INGEST_KEY:'test-key',NATIVE_STAGING_ONLY:'true'}};
}
const packet=(id=99)=>({type:'device',from:1949224949,packet_id:id,payload:{battery_percent:0,voltage:0}});
const request=(body,headers={'x-ingest-key':'test-key'})=>new Request('https://native.test/api/ingest',{method:'POST',headers,body:JSON.stringify(body)});

test('native acceptance suite exercises transactional SQLite with no outbound requests',async()=>{
 const {sqlite,env,stats}=database();
 const original=globalThis.fetch;globalThis.fetch=()=>{throw new Error('Native ingest must not contact Vercel, Neon or email services');};
 try{const result=await runNativeAcceptance(env,handleNative);assert.equal(result.ok,true);assert.ok(result.checks>=16);assert.ok(stats.queries<=50,'Acceptance must fit the free-plan query limit: '+stats.queries);assert.equal(sqlite.prepare('SELECT ok FROM native_acceptance_runs').get().ok,1);}
 finally{globalThis.fetch=original;}
});
test('packet identities match existing production hashing and order normalization',async()=>{
 for(const body of [packet(),{type:'device',sender:'!742ed775',payload:{voltage:3.7,battery_percent:10}},{payload:{battery_percent:10,voltage:3.7},sender:'!742ed775',type:'device'},{...packet(),packet_id:undefined,packetId:23},{...packet(),packet_id:0}])assert.equal(await packetIdentity(body),stablePacketId(body));
 assert.equal(await packetIdentity({...packet(),type:'mx2501'}),'mx2501:1949224949:99');
});
test('all supported packet types, historical timestamps, routing and private nodes survive normalization',async()=>{
 for(const [type,payload] of [['telemetry',{temperature_c:0}],['device',{battery_percent:0}],['mx2001',{water_level_ft:0,temperature_c:0}],['rock_test',{temperature:0}],['water_distance',{distance_mm:15,stage_calibrated:false}]]){
  const {rows}=await normalizePackets({...packet(),type,timestamp:11,payload,radio:{snr:0,hops_used:0,channel:0}});
  assert.equal(rows[0].observed_at,'1970-01-01T00:00:11.000Z');assert.deepEqual(JSON.parse(rows[0].metrics),payload);assert.equal(JSON.parse(rows[0].radio).hops_away,0);
 }
 const {rows}=await normalizePackets({...packet(),type:'soil',from:3044869407,payload:{soil_moisture_percent:0}});assert.equal(rows[0].node_num,3044869407);
 for(const node of PRIVATE_STATION_IDS){
  if([1222051909,4294967400].includes(node))continue; // Retired relay ID now aliases Mill Creek; dedicated regression below.
  const input={...packet(),from:node};
  if(PAUSED_INGEST_NODES.has(node)){const result=await normalizePackets(input);assert.deepEqual(result.paused,[{node_num:node}]);assert.equal(result.rows.length,0);}
  else if(!KNOWN_STATIONS.has(node))await assert.rejects(()=>normalizePackets(input),/not an approved telemetry station/);
  else {const result=await normalizePackets(input);assert.equal(result.rows[0].node_num,node);}
 }
});
test('Mill Creek replacement keeps history and packet provenance for both loggers',async()=>{
 const physical=1222051909,logical=1252758033;
 const base={from:physical,timestamp:1797366754};
 const mx2001={...base,type:'mx2001',packet_id:101,payload:{water_level_ft:1.43,temperature_c:2.161}};
 const mx2501={...base,type:'mx2501',packet_id:102,payload:{protocol:1,logger_model:'MX2501',logger_mac:'F4:5E:4C:E3:AF:48',ph:8.86,temperature_c:2.1,electrode_mv:-93,sequence:1}};
 const {rows,paused}=await normalizePackets([mx2001,mx2501,{...mx2001,from:logical}]);
 assert.equal(rows.length,2);assert.deepEqual(paused,[{node_num:logical}]);
 for(const row of rows){assert.equal(row.node_num,logical);assert.equal(row.station_name,'Mill Creek');assert.equal(JSON.parse(row.raw).from,physical);}
 assert.equal(rows[1].packet_id,'mx2501:'+physical+':102');
 await assert.rejects(()=>normalizePackets({...mx2501,payload:{...mx2501.payload,logger_mac:'D6:72:72:0F:FD:05'}}),/Invalid MX2501/);
});
test('SPRK is private and accepts passive device telemetry only without mixing Mill Creek history',async()=>{
 const radio=1252758033,logical=4294967400;
 const {rows,paused}=await normalizePackets([{...packet(201),from:radio,payload:{battery_level:88,voltage:4.03,temperature_c:99}},{...packet(202),from:radio,type:'mx2001',payload:{water_level_ft:3,temperature_c:10}}]);
 assert.equal(rows.length,1);assert.equal(rows[0].node_num,logical);assert.equal(rows[0].station_name,'SPRK');assert.equal(rows[0].temperature_c,null);assert.deepEqual(JSON.parse(rows[0].metrics),{battery_level:88,voltage:4.03});assert.equal(JSON.parse(rows[0].raw).from,radio);assert.deepEqual(paused,[{node_num:radio}]);assert(PRIVATE_STATION_IDS.includes(logical));
});
test('malformed and invalid requests do not write observations',async()=>{
 const {sqlite,env}=database();
 for(const body of [null,[],{...packet(),type:'unknown'},{...packet(),from:123},{...packet(),type:'telemetry',payload:{}},{...packet(),type:'soil',payload:{soil_moisture_percent:20}},{...packet(),type:'mx2501',payload:{ph:7}}])assert.equal((await handleNative(request(body),env)).status,400);
 assert.equal((await handleNative(new Request('https://native.test/api/ingest',{method:'POST',headers:{'x-ingest-key':'test-key'},body:'{bad'}),env)).status,400);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM creek_observations').get().n,0);
});
test('staging gate, authentication, method and streaming limits fail closed',async()=>{
 const {sqlite,env}=database();
 assert.equal((await handleNative(request(packet()),{...env,NATIVE_STAGING_ONLY:undefined})).status,503);
 for(const headers of [{},{'x-ingest-key':'wrong'},{authorization:'Basic test-key'},{'x-ingest-key':'wrong',authorization:'Bearer test-key'}])assert.equal((await handleNative(request(packet(),headers),env)).status,401);
 assert.equal((await handleNative(request(packet(),{authorization:'Bearer test-key'}),env)).status,201);
 assert.equal((await handleNative(new Request('https://native.test/api/ingest'),env)).status,405);
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(1048577));c.close();}});
 assert.equal((await handleNative(new Request('https://native.test/api/ingest',{method:'POST',headers:{'x-ingest-key':'test-key'},body:stream,duplex:'half'}),env)).status,413);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM creek_observations').get().n,1);
});
test('native IDs begin above imported source IDs and do not reuse deleted IDs',async()=>{
 const {sqlite,env}=database();
 sqlite.exec("INSERT INTO creek_observations(source_id,node_num,observed_at,received_at,telemetry_type,packet_id) VALUES(1000000030000,1949224949,'1970-01-01T00:00:11Z','2026-12-01T00:00:00Z','device','legacy:1')");
 const first=await (await handleNative(request(packet(101)),env)).json();assert.equal(first.reading.id,1000000030001);
 sqlite.prepare('DELETE FROM creek_observations WHERE source_id=?').run(first.reading.id);
 const next=await (await handleNative(request(packet(102)),env)).json();assert.equal(next.reading.id,1000000030002);
});
test('D1 outage never acknowledges telemetry or exposes secret values',async()=>{
 const {env}=database();const key='never-expose-this-key';const broken={prepare(){throw new Error('Database failed '+key);},batch(){throw new Error(key);}};
 const response=await handleNative(request(packet(),{'x-ingest-key':key}),{...env,DB:broken,INGEST_KEY:key});
 assert.equal(response.status,503);assert.doesNotMatch(await response.text(),new RegExp(key));
});
test('duplicate entries in the same batch commit once and return one reading',async()=>{
 const {sqlite,env}=database();const response=await handleNative(request({batch:[packet(),packet(),JSON.stringify(packet())]}),env);
 assert.equal(response.status,201);assert.equal((await response.json()).stored,1);assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM native_ingest_alert_queue').get().n,1);
});
