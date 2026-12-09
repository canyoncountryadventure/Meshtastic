import {rateReadings} from '../../lib/watershed-rating.js';
import {PRIVATE_STATION_IDS,currentStationReading,MILL_CREEK_CUTOVER_AT,CASTLE_VALLEY_REPURPOSE_AT} from '../../lib/private-station-policy.js';
import {ApiError,all,first,parse,decodeReading,placeholders,number} from './app-common.js';
const CASTLE_VALLEY_3=647393146, CASTLE_VALLEY_3_PUBLIC_AT='2026-12-07T16:13:14Z';
export const privateStation=id=>Number(id)!==CASTLE_VALLEY_3&&PRIVATE_STATION_IDS.includes(Number(id));
export const publicAirStation=id=>Number(id)===2740603892;
const publicAirPredicate="(o.node_num<>2740603892 OR (o.telemetry_type='air_quality' AND json_extract(o.metrics,'$.source')='heltec_wired') OR (o.telemetry_type='environment' AND json_extract(o.metrics,'$.source')='heltec_ble' AND json_extract(o.metrics,'$.logger_model')='MX2203'))";
// Temporary read-time offset for the current Moab AHT20 installation, fitted against
// the nearby HOBO MX2203 on Dec. 2–5, 2026. Keep the original telemetry in D1.
const MOAB_WIRED_TEMPERATURE_OFFSET_C=-4.6;
const correctMoabWiredTemperature=r=>{
 if(!publicAirStation(r.node_num)||r.telemetry_type!=='air_quality'||r.metrics?.source!=='heltec_wired'||!Number.isFinite(r.temperature_c))return r;
 const temperature_c=Number((r.temperature_c+MOAB_WIRED_TEMPERATURE_OFFSET_C).toFixed(2));
 const metrics={...r.metrics,temperature_c};
 if(Object.hasOwn(metrics,'temperature_f'))metrics.temperature_f=temperature_c*9/5+32;
 return {...r,temperature_c,temperature_raw_c:r.temperature_c,temperature_offset_c:MOAB_WIRED_TEMPERATURE_OFFSET_C,metrics};
};
const publicAirReading=r=>{if(r.telemetry_type==='environment')return {id:r.id,node_num:r.node_num,station_name:'Moab',observed_at:r.observed_at,received_at:r.received_at,telemetry_type:'environment',temperature_c:r.temperature_c,metrics:{source:'heltec_ble',logger_model:'MX2203'},radio:{}};const metrics={source:'heltec_wired'};for(const key of ['relative_humidity','pm1_ug_m3','pm25_ug_m3','pm10_ug_m3'])if(typeof r.metrics?.[key]==='number'&&Number.isFinite(r.metrics[key]))metrics[key]=r.metrics[key];return {id:r.id,node_num:r.node_num,station_name:'Moab',observed_at:r.observed_at,received_at:r.received_at,telemetry_type:'air_quality',temperature_c:r.temperature_c,...(r.temperature_offset_c!==undefined?{temperature_offset_c:r.temperature_offset_c}:{}),metrics,radio:{}};};
const STATION_LABELS=new Map([[4241345683,"Mom's Radio"],[1683604927,'Small Seed'],[647393146,'Castle Creek at Castleton']]);
const DYP_STATIONS=[{node_num:1439303287,station_name:'DYP01'},{node_num:1668198402,station_name:'South Cottonwood'}].map(s=>({...s,waterbody:'',station_type:'distance',rating_curve:null}));
export async function privateStationLabels(db){
 return [...await stations(db,true),...DYP_STATIONS.filter(s=>s.node_num!==1668198402)].filter(s=>privateStation(s.node_num)&&s.node_num!==1695962694).map(({node_num,station_name})=>({node_num,station_name}));
}
export async function dypFeed(db,node,cutoff,bucket,analyticsEnd=null){
 const selected=DYP_STATIONS.filter(s=>node===null||s.node_num===node);
 if(!db||!selected.length)return {history:[],latest:[],recent:[]};
 const recentCutoff=new Date(Date.now()-86400000).toISOString();
 const batches=await Promise.all(selected.flatMap(s=>['water_distance','device'].map(async type=>{
  const table=type==='device'?'mesh_device_telemetry':'mesh_observations';
  const fields=type==='device'?'id,received_at,battery_percent,battery_voltage,uptime_seconds,raw_payload':'id,received_at,distance_mm,distance_valid,stage_calibrated,stage_mm,raw_payload';
  const range=stamp=>stamp.slice(0,19).replace('T',' ');
  const after=s.node_num===1668198402?" AND received_at>='2026-12-08 01:52:26'":'';
  const sql='SELECT '+fields+' FROM '+table+' WHERE node_num=?'+after;
  const interval=bucket?('WITH buckets AS (SELECT '+fields+',ROW_NUMBER() OVER (PARTITION BY CAST(unixepoch(received_at)/? AS INTEGER) ORDER BY received_at DESC,id DESC) AS rank FROM '+table+' WHERE node_num=?'+after+' AND received_at>=?) SELECT '+fields+' FROM buckets WHERE rank=1 ORDER BY received_at DESC,id DESC LIMIT 12000'):sql+' AND received_at>=? ORDER BY received_at DESC,id DESC LIMIT 12000';
  const [history,last,recent]=await Promise.all([
   analyticsEnd?all(db,sql+' AND received_at>=? AND received_at<=? ORDER BY received_at DESC,id DESC LIMIT 12001',s.node_num,range(cutoff),range(analyticsEnd)):all(db,interval,...(bucket?[bucket,s.node_num,range(cutoff)]:[s.node_num,range(cutoff)])),
   first(db,sql+' ORDER BY received_at DESC,id DESC LIMIT 1',s.node_num),
   all(db,sql+' AND received_at>=? ORDER BY received_at DESC,id DESC LIMIT 500',s.node_num,range(recentCutoff))
  ]);
  const shape=r=>{const at=r.received_at.replace(' ','T')+'Z';return {id:'dyp:'+type+':'+r.id,node_num:s.node_num,station_name:s.station_name,observed_at:at,received_at:at,telemetry_type:type,temperature_c:null,metrics:type==='device'?{battery_level:r.battery_percent,voltage:r.battery_voltage,uptime_seconds:r.uptime_seconds}:{distance_mm:r.distance_mm,distance_valid:r.distance_valid===1,stage_calibrated:s.node_num===1668198402&&r.distance_valid===1&&r.stage_calibrated===1&&Number.isFinite(r.stage_mm),...(s.node_num===1668198402&&r.distance_valid===1&&r.stage_calibrated===1&&Number.isFinite(r.stage_mm)?{water_level_ft:r.stage_mm/304.8}:{})},radio:(()=>{try{return JSON.parse(r.raw_payload||'{}').radio||{}}catch{return {}}})()}};
  if(analyticsEnd&&history.length>12000)throw new ApiError('Too many DYP observations for one range; use shorter dates',413);
  return {history:history.map(shape),latest:last?[shape(last)]:[],recent:recent.map(shape)};
 })));
 return Object.fromEntries(['history','latest','recent'].map(key=>[key,batches.flatMap(x=>x[key])]));
}
const STATE_GAUGE_NODE=4294967296; // UI-only key outside the 32-bit Meshtastic address range.
const STATE_GAUGE_STATION={node_num:STATE_GAUGE_NODE,station_name:'Castle Creek Above Diversion',waterbody:'Castle Creek',station_type:'state_gauge',rating_curve:null,source:'Utah DWRi HydroServer',state_gauge_id:9921};
const DAYSTAR_NODE=4294967297;
const DAYSTAR_STATION={...STATE_GAUGE_STATION,node_num:DAYSTAR_NODE,station_name:'Castle Creek at Daystar Diversion',state_gauge_id:9920};
const HYDRO_STATE_STREAMS=Object.freeze({
 daystar:{station_id:9920,station_name:'QUAKIE POND',flow:'01a04876-0669-7bf1-81f0-4186c13bb87d',stage:'01a04876-0e89-7b27-b497-36fda4478fe2',daily:'01a04876-172d-7c98-825b-74dc359b43bc'},
 cvic:{station_id:9921,station_name:'CVIC DIVERSION',flow:'01a04875-ee71-7c5e-93c0-694701ec8661',stage:'01a04875-f62c-7712-9b23-ebe4c620b55a',daily:'01a04875-fe2f-788e-8162-41312d0a01ff'}
});
async function hydroStateSeries(id,hours,step,now=Date.now()){
 const q=new URL("https://hydroserver.waterrights.utah.gov/api/sensorthings/v1.1/Datastreams('"+id+"')/Observations");
 q.searchParams.set('$orderby','phenomenonTime desc');q.searchParams.set('$top',String(hours===0?1:Math.min(1000,Math.ceil(hours/step)+3)));
 try{
  const r=await fetch(q.toString(),{redirect:'manual',headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000),cf:{cacheEverything:true,cacheTtl:300}});
  if(!r.ok)return {state:'unavailable',rows:[],detail:'HydroServer HTTP '+r.status};
  const j=await r.json();if(!Array.isArray(j.value))return {state:'unavailable',rows:[],detail:'Invalid source response'};
  const unique=new Map();
  for(const x of j.value){const t=Date.parse(x.phenomenonTime);if(typeof x.result!=='number'||!Number.isFinite(x.result)||!Number.isFinite(t)||t>now)continue;if(hours&&t<now-hours*3600000)continue;unique.set(t,{observed_at:new Date(t).toISOString(),value:x.result,quality:x.resultQuality??null})}
  const rows=[...unique.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);return {state:rows.length?'ok':'empty',rows};
 }catch{return {state:'unavailable',rows:[],detail:'HydroServer unavailable'}}
}
function stateMountainMidnight(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return NaN;
 const utc=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,10)!==day)return NaN;
 const f=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',hour:'2-digit',hourCycle:'h23'});for(const h of [6,7]){const t=utc+h*3600000;if(f.format(t)==='00')return t}return NaN;
}
async function liveClientState(key,start,end,latest){
 const g=HYDRO_STATE_STREAMS[key];const out={station_id:g.station_id,station_name:g.station_name,source:'Utah DWRi HydroServer',range_start:new Date(start).toISOString(),range_end:new Date(end).toISOString()};
 await Promise.all(['flow','stage','daily'].map(async name=>{
  if(latest){out[name]=await hydroStateSeries(g[name],0,name==='daily'?24:1);return}
  const base=new URL("https://hydroserver.waterrights.utah.gov/api/sensorthings/v1.1/Datastreams('"+g[name]+"')/Observations");
  base.searchParams.set('$orderby','phenomenonTime asc');base.searchParams.set('$top','500');base.searchParams.set('$filter','phenomenonTime ge '+new Date(start).toISOString()+' and phenomenonTime le '+new Date(end).toISOString());
  const rows=new Map(),seen=new Set();let next=base;try{for(let page=0;next&&page<24;page++){if(seen.has(next.href))throw Error('Repeated page');seen.add(next.href);const r=await fetch(next.href,{headers:{Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(12000),cf:{cacheEverything:true,cacheTtl:900}});if(!r.ok)throw Error('Source HTTP '+r.status);const j=await r.json();if(!Array.isArray(j.value))throw Error('Invalid source response');for(const x of j.value){const t=Date.parse(x.phenomenonTime);if(Number.isFinite(t)&&t>=start&&t<=end&&typeof x.result==='number'&&Number.isFinite(x.result))rows.set(t,{observed_at:new Date(t).toISOString(),value:x.result,quality:x.resultQuality??null})}const link=j['@iot.nextLink'];next=link?new URL(link,next):null;if(next&&(next.origin!==base.origin||decodeURIComponent(next.pathname)!==decodeURIComponent(base.pathname)))throw Error('Invalid pagination endpoint')}
   if(next)throw Error('Too many source pages; shorten the timeframe');const ordered=[...rows.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);out[name]={state:ordered.length?'ok':'empty',rows:ordered};
  }catch(e){out[name]={state:'unavailable',rows:[],detail:String(e.message||e).slice(0,150)}}
 }));return out;
}
export async function stateGaugeOnDemand(url){
 const isDaystar=Number(url.searchParams.get('node'))===DAYSTAR_NODE,key=isDaystar?'daystar':'cvic',station=isDaystar?DAYSTAR_STATION:STATE_GAUGE_STATION;
 const mode=url.searchParams.get('gauge');if(!['latest','history'].includes(mode))throw new ApiError('Invalid gauge mode',400);
 let end=Math.floor(Date.now()/300000)*300000,start=end-12*3600000;const h=url.searchParams.get('hours'),a=url.searchParams.get('start'),b=url.searchParams.get('end');
 if(mode==='history'){if(a!==null||b!==null){start=stateMountainMidnight(a);const midnight=stateMountainMidnight(b);end=Number.isFinite(midnight)?stateMountainMidnight(new Date(Date.parse(b+'T00:00:00Z')+86400000).toISOString().slice(0,10))-1:NaN;end=Math.min(end,Date.now());if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>367*86400000)throw new ApiError('Choose a valid custom date range up to one year',400)}else{if(!['6','12','24','168','336','720'].includes(h))throw new ApiError('Invalid history period',400);start=end-Number(h)*3600000}}
 const latest=await liveClientState(key,start,end,true);const hist=mode==='history'?await liveClientState(key,start,end,false):null;
 const shape=(series,r)=>({id:'state:'+key+':'+series+':'+r.observed_at,node_num:station.node_num,station_name:station.station_name,observed_at:r.observed_at,received_at:null,telemetry_type:'state_gauge_'+series,temperature_c:null,metrics:{source:'utah_state_gauge',state_gauge_id:station.state_gauge_id,...(series==='stage'?{water_level_ft:r.value}:series==='daily'?{daily_mean_discharge_cfs:r.value}:{published_discharge_cfs:r.value})},radio:{},...(series==='flow'?{discharge_cfs:r.value,discharge_rating_status:'state_published'}:{})});
 const rows=d=>d?['stage','flow','daily'].flatMap(k=>(d[k]?.rows||[]).map(r=>shape(k,r))):[];const last=rows(latest),history=rows(hist);
 return {stations:[station],readings:history,latest:last,recent:mode==='history'?history.filter(r=>Date.parse(r.observed_at)>=Date.now()-86400000):last,sensor_events:[],rating_measurements:[],sample_interval_hours:null,gauge_range:hist?{start:hist.range_start,end:hist.range_end}:null,gauge_errors: ['flow','stage','daily'].filter(k=>(hist||latest)[k]?.state==='unavailable').map(k=>k+': '+((hist||latest)[k].detail||'source unavailable'))};
}
// External gauges are omitted from aggregate radio feeds. Explicit gauge requests retrieve live data only.
async function stateGaugeFeed(){return {history:[],latest:[],recent:[]};}
const TYPES=['environment','device','mx2001','mx2501','water_distance','soil','rock_test','rugged_troll','air_quality'];
export async function stations(db,includePrivate=false,includePublicAir=false){
 return (await all(db,'SELECT node_num,station_name,waterbody,station_type,rating_curve FROM creek_stations WHERE enabled=1 ORDER BY station_name'))
  .filter(s=>includePrivate||!privateStation(s.node_num)||(includePublicAir&&publicAirStation(s.node_num))).map(s=>!includePrivate&&publicAirStation(s.node_num)?{node_num:s.node_num,station_name:'Moab',waterbody:'Moab',station_type:'air',rating_curve:null}:({...s,station_name:STATION_LABELS.get(Number(s.node_num))||s.station_name,rating_curve:Number(s.node_num)!==1683604927&&s.rating_curve?parse(s.rating_curve):null}));
}
export async function readData(db,hours=168,includePrivate=false,node=null,dypDb=null,analyticsRange=null){
 const main=await stations(db,includePrivate,true),list=dypDb?[...main,...DYP_STATIONS.filter(s=>s.node_num!==1668198402&&(includePrivate||!privateStation(s.node_num))),STATE_GAUGE_STATION,DAYSTAR_STATION]:main,ids=main.map(s=>s.node_num);
 if(node!==null&&!list.some(s=>s.node_num===node))throw new ApiError(privateStation(node)?'Private station login required':'Station unavailable',privateStation(node)?403:404);
 if(!ids.length)return {stations:[],readings:[],latest:[],recent:[],sensor_events:[],rating_measurements:[],cc01_polling:null,sample_interval_hours:null};
 const mergedCottonwood=node===1668198402;
 const historyIds=node===null?ids:mergedCottonwood?[1668198402,1695962694]:[node],bucket=analyticsRange||mergedCottonwood?0:hours>=8760?86400:hours>=2160?21600:hours>=1440?7200:0;
 const cutoff=analyticsRange?analyticsRange.start:new Date(Date.now()-Math.min(hours,1000000)*3600000).toISOString();
 const fields='o.source_id AS id,o.node_num,s.station_name,o.observed_at,o.received_at,o.telemetry_type,o.temperature_c,o.metrics,o.radio';
 const safeFilter=includePrivate?'':' AND '+publicAirPredicate;
 const filter=`o.node_num IN (${placeholders(historyIds)})${safeFilter}`;
 const historySql=analyticsRange?`SELECT ${fields} FROM creek_observations o JOIN creek_stations s USING(node_num) WHERE ${filter} AND o.observed_at>=? AND o.observed_at<=? AND o.observed_at>='2025-01-01' ORDER BY o.observed_at DESC LIMIT 25001`:bucket?`WITH ranked AS(SELECT o.*,ROW_NUMBER() OVER(PARTITION BY o.node_num,o.telemetry_type,CAST(unixepoch(o.observed_at)/? AS INTEGER) ORDER BY o.observed_at DESC,o.source_id DESC) AS rank FROM creek_observations o WHERE ${filter} AND o.observed_at>=?) SELECT ${fields} FROM ranked o JOIN creek_stations s USING(node_num) WHERE rank=1 ORDER BY o.observed_at DESC LIMIT 12000`:
  `SELECT ${fields} FROM creek_observations o JOIN creek_stations s USING(node_num) WHERE ${filter} AND o.observed_at>=? ORDER BY o.observed_at DESC LIMIT 25000`;
 // Indexed per-station/type seeks avoid rescanning the complete archive on refresh.
 const latestSql=`WITH types(type) AS(SELECT value FROM json_each(?)) SELECT ${fields} FROM creek_stations s CROSS JOIN types t JOIN creek_observations o ON o.source_id=(SELECT x.source_id FROM creek_observations x WHERE x.node_num=s.node_num AND x.telemetry_type=t.type ORDER BY x.observed_at DESC,x.source_id DESC LIMIT 1) WHERE s.node_num IN (${placeholders(ids)})${safeFilter} ORDER BY o.node_num,o.telemetry_type`;
 const [history,latest,recent,measurements,events,controls,archived,dyp,gauge,oldPoints]=await Promise.all([
  all(db,historySql,...(analyticsRange?[...historyIds,cutoff,analyticsRange.end]:bucket?[bucket,...historyIds,cutoff]:[...historyIds,cutoff])),
  all(db,latestSql,JSON.stringify(TYPES),...ids),
  all(db,`SELECT ${fields} FROM creek_observations o JOIN creek_stations s USING(node_num) WHERE o.node_num IN (${placeholders(ids)})${safeFilter} AND o.observed_at>=? ORDER BY o.observed_at DESC LIMIT 1500`,...ids,new Date(Date.now()-86400000).toISOString()),
  all(db,`SELECT p.* FROM creek_rating_measurements p WHERE p.node_num IN (${placeholders(ids)}) AND p.node_num<>1683604927 AND NOT(p.node_num=1949224949 AND p.entry_key LIKE 'pack-v6-%') ORDER BY p.node_num,p.stage_ft,p.point_id`,...ids),
  all(db,"SELECT * FROM cc01_sensor_events WHERE node_num=1695962694 ORDER BY received_at DESC,id DESC LIMIT 100"),
  first(db,'SELECT water_enabled,hobo_enabled,applied_water_enabled,applied_hobo_enabled,applied_at FROM cc01_gateway_control WHERE id=1'),
  all(db,`SELECT * FROM archived_rating_points WHERE node_num IN (${placeholders(ids)}) AND node_num<>1683604927 ORDER BY node_num,stage_ft`,...ids),
  includePrivate?dypFeed(dypDb,node,cutoff,bucket,analyticsRange?.end||null):(node===null||node===1668198402)?dypFeed(dypDb,1668198402,cutoff,bucket,analyticsRange?.end||null):Promise.resolve({history:[],latest:[],recent:[]}),
  stateGaugeFeed(dypDb,node,cutoff,bucket),
  includePrivate?all(db,"SELECT * FROM creek_rating_points WHERE node_num=1695962694 AND observed_discharge_cfs IS NOT NULL ORDER BY measurement_time"):Promise.resolve([])
 ]);
 if(analyticsRange&&history.length>25000)throw new ApiError('Too many observations for one range; use shorter dates',413);
 const curves=list.filter(s=>s.rating_curve?.active===true).map(s=>({...s.rating_curve,node_num:s.node_num}));
 if(mergedCottonwood&&!includePrivate){const old=await first(db,'SELECT rating_curve FROM creek_stations WHERE node_num=1695962694');const curve=old?.rating_curve?parse(old.rating_curve):null;if(curve?.active===true)curves.push({...curve,node_num:1695962694});}
 const rate=rows=>rateReadings(rows.map(decodeReading).filter(r=>currentStationReading(r)&&(Number(r.node_num)!==CASTLE_VALLEY_3||Date.parse(r.observed_at)>=Date.parse(CASTLE_VALLEY_3_PUBLIC_AT))),curves).map(correctMoabWiredTemperature).map(r=>STATION_LABELS.has(Number(r.node_num))?{...r,station_name:STATION_LABELS.get(Number(r.node_num))}:r).map(r=>!includePrivate&&publicAirStation(r.node_num)?publicAirReading(r):r);
 const cottonwoodHistory=r=>(mergedCottonwood||(includePrivate&&node===null))&&[1695962694,1668198402].includes(Number(r.node_num))?{...r,source_node_num:Number(r.node_num),station_name:'South Cottonwood',node_num:1668198402,station_epoch:Number(r.node_num)===1695962694?'historical':'replacement'}:r;
 const seen=new Set(),sensor_events=events.filter(e=>{if(seen.has(e.sensor))return false;seen.add(e.sensor);return true;});
 const cc01_polling=controls?Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,k.endsWith('_enabled')&&v!==null?Boolean(v):v])):null;
 return {stations:list.map(s=>({...s,rating_curve:s.rating_curve?.active===true?s.rating_curve:null})),readings:[...rate(history),...rateReadings(dyp.history,curves),...gauge.history].map(cottonwoodHistory).sort((a,b)=>b.observed_at.localeCompare(a.observed_at)),latest:[...rate(latest),...rateReadings(dyp.latest,curves),...gauge.latest],recent:[...rate(recent),...rateReadings(dyp.recent,curves),...gauge.recent],
  rating_measurements:[...oldPoints.map(p=>({...p,point_id:'old-cottonwood:'+p.measurement_time,measured_at:p.measurement_time,discharge_cfs:p.observed_discharge_cfs,point_quality:p.measurement_quality||'observed',included_in_rating:true,rating_curve_version:2})),...measurements.filter(m=>includePrivate||!publicAirStation(m.node_num)).map(m=>({...m,included_in_rating:Boolean(m.included_in_rating)})),...archived.filter(p=>(includePrivate||!publicAirStation(p.node_num))&&!measurements.some(m=>m.node_num===p.node_num&&m.stage_ft===p.stage_ft)).map(p=>({...p,point_id:`archive-${p.node_num}-${p.curve_version}-${p.stage_ft}`,discharge_cfs:p.final_discharge_cfs,point_quality:p.point_type,included_in_rating:Boolean(p.included),rating_curve_version:p.curve_version}))],sensor_events:includePrivate?sensor_events:[],cc01_polling:includePrivate?cc01_polling:null,sample_interval_hours:bucket?bucket/3600:null,...(analyticsRange?{analytics_range:analyticsRange,analytics_resolution:'native'}:{})};
}
export async function waterQuality(db){
 const [sites,parameters,samples]=await Promise.all([
  all(db,'SELECT site_id,site_code,mlid,drainage,site_name,sort_order,latitude,longitude FROM water_quality_sites WHERE active=1 ORDER BY sort_order,site_name'),
  all(db,'SELECT parameter_code,parameter_name,unit,category,decimals,sort_order FROM water_quality_parameters WHERE active=1 ORDER BY sort_order'),
  all(db,'SELECT r.record_id AS sample_id,r.site_id,s.site_code,s.mlid,s.drainage,s.site_name,r.sampled_at,r.trip_id,r.source_site_name,r.notes,r.measurements,r.source_document,r.source_row_number FROM water_quality_records r JOIN water_quality_sites s USING(site_id) WHERE s.active=1 ORDER BY r.sampled_at DESC,r.record_id DESC LIMIT 10000')
 ]);return {sites,parameters,samples:samples.map(s=>({...s,measurements:parse(s.measurements)}))};
}
export async function phHistory(db,node,hours){
 if(![1949224949,1252758033,1683604927,647393146].includes(node)||!Number.isInteger(hours)||hours<1||hours>8760)throw new ApiError('Invalid pH station or hours');
 const base="SELECT observed_at AS received_at,json_extract(metrics,'$.ph') AS ph FROM creek_observations WHERE node_num=? AND telemetry_type='mx2501' AND json_type(metrics,'$.ph') IN ('integer','real')"+([1252758033,1683604927].includes(node)?" AND observed_at>='"+(node===1683604927?CASTLE_VALLEY_REPURPOSE_AT:MILL_CREEK_CUTOVER_AT)+"'":'');
 const [rows,latest]=await Promise.all([all(db,base+' AND observed_at>=? ORDER BY observed_at DESC,source_id DESC LIMIT 20000',node,new Date(Date.now()-hours*3600000).toISOString()),first(db,base+' ORDER BY observed_at DESC,source_id DESC LIMIT 1',node)]);
 const safe=r=>r&&number(r.ph)!==null&&r.ph>=0&&r.ph<=14?{ph:r.ph,received_at:new Date(r.received_at).toISOString()}:null;
 return {latest:safe(latest),readings:rows.map(safe).filter(Boolean).reverse(),truncated:rows.length===20000};
}
export async function ratingCatalog(db,node=null,includePrivate=false){
 const list=(await stations(db,includePrivate)).filter(s=>node===null||s.node_num===node),curves=list.filter(s=>s.rating_curve?.active===true).map(s=>({...s.rating_curve,node_num:s.node_num,station_name:s.station_name}));
 const rows=await all(db,'SELECT * FROM creek_rating_measurements WHERE included_in_rating=1 ORDER BY (rating_curve_version IS NOT NULL) DESC,point_id');
 const points=new Map();
 for(const p of rows){const c=curves.find(c=>c.node_num===p.node_num);if(!c||Number(p.rating_curve_version??p.rating_version)!==Number(c.curve_version))continue;const k=p.node_num+':'+p.stage_ft;if(!points.has(k))points.set(k,{node_num:p.node_num,curve_version:c.curve_version,measurement_date:p.measurement_date,measurement_time_local:p.measurement_time_local,stage_ft:p.stage_ft,observed_discharge_cfs:p.observed_discharge_cfs,final_discharge_cfs:p.discharge_cfs,point_type:p.point_quality,included:true,notes:p.notes});}
 const cotton=curves.find(c=>c.node_num===1695962694);
 if(cotton)for(const p of await all(db,'SELECT * FROM creek_rating_points WHERE node_num=1695962694 AND observed_discharge_cfs IS NOT NULL ORDER BY measurement_time')){const k=p.node_num+':'+p.stage_ft;if(!points.has(k))points.set(k,{node_num:p.node_num,curve_version:cotton.curve_version,stage_ft:p.stage_ft,observed_discharge_cfs:p.observed_discharge_cfs,final_discharge_cfs:p.observed_discharge_cfs,point_type:p.measurement_quality,included:true,notes:p.notes,measurement_date:p.measurement_time.slice(0,10)});}
 for(const p of await all(db,'SELECT * FROM archived_rating_points')){const c=curves.find(c=>c.node_num===p.node_num);if(c&&Number(c.curve_version)===p.curve_version)points.set(p.node_num+':'+p.stage_ft,{...p,included:Boolean(p.included)});}
 return {curves,points:[...points.values()].sort((a,b)=>a.node_num-b.node_num||a.stage_ft-b.stage_ft)};
}
