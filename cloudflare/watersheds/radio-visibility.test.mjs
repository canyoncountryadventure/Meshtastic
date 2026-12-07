import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {appFetch} from './app.js';
import {ownerCookie} from './app-auth.js';
import {database} from './test-db.mjs';
const MOM=4241345683, OLD=1683604927, MILL=1252758033, DYP1=1439303287, DYP2=1668198402;
const rpath='/api/watershed-readings';
test('public and authenticated private inventories and readings are isolated',async()=>{
 const {env,sqlite}=database();
 const now=new Date().toISOString();
 const insert=sqlite.prepare("INSERT INTO creek_observations(source_id,node_num,station_name,observed_at,received_at,telemetry_type,metrics) VALUES(?,?,?,?,?,'device','{\"voltage\":3.9}')");
 insert.run(1,MOM,'legacy mom',now,now);insert.run(2,OLD,'legacy mill',now,now);insert.run(3,MILL,'legacy spare',now,now);
 insert.run(4,OLD,'Power Dam archive','2026-11-30T00:00:00Z','2026-11-30T00:00:00Z');
 const dyp=new DatabaseSync(':memory:');
 dyp.exec("CREATE TABLE mesh_observations(id,node_num,received_at,distance_mm,distance_valid,raw_payload);CREATE TABLE mesh_device_telemetry(id,node_num,received_at,battery_percent,battery_voltage,raw_payload);");
 const t=now.slice(0,19).replace('T',' ');
 for(const id of [DYP1,DYP2,MOM]) {
  dyp.prepare("INSERT INTO mesh_observations VALUES(?,?,?,250,1,'private raw bytes')").run(id,id,t);
  dyp.prepare("INSERT INTO mesh_device_telemetry VALUES(?,?,?,NULL,3.9,'private raw bytes')").run(id,id,t);
 }
 env.DYP_TELEMETRY={prepare(sql){return {bind(...args){return {async all(){return {results:dyp.prepare(sql).all(...args)}},async first(){return dyp.prepare(sql).get(...args)||null}}}}}};
 const cookie=(await ownerCookie(env)).split(';')[0],req=(path,privateView=false)=>appFetch(new Request(env.APP_ORIGIN+path,{headers:privateView?{Cookie:cookie}:{}}),env);
 for(const id of [MOM]) assert.equal((await req(rpath+'?node='+id)).status,403);
 const pub=await (await req(rpath)).json();
 for(const id of [MILL,OLD,DYP1,DYP2])assert(pub.stations.some(s=>s.node_num===id));
 for(const id of [MOM])for(const key of ['stations','readings','latest','recent'])assert(!pub[key].some(s=>s.node_num===id));
 assert.equal(pub.stations.find(s=>s.node_num===MILL).station_name,'Mill Creek');
 assert.equal(pub.stations.find(s=>s.node_num===DYP1).station_name,'Castle Valley 2');
 assert.equal(pub.stations.find(s=>s.node_num===DYP2).station_name,'DYP 2');
 for(const id of [DYP1,DYP2]){
  const data=await (await req(rpath+'?node='+id+'&hours=8760')).json();
  assert.equal(data.readings.length,2);
  assert.equal(data.readings.find(r=>r.telemetry_type==='water_distance').metrics.distance_mm,250);
  assert.equal(data.readings.find(r=>r.telemetry_type==='device').metrics.battery_level,null);
  assert(!JSON.stringify(data).includes('private raw bytes'));
 }
 assert.deepEqual(await (await req('/api/private-stations')).json(),{ok:true,authenticated:false});
 const own=await (await req('/api/private-stations',true)).json();
 assert(own.stations.some(s=>s.node_num===MOM&&s.station_name==="Mom's Radio"));
 assert(!own.stations.some(s=>s.node_num===OLD));
 assert.equal(pub.stations.find(s=>s.node_num===OLD).station_name,'Castle Valley 1');
 assert(!pub.readings.some(s=>s.id===4));
 for(const id of [MOM,OLD]){
  const res=await req(rpath+'?node='+id,true);assert.equal(res.status,200);
  const data=await res.json();assert(data.readings.some(r=>r.node_num===id));
 }
 const html=readFileSync(new URL('../../watersheds/index.html',import.meta.url),'utf8');
 for(const id of [MILL,OLD,DYP1,DYP2])assert(html.includes('<option value="'+id+'">'));
 for(const id of [MOM])assert(!html.includes('<option value="'+id+'">'));
});
test('Castle Valley 3 appears publicly without exposing pre-move Seed Relay 1 readings',async()=>{
 const {env,sqlite}=database();
 const id=647393146;
 sqlite.prepare("INSERT OR IGNORE INTO creek_stations(node_num,station_name,station_type,enabled) VALUES(?,'Seed Relay 1','relay',1)").run(id);
 const insert=sqlite.prepare("INSERT INTO creek_observations(source_id,node_num,station_name,observed_at,received_at,telemetry_type,metrics) VALUES(?,?,'Seed Relay 1',?,?,'device','{}')");
 insert.run(991,id,'2026-12-07T16:12:59Z','2026-12-07T16:12:59Z');
 insert.run(992,id,'2026-12-07T16:14:00Z','2026-12-07T16:14:00Z');
 const cookie=(await ownerCookie(env)).split(';')[0];
 for(const headers of [{},{Cookie:cookie}]){
  const reply=await appFetch(new Request(env.APP_ORIGIN+rpath+'?node='+id+'&hours=8760',{headers}),env);
  assert.equal(reply.status,200);
  const data=await reply.json();
  assert.equal(data.stations.find(s=>s.node_num===id).station_name,'Castle Valley 3');
  assert.equal(data.latest.find(s=>s.node_num===id).station_name,'Castle Valley 3');
  for(const key of ['readings','latest','recent'])assert(!data[key].some(s=>s.id===991));
 }
 const html=readFileSync(new URL('../../watersheds/index.html',import.meta.url),'utf8');
 assert(html.includes('<option value="647393146">Castle Valley 3</option>'));
});
