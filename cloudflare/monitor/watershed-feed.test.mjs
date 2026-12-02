import {test} from 'node:test';
import assert from 'node:assert/strict';
import {database} from '../watersheds/test-db.mjs';
import {watershedSummary,watershedPh} from './watershed-feed.js';

test('the overview fails closed for public and client identities without querying private data',async()=>{
 const env={WATERSHED_DB:{prepare(){throw Error('Private database was accessed');}}};
 for(const actor of [null,{role:'client'},{role:'viewer'}]){
  assert.equal((await watershedSummary(env,actor)).status,403);
  assert.equal((await watershedPh(env,actor,24)).status,403);
 }
});
test('the owner summary reads native D1, including private stations, zero values and latest independent instruments',async()=>{
 const {env,sqlite}=database();
 const add=sqlite.prepare('INSERT INTO creek_observations(source_id,node_num,observed_at,received_at,telemetry_type,temperature_c,metrics) VALUES(?,?,?,?,?,?,?)');
 const at=new Date().toISOString();
 add.run(1,2740603892,at,at,'device',null,'{"battery_percent":0}');
 add.run(2,1949224949,'2026-01-01T00:00:00Z',at,'mx2001',5,'{"water_level_ft":9}');
 add.run(3,1949224949,at,at,'mx2001',0,'{"water_level_ft":0}');
 add.run(4,1949224949,at,at,'mx2501',10,'{"ph":8.3,"temperature_c":10}');
 const result=await watershedSummary({WATERSHED_DB:env.DB},{role:'admin'});
 assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'no-store');
 const data=await result.json();assert.equal(data.storage,'cloudflare_d1');assert.equal(data.public_only,false);
 assert.equal(data.stations.find(s=>s.node_num===2740603892).latest[0].metrics.battery_percent,0);
 const pack=data.stations.find(s=>s.node_num===1949224949);
 assert.equal(pack.latest.filter(r=>r.telemetry_type==='mx2001').length,1);
 assert.equal(pack.latest.find(r=>r.telemetry_type==='mx2001').temperature_c,0);
 assert.equal(pack.latest.find(r=>r.telemetry_type==='mx2001').metrics.water_level_ft,0);
 assert.equal(pack.latest.find(r=>r.telemetry_type==='mx2501').metrics.ph,8.3);
 const ph=await (await watershedPh({WATERSHED_DB:env.DB},{role:'admin'},24)).json();
 assert.equal(ph.latest.ph,8.3);assert.equal(ph.readings.length,1);
});
test('native feed outages and unsupported pH ranges never fall back to a retired service',async()=>{
 const original=globalThis.fetch;globalThis.fetch=()=>{throw Error('Unexpected network fallback');};
 try{
  assert.equal((await watershedSummary({},{role:'admin'})).status,503);
  assert.equal((await watershedPh({},{role:'admin'},24)).status,503);
  assert.equal((await watershedPh({},{role:'admin'},13)).status,400);
  assert.equal((await watershedSummary({WATERSHED_DB:{prepare(){throw Error('Disconnected');}}},{role:'admin'})).status,503);
 }finally{globalThis.fetch=original;}
});
