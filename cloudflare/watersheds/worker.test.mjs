import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{authorized,importStatement,normalizeValue,boundedJson,synchronize} from './worker.js';

function database(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 const db={prepare(sql){let values=[];return {bind(...v){values=v;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;},async all(){return {results:sqlite.prepare(sql).all(...values)};},async run(){return sqlite.prepare(sql).run(...values);}};},async batch(stmts){return Promise.all(stmts.map(s=>s.all()));}};
 return {sqlite,db};
}
test('import preserves identities, JSON, zero values, booleans and historical dates on replay',()=>{
 const {sqlite}=database();
 const station=importStatement('creek_stations',{node_num:'1949224949',station_name:'Pack Creek',waterbody:'Pack Creek',station_type:'creek',enabled:true,rating_curve:{active:true,coefficient_a:1,stage_offset_ft:0,exponent_b:2,curve_version:1}});
 sqlite.prepare(station.sql).run(...station.values);
 const row={source_id:'5',node_num:'1949224949',station_name:'Pack Creek',observed_at:'1970-01-01 00:00:11+00',received_at:'2026-12-01 01:00:00+00',telemetry_type:'mx2001',temperature_c:0,metrics:{water_level_ft:0},radio:{rssi:0},raw:{type:'mx2001'},packet_id:'mesh:1949224949:99'};
 const stmt=importStatement('creek_observations',row);sqlite.prepare(stmt.sql).run(...stmt.values);sqlite.prepare(stmt.sql).run(...stmt.values);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM creek_observations').get().n,1);
 const saved=sqlite.prepare('SELECT * FROM creek_observations').get();assert.equal(saved.temperature_c,0);assert.equal(saved.source_id,5);assert.equal(saved.observed_at,'1970-01-01T00:00:11.000000Z');assert.deepEqual(JSON.parse(saved.raw),row.raw);
 assert.equal(sqlite.prepare('SELECT id FROM telemetry_readings').get().id,5);
});
test('invalid migration tables, columns, oversized integers and JSON are rejected',()=>{
 assert.throws(()=>importStatement('sqlite_master',{}),/Unsupported/);
 assert.throws(()=>importStatement('creek_stations',{untrusted_sql:'DROP TABLE'}),/Unknown column/);
 assert.throws(()=>normalizeValue('9007199254740993',{data_type:'bigint'}),/safe range/);
 assert.throws(()=>normalizeValue('{bad',{data_type:'jsonb'}));
});
test('replaying unchanged rows consumes no row updates while real corrections still apply',()=>{
 const {sqlite}=database();
 const row={node_num:1949224949,station_name:'Pack Creek',waterbody:'Pack Creek',station_type:'creek',enabled:true,rating_curve:null};
 const stmt=importStatement('creek_stations',row);
 assert.equal(sqlite.prepare(stmt.sql).run(...stmt.values).changes,1);
 assert.equal(sqlite.prepare(stmt.sql).run(...stmt.values).changes,0);
 const changed=importStatement('creek_stations',{...row,rating_curve:{active:true,curve_version:7}});
 assert.equal(sqlite.prepare(changed.sql).run(...changed.values).changes,1);
 assert.equal(JSON.parse(sqlite.prepare('SELECT rating_curve FROM creek_stations').get().rating_curve).curve_version,7);
 assert.equal(sqlite.prepare(changed.sql).run(...changed.values).changes,0);
});
test('paused synchronization does not touch D1 or the source connection',async()=>{
 assert.deepEqual(await synchronize({SYNC_PAUSED:'true'}),{ok:true,status:'paused'});
});
test('authentication rejects missing and incorrect keys and accepts the configured key',async()=>{
 assert.equal(await authorized(new Request('https://example.test'),undefined),false);
 assert.equal(await authorized(new Request('https://example.test',{headers:{'x-migration-key':'bad'}}),'secret'),false);
 assert.equal(await authorized(new Request('https://example.test',{headers:{'x-migration-key':'secret'}}),'secret'),true);
});
test('public readings omit every private station, retain pH and rate only calibrated stage',async()=>{
 const {sqlite,db}=database();
 sqlite.exec("INSERT INTO migration_health VALUES('baseline_verified','true','2026-12-01T00:00:00Z')");
 for(const [id,name] of [[1949224949,'Pack Creek'],[2740603892,'Moab'],[4241345683,'Mini Me']]){const s=importStatement('creek_stations',{node_num:id,station_name:name,waterbody:name,station_type:'creek',enabled:true,rating_curve:{active:true,coefficient_a:2,exponent_b:2,stage_offset_ft:0,curve_version:7,valid_stage_min_ft:0.5,valid_stage_max_ft:4}});sqlite.prepare(s.sql).run(...s.values);}
 let id=1;
 for(const [node,type,metrics] of [[1949224949,'water_distance',{water_level_ft:2,stage_calibrated:true}],[1949224949,'mx2001',{water_level_ft:2,stage_calibrated:false}],[1949224949,'mx2501',{ph:7.5}],[2740603892,'environment',{temperature_c:1}],[4241345683,'device',{battery_percent:99}]]){const now=new Date().toISOString();const s=importStatement('creek_observations',{source_id:id++,node_num:node,station_name:'test',observed_at:now,received_at:now,telemetry_type:type,temperature_c:0,metrics,radio:{hops_away:2},raw:{},packet_id:'p'+id});sqlite.prepare(s.sql).run(...s.values);}
 const response=await worker.fetch(new Request('https://example.test/api/watershed-readings?hours=6'),{DB:db},{});assert.equal(response.status,200);const body=await response.json();assert.equal(body.stations.length,1);assert.equal(body.readings.length,3);assert.equal(body.readings.find(r=>r.telemetry_type==='water_distance').discharge_cfs,8);assert.equal(body.readings.find(r=>r.telemetry_type==='mx2001').discharge_cfs,undefined);assert.equal(body.readings.find(r=>r.telemetry_type==='mx2501').metrics.ph,7.5);
 const denied=await worker.fetch(new Request('https://example.test/api/watershed-readings?node=2740603892'),{DB:db},{});assert.equal(denied.status,403);
});
test('untrusted requests cannot access import or export operations',async()=>{
 for(const path of ['/internal/import','/internal/export?table=alert_rules','/internal/verified']){const res=await worker.fetch(new Request('https://example.test'+path),{MIGRATION_KEY:'secret'},{});assert.equal(res.status,401);}
});
test('authenticated batched import upserts the same source identities atomically',async()=>{
 const {sqlite,db}=database();
 const rows=Array.from({length:100},(_,i)=>({node_num:i+1,station_name:'Station '+i,waterbody:'Test',station_type:'creek',enabled:true,rating_curve:null}));
 for(let repeat=0;repeat<2;repeat++){
  const req=new Request('https://example.test/internal/import',{method:'POST',headers:{'x-migration-key':'secret','Content-Type':'application/json'},body:JSON.stringify({table:'creek_stations',rows})});
  const result=await worker.fetch(req,{DB:db,MIGRATION_KEY:'secret'},{});
  assert.equal(result.status,200);assert.equal((await result.json()).imported,100);
 }
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM creek_stations').get().n,100);
});
test('body limit is enforced without trusting content-length',async()=>{
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(1048577));c.close();}});
 await assert.rejects(boundedJson(new Request('https://example.test',{method:'POST',body,duplex:'half'})),RangeError);
});
test('live synchronization preserves new source identities, rejects redirects and is idempotent',async()=>{
 const {sqlite,db}=database();sqlite.exec("INSERT INTO migration_health VALUES('baseline_verified','true','2026-12-01T00:00:00Z')");
 const station={node_num:'1949224949',station_name:'Pack Creek',waterbody:'Pack Creek',station_type:'creek',rating_curve:null,enabled:true};
 const row={source_id:'1000000000001',node_num:'1949224949',station_name:'Pack Creek',observed_at:'2026-12-01 13:14:15.123456+00',received_at:'2026-12-01 13:14:16.234567+00',telemetry_type:'device',temperature_c:null,metrics:{battery_percent:99},radio:{hops_away:2},raw:{type:'device'},packet_id:'mesh:1949224949:99'};
 const originalFetch=globalThis.fetch;
 try{
  globalThis.fetch=async (_url,init)=>{assert.equal(init.redirect,'manual');const {query,params}=JSON.parse(init.body);const rows=query.includes('WHERE source_id>$1')?(Number(params[0])<Number(row.source_id)?[row]:[]):query.includes('FROM "creek_stations"')?[station]:query.includes('FROM creek_observations WHERE received_at')?[row]:[];return Response.json({rows});};
  const env={DB:db,NEON_SOURCE_DSN:'postgresql://user:password@source.neon.tech/moab_watersheds'};
  assert.equal((await synchronize(env)).copied,1);assert.equal((await synchronize(env)).copied,0);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM creek_observations').get().n,1);
  assert.equal(sqlite.prepare('SELECT received_at FROM creek_observations').get().received_at,'2026-12-01T13:14:16.234567Z');
  globalThis.fetch=async()=>new Response('',{status:302,headers:{Location:'https://untrusted.example'}});
  await assert.rejects(synchronize(env),/Source database unavailable/);
 }finally{globalThis.fetch=originalFetch;}
});
