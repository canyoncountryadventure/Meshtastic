import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {database} from './test-db.mjs';
import {appFetch} from './app.js';
import {PRIVATE_STATION_IDS,filterPrivateTelemetry,MILL_CREEK_CUTOVER_AT} from '../../lib/private-station-policy.js';
import {normalizePackets,storeNativePackets} from './native.js';
import {v14ValidSlots} from './mesh-remote.js';
const node=1252758033,physical=1222051909,old=1683604927;
const migration=readFileSync(new URL('./mill-creek-replacement.sql',import.meta.url),'utf8');
test('gateway schedule accepts each radio and sensor independently',()=>{
 const off=()=>({node:0,interval_minutes:0,mode:0});
 const slots=[{node:physical,interval_minutes:60,mode:4},{node:old,interval_minutes:60,mode:3},{node:1439303287,interval_minutes:60,mode:1},off()];
 assert(v14ValidSlots(slots));
 slots[1].mode=5;assert(v14ValidSlots(slots));
 slots[3]={node:old,interval_minutes:60,mode:4};assert(!v14ValidSlots(slots));
 slots[1]=off();slots[3]=off();slots[2].mode=4;assert(!v14ValidSlots(slots));
 slots[2]=off();
 for(const mode of [0,3,4,5]){slots[3]={node:647393146,interval_minutes:60,mode};assert(v14ValidSlots(slots));}
 for(const mode of [1,2,6]){slots[3]={node:647393146,interval_minutes:60,mode};assert(!v14ValidSlots(slots));}
});
test('radio replacement preserves historical rows, rating and calibration points and is repeatable',()=>{
 const {sqlite}=database();
 const curve=JSON.stringify({active:true,coefficient_a:2,exponent_b:2,stage_offset_ft:0,curve_version:2});
 sqlite.prepare('UPDATE creek_stations SET rating_curve=? WHERE node_num=?').run(curve,old);
 sqlite.exec(`INSERT INTO archived_rating_points(node_num,curve_version,stage_ft,final_discharge_cfs,point_type,included) VALUES(${old},2,1.62,7.5,'observed_confirmed',1);INSERT INTO creek_observations(source_id,node_num,station_name,observed_at,received_at,telemetry_type) VALUES(1,${old},'Mill Creek','2026-11-30T00:00:00Z','2026-11-30T00:00:00Z','mx2001')`);
 sqlite.exec(migration);sqlite.exec(migration);
 assert.equal(sqlite.prepare('SELECT rating_curve FROM creek_stations WHERE node_num=?').get(node).rating_curve,curve);
 assert.equal(sqlite.prepare('SELECT enabled FROM creek_stations WHERE node_num=?').get(old).enabled,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM creek_observations WHERE node_num=?').get(old).n,1);
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM archived_rating_points WHERE node_num=?').get(node).n,1);
});
test('replacement accepts both HOBO types and exposes only post-deployment readings and pH',async()=>{
 const {env,sqlite}=database();
 sqlite.prepare('UPDATE creek_stations SET rating_curve=? WHERE node_num=?').run(JSON.stringify({active:true,coefficient_a:2,exponent_b:2,stage_offset_ft:0,curve_version:2}),old);
 sqlite.exec(migration);
 const before=new Date(Date.parse(MILL_CREEK_CUTOVER_AT)-1000).toISOString(),after=new Date(Date.parse(MILL_CREEK_CUTOVER_AT)+1000).toISOString();
 const rows=[];
 for(const [id,type,at,payload]of [[1,'mx2001',before,{water_level_ft:99,temperature_c:30}],[2,'mx2501',before,{ph:9}],[3,'mx2001',after,{water_level_ft:2,temperature_c:5}],[4,'mx2501',after,{ph:7.4}]]){
  const body={from:physical,type,packet_id:id,observed_at:at,payload:type==='mx2501'?{protocol:1,logger_model:'MX2501',logger_mac:'F4:5E:4C:E3:AF:48',sequence:id,temperature_c:5,electrode_mv:-10,...payload}:payload};
  rows.push(...(await normalizePackets(body)).rows);
 }
 await storeNativePackets(env.DB,rows);
 const response=await appFetch(new Request(env.APP_ORIGIN+'/api/watershed-readings?node='+node+'&hours=8760'),env,{});
 assert.equal(response.status,200);const data=await response.json();
 assert.equal(data.stations.find(s=>s.node_num===node).station_name,'Mill Creek');
 assert.equal(data.stations.some(s=>s.node_num===old),false);
 assert.equal(data.readings.length,2);assert(data.readings.every(r=>r.observed_at>=MILL_CREEK_CUTOVER_AT));
 assert.equal(data.readings.find(r=>r.telemetry_type==='mx2001').discharge_cfs,8);
 const ph=await (await appFetch(new Request(env.APP_ORIGIN+'/api/pack-creek-ph?node='+node+'&hours=8760'),env,{})).json();
 assert.equal(ph.latest.ph,7.4);assert.equal(ph.readings.length,1);
 const cv3=647393146;
 const cv3Packet={from:cv3,type:'mx2501',packet_id:9007,observed_at:after,payload:{protocol:1,logger_model:'MX2501',logger_mac:'E4:62:55:EF:45:37',sequence:17,ph:8.39,temperature_c:4.64,electrode_mv:-90.44}};
 await storeNativePackets(env.DB,(await normalizePackets(cv3Packet)).rows);
 await assert.rejects(normalizePackets({...cv3Packet,packet_id:9008,payload:{...cv3Packet.payload,logger_mac:'AA:BB:CC:DD:EE:FF'}}),/Invalid MX2501/);
 const cv3Ph=await (await appFetch(new Request(env.APP_ORIGIN+'/api/pack-creek-ph?node='+cv3+'&hours=8760'),env,{})).json();
 assert.equal(cv3Ph.latest.ph,8.39);
 assert(!PRIVATE_STATION_IDS.includes(node));assert(PRIVATE_STATION_IDS.includes(647393146));
 const publicData=filterPrivateTelemetry({stations:[{node_num:node}],readings:[{node_num:node,observed_at:before},{node_num:node,observed_at:after},{node_num:647393146,observed_at:after}]});
 assert.equal(publicData.stations.length,1);assert.equal(publicData.readings.length,1);
});
test('frontend maps replacement to MX2001/pH water station rather than spare relay',()=>{
 const source=readFileSync(new URL('../../watersheds/watershed-sensors-20261130-mx2001-flow-v6.js',import.meta.url),'utf8');
 const sites=vm.runInNewContext('('+source.match(/const SITES=(\{.*\});/)[1]+')');
 assert.equal(sites[node].name,'Mill Creek');assert.equal(sites[node].mxOnly,true);assert.equal(sites[node].flow,true);assert.equal(sites[node].radioOnly,undefined);assert.equal(sites[old].name,'Castle Valley 1');assert(PRIVATE_STATION_IDS.includes(old));
 assert.equal(sites[647393146].hardware,'Seeed XIAO nRF52840');assert.equal(sites[647393146].firmwareTarget,'Seeed HOBO Safe V9');assert.equal(sites[647393146].mxOnly,true);
 assert.match(source,/phStation=node=>\[1949224949,1252758033,1683604927,647393146\]/);
});
