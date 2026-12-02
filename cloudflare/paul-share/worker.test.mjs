import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sanitize} from './worker.js';

const curves=['Pack Creek','Mill Creek','South Cottonwood Creek'].map(station=>({station,version:station==='Pack Creek'?7:2,coefficient_a:2,exponent_b:2,stage_offset_ft:0,valid_stage_min_ft:1,valid_stage_max_ft:3}));
const observation=(overrides={})=>({source_id:2000000000001,node_num:1949224949,observed_at:'2026-12-02T22:00:00Z',received_at:'2026-12-02T22:01:00Z',telemetry_type:'mx2001',temperature_c:0,metrics:JSON.stringify({water_level_ft:2,temperature_c:0}),...overrides});

test('sharing rejects unrelated stations, unapproved instruments and imported historical IDs',()=>{
 for(const changes of [{node_num:2740603892},{node_num:1577197109},{telemetry_type:'device'},{telemetry_type:'mx2501'},{telemetry_type:'water_distance'},{source_id:1999999999999},{source_id:2000000000000.5},{received_at:'invalid'},{observed_at:'invalid'},{node_num:2004386937,telemetry_type:'soil'}])assert.throws(()=>sanitize(observation(changes),curves));
});

test('Mill Creek observation-time exclusion includes both boundaries and delayed uploads',()=>{
 for(const at of ['2026-12-02T08:00:00Z','2026-12-02T15:00:00Z','2026-12-02T21:00:00Z'])assert.throws(()=>sanitize(observation({node_num:1683604927,observed_at:at,received_at:'2026-12-03T12:00:00Z'}),curves));
 for(const at of ['2026-12-02T07:59:59.999Z','2026-12-02T21:00:00.001Z'])assert.equal(sanitize(observation({node_num:1683604927,observed_at:at}),curves).station,'Mill Creek');
});

test('stream export preserves zero temperature and ties discharge to MX2001 stage without private metrics',()=>{
 const row=sanitize(observation({metrics:JSON.stringify({water_level_ft:2,temperature_c:0,battery_percent:99,voltage:4,ph:7,rssi:-90,soil_moisture_percent:12}),raw:{private:'packet'},radio:{relay_node:123}}),curves);
 assert.equal(row.temperature_c,0);assert.equal(row.temperature_f,32);assert.equal(row.stage_ft,2);assert.equal(row.discharge_cfs,8);assert.equal(row.rating_curve_version,7);assert.equal(row.rating_extrapolated,false);
 assert.deepEqual(Object.keys(row).sort(),['source_id','station','observed_at','received_at','instrument','temperature_c','temperature_f','stage_ft','rating_curve_version','rating_extrapolated','discharge_cfs'].sort());
});

test('Matheson shares scientific groundwater fields and excludes battery, mesh and soil data',()=>{
 const row=sanitize(observation({node_num:2004386937,metrics:{water_level_ft:13.2,temperature_c:0,absolute_pressure_psi:12.8,logger_model:'MX2001',battery_percent:80,rssi:-90,soil_moisture_percent:10,relay_node:4}}),curves);
 assert.equal(row.groundwater_level_ft,13.2);assert.equal(row.temperature_c,0);assert.deepEqual(row.scientific_measurements,{absolute_pressure_psi:12.8,logger_model:'MX2001'});
 assert.equal('discharge_cfs' in row,false);assert.equal('stage_ft' in row,false);
});

test('South Cottonwood quality flags prevent discharge from invalid or uncalibrated ultrasonic stage',()=>{
 const base=observation({node_num:1695962694,telemetry_type:'water_distance',metrics:{water_level_ft:0,distance_mm:100,distance_valid:true,stage_calibrated:true}});
 assert.equal(sanitize(base,curves).discharge_cfs,0);
 for(const flags of [{distance_valid:false,stage_calibrated:true},{distance_valid:true,stage_calibrated:false}]){
  const row=sanitize({...base,metrics:{...base.metrics,...flags}},curves);assert.equal(row.stage_ft,null);assert.equal('discharge_cfs' in row,false);
 }
});
