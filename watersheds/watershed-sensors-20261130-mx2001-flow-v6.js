(() => {
'use strict';
const DASHBOARD_BUILD = '20261208-cottonwood-individual-stage';
const phStation=node=>[1949224949,1252758033,1683604927,647393146].includes(Number(node));
// Pack Creek sensor firmware installation, field-reported by operator (MST).
const PACK_FIRMWARE_EVENTS=[
 {time:Date.parse('2026-11-30T19:45:00Z'),label:'Sensor firmware installed',stamp:'Nov 30, 2026 · 12:45 PM MST'},
 {time:Date.parse('2026-12-01T21:50:00Z'),label:'Firmware flash',stamp:'Dec 1, 2026 · 2:50 PM MST'}
];
const $=id=>document.getElementById(id);
const SITES={463824004:{name:'Puff Daddy',detail:'Private Meshtastic client radio',kind:'relay',sensor:'Radio battery telemetry',hardware:'Heltec V4',radioOnly:true,flow:false,board:'Heltec WiFi LoRa 32 V4',instruments:'Battery percentage and voltage',installed:'Unverified',evidence:'Operator-provided Meshtastic node details; no firmware version reported'},4294967297:{name:'Castle Creek at Daystar Diversion',detail:'Utah DWRi HydroServer · QUAKIE POND (9920)',kind:'gauge',sensor:'Utah state gauge',hardware:'External gauge',flow:true,stateGaugeId:9920,stateGaugeName:'QUAKIE POND',board:"No local radio; Utah DWRi HydroServer external station 9920",instruments:"State-published gauge height, hourly discharge and daily mean discharge",installed:"Not applicable to external state feed",evidence:"Configured QUAKIE POND source; external equipment and firmware not provided"},4294967296:{name:'Castle Creek Above Diversion',detail:'Utah DWRi HydroServer · CVIC DIVERSION (9921)',stateGaugeId:9921,stateGaugeName:'CVIC DIVERSION',kind:'gauge',sensor:'Utah state gauge',hardware:'External gauge',flow:true,board:"No local radio; Utah DWRi HydroServer external station 9921",instruments:"State-published gauge height, hourly discharge and daily mean discharge",installed:"Not applicable to external state feed",evidence:"State source association cvic; external equipment model not provided"},2740603892:{hardware:'Heltec V4',name:'Moab',detail:'Moab environmental monitoring',kind:'relay',sensor:'AHT20 wired air temperature',flow:false,board:"Heltec WiFi LoRa 32 V4 (documented)",instruments:"AHT20 temperature / relative humidity; PMS5003 particulate matter; HOBO MX2203 comparison logger (private history)",installed:"V20 R14 / HELTEC-GATEWAY-V14 (verified boot, Dec 7, 2026)",evidence:"Gateway heartbeat and wired AQ packets; newer archived R17 build is not evidence of an upgrade"},4241345683:{hardware:'RAK4631',name:"Mom's Radio",detail:'Portable mesh radio',kind:'relay',sensor:'Radio battery telemetry',flow:false,board:"RAK4631 (existing station inventory; not independently read from radio)",instruments:"Portable radio battery; historical temperature and HOBO packets do not establish a current attached logger",installed:"Unverified",evidence:"Device telemetry only establishes radio activity; no VERSION response"},1683604927:{firmwareTarget:'Seeed HOBO Safe V9',hardware:'Seeed XIAO nRF52840',name:'Small Seed',detail:'Castle Valley · HOBO monitoring',kind:'creek',sensor:'HOBO MX2001',mxOnly:true,flow:false,board:"Seeed XIAO nRF52840 (operator-identified)",instruments:"HOBO MX2001 stage and temperature; MX2501 pH reported Dec 7; current logger pairing requires confirmation",installed:"Unverified",target:"Seeed HOBO Safe V9",evidence:"Recent dual-HOBO packets; same logger IDs also reported via Castleton, so physical assignments are not independently verified"},1439303287:{firmwareTarget:'RAK Water V12',hardware:'RAK4631',name:'DYP01',detail:'DYP-A08 ultrasonic test sensor',kind:'distance',sensor:'DYP-A08',flow:false,board:"RAK4631 (DYP radio bootloader / station inventory)",instruments:"DYP-A08 UART ultrasonic distance; battery and device diagnostics; no verified attached HOBOs",installed:"Unverified",target:"RAK Water Distance + Dual HOBO V12 (target only)",evidence:"Registry identifies DYP-A08; bootloader version is not application firmware"},1668198402:{firmwareTarget:'RAK Water V12',hardware:'RAK4631',name:'South Cottonwood',detail:'Replacement installation · new datum and rating',kind:'creek',sensor:'DYP-A08',flow:true,replacement:true,board:"RAK4631 (documented DYP radio)",instruments:"DYP-A08 UART ultrasonic and HOBO MX2001 stage / water temperature; original MB7388 and MX2001 retained in historical record",installed:"RAK Water Distance + Dual HOBO V11 (last operator-confirmed flash, Dec 7)",target:"RAK V12 available; not confirmed installed",evidence:"V11 recovery reported by operator; no newer radio VERSION reply"},1222051909:{hardware:'RAK4631',name:'Cottonwood Relay 2',detail:'Cottonwood mesh network relay',kind:'relay',sensor:'Radio battery telemetry',radioOnly:true,flow:false,board:"RAK4631 (operator-confirmed Oct 29)",instruments:"Radio battery and mesh-link telemetry; no current temperature logger established",installed:"Unverified",evidence:"Node registry / operator hardware confirmation; device telemetry only"},647393146:{firmwareTarget:'Seeed HOBO Safe V9',hardware:'Seeed XIAO nRF52840',name:'Castle Creek at Castleton',detail:'Castle Valley · MX2001 stage + temperature and MX2501 pH',kind:'creek',sensor:'HOBO MX2001',mxOnly:true,flow:false,board:"Seeed XIAO nRF52840 (operator-identified)",instruments:"HOBO MX2001 stage and temperature; MX2501 pH; environmental temperature packets",installed:"Unverified",target:"Seeed HOBO Safe V9",evidence:"Both HOBO models reported Dec 7; same logger IDs appeared via Small Seed, so physical pairing remains unverified"},2650172798:{hardware:'Unconfirmed',name:'Thousand Lake Mountain',detail:'Thousand Lake Mountain',kind:'relay',sensor:'Air temperature sensor',flow:false,board:"Unconfirmed: operator identified Seeed XIAO; older technical notes also identify RAK4631",instruments:"HOBO temperature (documented); battery telemetry; exact logger model unverified",installed:"Unverified (conflicting historical records)",evidence:"Last stored temperature Sep 17, 2026 MST; no current board or VERSION reply"},3943979587:{hardware:'Unconfirmed',name:'Whitepine',detail:'Whitepine mesh network relay · !eb145a43',kind:'relay',sensor:'Radio battery telemetry',radioOnly:true,flow:false,board:"Unconfirmed",instruments:"Registered mesh relay; battery/radio-link telemetry expected, no production packets observed",installed:"Unverified",evidence:"Registered station only; no field verification"},1949224949:{firmwareTarget:'RAK Water V12',hardware:'RAK4631',name:'Pack Creek',detail:'Pack Creek above confluence with Mill Creek · 4,020 ft',kind:'creek',sensor:'SEN0313',flow:true,board:"RAK4631 (documented station inventory)",instruments:"DFRobot SEN0313 ultrasonic; HOBO MX2001 stage and water temperature; HOBO MX2501 pH",installed:"RAK Water Distance + Dual HOBO V11 (last documented deployment)",target:"RAK V12 target; upgrade unverified",evidence:"Sensor type 3 plus recent MX2001/MX2501 packets; no newer radio VERSION reply"},1695962694:{hardware:'RAK4631',name:'South Cottonwood (historical)',detail:'Retired flood-damaged station · !65165646 · original datum and rating',kind:'creek',sensor:'MB7388',flow:true,board:"RAK4631 (retired; original station inventory)",instruments:"MB7388 ultrasonic; historical HOBO MX2001; original rating V2",installed:"Historical version unverified; retired radio",evidence:"Original sensor type 5 and MX2001 records; archive only"},1252758033:{firmwareTarget:'RAK Water V12',hardware:'RAK4631',name:'Mill Creek',detail:'Power Dam on Mill Creek',kind:'creek',sensor:'HOBO MX2001',mxOnly:true,flow:true,board:"RAK4631 (operator-identified replacement)",instruments:"HOBO MX2001 stage / temperature and MX2501 planned; no new logger readings since replacement cutover",installed:"Unverified",target:"RAK Water Distance + Dual HOBO V12; ultrasonic disabled configuration intended",evidence:"Replacement mapping confirmed; no post-cutover firmware or sensor proof"},2425602407:{hardware:'Unconfirmed',name:'Cottonwood Relay',detail:'Elk Ridge · 7,900 ft',kind:'relay',sensor:'Air temperature sensor',flow:false,board:"Unconfirmed (do not infer RAK4631 from telemetry)",instruments:"Environmental temperature, battery and radio-link telemetry; exact temperature sensor unverified",installed:"Unverified",evidence:"Recent environmental and device packets; no board or VERSION reply"},2004386937:{hardware:'RAK4631',name:'Matheson Groundwater',detail:'U18 USGS Matheson Wetlands Well · Matheson Wetlands Preserve',kind:'groundwater',sensor:'HOBO MX2001',flow:false,board:"RAK4631 (existing inventory; board not independently read)",instruments:"HOBO MX2001 water depth / temperature; In-Situ Rugged TROLL 100 historical through Oct 23",installed:"Unverified",evidence:"Recent MX2001 model in telemetry; documented logger handoff"},3044869407:{hardware:'RAK4631',name:'Hidden Valley',detail:'La Sal Mountains · 5,800 ft',kind:'relay',sensor:'HOBO temperature sensor',flow:false,board:"RAK4631 (historical node hardware report)",instruments:"HOBO temperature history; current battery telemetry; current logger model and assignment unverified",installed:"Unverified",evidence:"RAK4631 historical hardware report; no current VERSION response"},1577197109:{hardware:'RAK4631',name:'Fishlake Hightop',detail:'Fishlake Plateau · 11,600 ft',kind:'relay',sensor:'Temperature sensor',flow:false,board:"RAK4631 (documented field node)",instruments:"HOBO temperature (documented); exact model unverified; battery telemetry",installed:"Self-Recovery 1.1 (last documented Sep 12; current version unverified)",evidence:"Historical firmware confirmation and recent radio telemetry; no newer VERSION reply"}};
const site=()=>SITES[state.node];
const state={node:1949224949,hours:12,metric:'flow',readings:[],latest:[],recent:[],allRecent:[],allReadings:[],allLatest:[],trendReadings:[],stationInfo:[],ratingMeasurements:[],sampleIntervalHours:null,sensorEvents:[],cc01Polling:null,backupReadings:false,measurementPage:0,measurementPageSize:12,busy:false,phReadings:[],phLatest:null,phError:false,phTruncated:false};
const n=value=>value===null||value===undefined||value===''?null:Number.isFinite(Number(value))?Number(value):null;
const SPARE_RAK_CUTOVER_MS=Date.parse('2026-12-07T00:00:00Z');
const valid=r=>[4294967296,4294967297].includes(Number(r.node_num))?['state_gauge_stage','state_gauge_flow','state_gauge_daily'].includes(r.telemetry_type):!(Number(r.node_num)===1252758033&&new Date(r.observed_at).getTime()<SPARE_RAK_CUTOVER_MS)&&!(Number(r.node_num)===2004386937&&r.telemetry_type==='mx2001'&&new Date(r.observed_at).getTime()<MATHESON_MX_FINAL_INSTALLED_AT)&&Object.hasOwn(SITES,Number(r.node_num))&&(r.telemetry_type==='device'||(r.telemetry_type==='mx2501'&&phStation(r.node_num)&&ph(r)!==null)||(SITES[Number(r.node_num)].radioOnly?false:(['relay','air'].includes(SITES[Number(r.node_num)].kind)?(r.telemetry_type==='environment'||(Number(r.node_num)===2740603892&&r.telemetry_type==='air_quality')):Number(r.node_num)===2004386937?['rugged_troll','mx2001','environment'].includes(r.telemetry_type):(SITES[Number(r.node_num)].mxOnly?r.telemetry_type==='mx2001':['water_distance','mx2001'].includes(r.telemetry_type)))));
const stage=r=>r?.metrics?.stage_calibrated===false||r?.metrics?.distance_valid===false?null:n(r?.metrics?.water_level_ft);
const rawDistance=r=>r?.telemetry_type==='water_distance'&&r.metrics?.distance_valid===true&&n(r.metrics.distance_mm)!==null?r.metrics.distance_mm/304.8:null;
const plottedStage=r=>site().kind==='distance'?rawDistance(r):stage(r);
const temp=r=>{if(!['rugged_troll','mx2001','environment','air_quality'].includes(r?.telemetry_type))return null;const fahrenheit=n(r?.metrics?.temperature_f),celsius=n(r?.temperature_c??r?.metrics?.temperature_c);return fahrenheit!==null?fahrenheit:celsius!==null?celsius*9/5+32:null;};
const battery=r=>{const v=n(r?.metrics?.battery_level??r?.metrics?.battery_percent??r?.metrics?.battery_pct);return r?.telemetry_type==='device'&&v!==null&&v>=0&&v<=100?v:null;};
const batteryVoltage=r=>{const v=n(r?.metrics?.voltage??r?.metrics?.battery_voltage);return r?.telemetry_type==='device'&&v!==null&&v>0&&v<7?v:null;};
const moab=()=>state.node===2740603892;
let ownerUnlocked=false;
const publicMoab=()=>moab()&&!ownerUnlocked;
const wired=r=>Number(r?.node_num)===2740603892&&r?.telemetry_type==='air_quality'&&r?.metrics?.source==='heltec_wired';
const hoboMoab=r=>Number(r?.node_num)===2740603892&&r?.telemetry_type==='environment'&&r?.metrics?.source==='heltec_ble'&&r?.metrics?.logger_model==='MX2203';
const hoboMoabTemp=r=>hoboMoab(r)?temp(r):null;
const ahtTemp=r=>wired(r)?temp(r):null;
const airValue=(r,key)=>wired(r)?n(r.metrics?.[key]):null;
const airMetrics=['humidity','pm1','pm25','pm10'];
const sourceNode=r=>Number(r?.source_node_num??r?.node_num);
const oldCottonwood=r=>sourceNode(r)===1695962694;
const sensorLabel=r=>site().replacement&&oldCottonwood(r)?(r.telemetry_type==='device'?'Device battery · original radio':r.telemetry_type==='mx2001'?'HOBO MX2001 · original':'MB7388 · original'):[4294967296,4294967297].includes(Number(r?.node_num))?({'state_gauge_stage':'State gauge height','state_gauge_flow':'State hourly discharge','state_gauge_daily':'State daily mean discharge'}[r.telemetry_type]||'Utah state gauge'):wired(r)?(n(r.temperature_offset_c)!==null?'AHT20 / PMS5003 (wired; temperature adjusted)':'AHT20 / PMS5003 (wired)'):Number(r?.node_num)===2740603892&&r.telemetry_type==='environment'?'HOBO temperature (historical)':r.telemetry_type==='mx2501'?'HOBO MX2501':r.telemetry_type==='device'?'Device battery':r.telemetry_type==='rugged_troll'?'In-Situ Rugged TROLL 100':r.telemetry_type==='mx2001'?(r?.metrics?.field_observation?'HOBO MX2001 · installation field reading':'HOBO MX2001'):r.telemetry_type==='environment'?(['relay','air'].includes(site().kind)?'Air temperature':'Water temperature'):site().sensor;
// Identify what actually created each observation, never infer DM from timing.
// V7 tags DM poll replies as heltec_dm; unmarked live mesh packets are AUTO.
// Local BLE, manually entered measurements and imported logger archives are distinct.
function transmissionLabel(r){
 const source=String(r?.metrics?.source??r?.raw?.source??'').trim().toLowerCase();
 if(source==='utah_state_gauge')return 'STATE';
 if(source==='heltec_dm')return 'DM';
 if(source==='heltec_ble')return 'BLE';
 if(source==='heltec_wired')return 'WIRED';
 if(source==='telemetry_app'||source==='auto'||source==='automatic')return 'AUTO';
 if(source==='field_installation_reading'||source==='user_supplied_starting_reading'||r?.metrics?.field_observation===true||r?.raw?.not_telemetry===true)return 'FIELD';
 if(source.includes('backfill')||source.includes('import')||r?.telemetry_type==='rugged_troll'||r?.raw?.source_file)return 'IMPORTED';
 if(source)return 'UNKNOWN';
 const radio=r?.radio;
 const mesh=radio&&typeof radio==='object'&&Object.keys(radio).length>0;
 if(mesh||['device','environment','soil'].includes(r?.telemetry_type))return 'AUTO';
 return 'UNKNOWN';
}
const transmissionDetail=r=>transmissionLabel(r)?' · '+transmissionLabel(r):'';
const ratedFlow=r=>stage(r)!==null?n(r?.discharge_cfs):null;
// Pack Creek discharge uses MX2001 stage exclusively, including historical plots and exports.
const flow=r=>[4294967296,4294967297].includes(Number(r?.node_num))?n(r?.metrics?.published_discharge_cfs):Number(r?.node_num)===1949224949&&r?.telemetry_type!=='mx2001'?null:ratedFlow(r);

 // CVIC 9921 / MLID 4958088: provisional local rating, 2026-12-09.
 // Historical h and state Q are interpolated between bracketing hourly records;
 // Dec 9 uses the operator's field stage and non-simultaneous latest state Q.
 // Preserve all comparison observations; flag the two changing-stage samples.
const CVIC_NODE=4294967296,CVIC_RATING_VERSION='CVIC local V1 · 2026-12-09';
const CVIC_POINTS=[
 ['2025-08-11',0.3135,0.31,0.654,true,''],
 ['2025-09-30',0.4421166666666667,0.84,1.1144333333333333,true,''],
 ['2025-10-21',0.3783666666666667,0.30,0.8754166666666667,true,''],
 ['2025-11-25',0.597,0.80,1.777,true,''],
 ['2026-01-22',0.9238,2.30,3.5754,false,'QA/QC: stage rose from 0.531 to 1.022 ft in one hour'],
 ['2026-02-18',0.518,2.00,1.42445,true,'Recent precipitation noted'],
 ['2026-03-17',0.5511333333333333,1.40,1.5666,true,''],
 ['2026-05-20',0.3448333333333333,0.70,0.758,true,'State stage used; field staff note 0.39 ft'],
 ['2026-06-23',0.2901,0.50,0.5813,true,'Field staff note 0.30 ft'],
 ['2026-07-29',0.26335,0.50,0.4994,true,''],
 ['2026-09-01',0.2795833333333333,0.30,0.5480333333333333,true,''],
 ['2026-10-20',0.2887333333333333,0.9775,0.5773333333333333,false,'QA/QC: stage fell from 0.332 to 0.288 ft in one hour; manual discharge method recorded'],
 ['2026-12-09',0.25,0.20,0.468,true,'Field stage and Q; published Q from earlier observation, not simultaneous']
].map(([date,h,q,published,included,note])=>({date,h,q,published,included,note}));
function cvicFit(points){
 const p=points.filter(v=>v.included).sort((a,b)=>a.h-b.h),blocks=[];
 for(let i=0;i<p.length;i++){
  blocks.push({start:i,end:i,sum:p[i].q,count:1});
  while(blocks.length>1&&blocks.at(-2).sum/blocks.at(-2).count>blocks.at(-1).sum/blocks.at(-1).count){
   const b=blocks.pop(),a=blocks.pop();blocks.push({start:a.start,end:b.end,sum:a.sum+b.sum,count:a.count+b.count});
  }
 }
 return blocks.flatMap(b=>p.slice(b.start,b.end+1).map(v=>({h:v.h,q:b.sum/b.count})));
}
const CVIC_KNOTS=cvicFit(CVIC_POINTS);
function cvicRating(h){
 if(typeof h!=='number'||!Number.isFinite(h)||h<CVIC_KNOTS[0].h||h>CVIC_KNOTS.at(-1).h)return null;
 if(h===CVIC_KNOTS[0].h)return CVIC_KNOTS[0].q;
 for(let i=1;i<CVIC_KNOTS.length;i++){const a=CVIC_KNOTS[i-1],b=CVIC_KNOTS[i];if(h<=b.h)return a.q+(b.q-a.q)*(h-a.h)/(b.h-a.h);}
 return null;
}
const cvicCorrected=r=>Number(r?.node_num)===CVIC_NODE&&r?.telemetry_type==='state_gauge_stage'?cvicRating(stage(r)):null;

const date=iso=>new Date(iso).toLocaleString('en-US',{timeZone:'America/Denver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const shortDate=ms=>new Date(ms).toLocaleString('en-US',{timeZone:'America/Denver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const value=(v,d=2)=>v===null?'—':v.toFixed(d);
// Format ultrasonic and HOBO stage for display only; never round the data before rating calculations or CSV export.
const displayStage=feet=>value(feet,2);
const MATHESON_TROLL_SENSOR_DEPTH_TOC_FT=35.30;
const MATHESON_MX_FINAL_SENSOR_DEPTH_TOC_FT=18.25;
const MATHESON_MX_FINAL_INSTALLED_AT=Date.parse('2026-10-23T21:35:00Z'); // Oct 23, 2026 3:35 PM MDT, verified U18 installation
const MATHESON_TOC_ELEVATION_FT=3968.52;
const MATHESON_LAND_SURFACE_ELEVATION_FT=3966.78;
const SINCE_INCEPTION_HOURS=1000000;
const mathesonSensorDepth=r=>r?.telemetry_type==='rugged_troll'?MATHESON_TROLL_SENSOR_DEPTH_TOC_FT:r?.telemetry_type==='mx2001'&&new Date(r.observed_at).getTime()>=MATHESON_MX_FINAL_INSTALLED_AT?MATHESON_MX_FINAL_SENSOR_DEPTH_TOC_FT:null;
const mathesonDepth=r=>{const water=stage(r),sensorDepth=mathesonSensorDepth(r);return water===null||sensorDepth===null?null:sensorDepth-water;};
const mathesonElevation=r=>{const depth=mathesonDepth(r);return depth===null?null:MATHESON_TOC_ELEVATION_FT-depth;};
const ph=r=>{const v=n(r?.metrics?.ph);return v!==null&&v>=0&&v<=14?v:null;};
const metrics={ph:{label:'Water pH',unit:'pH',convert:ph,color:'#7953a5',decimals:2},flow:{label:'Estimated discharge',unit:'cfs',convert:flow,color:'#2c7e70',decimals:2},stage:{label:'Creek stage',unit:'ft',convert:plottedStage,color:'#2c7e70',decimals:2},elevation:{label:'Water-surface elevation',unit:'ft',convert:mathesonElevation,color:'#486a8a',decimals:2},temp:{label:'Water temperature',unit:'°F',convert:temp,color:'#a26743',decimals:1},battery:{label:'Battery charge',unit:'%',convert:battery,color:'#65759b',decimals:0}};
Object.assign(metrics,{
 corrected:{label:'Locally corrected discharge',unit:'cfs',convert:cvicCorrected,color:'#137f70',decimals:2},
 aht:{label:'AHT wired temperature',unit:'°F',convert:ahtTemp,color:'#b46a2c',decimals:1},
 distance:{label:'Sensor-to-water distance',unit:'ft',convert:rawDistance,color:'#486a8a',decimals:2},
 hoboStage:{label:'MX2001 stage',unit:'ft',convert:stage,color:'#a45d39',decimals:2},
 ultrasonicStage:{label:'Ultrasonic stage',unit:'ft',convert:stage,color:'#2c7e70',decimals:2},
 daily:{label:'Daily mean discharge',unit:'cfs',convert:r=>n(r?.metrics?.daily_mean_discharge_cfs),color:'#486a8a',decimals:2},
 humidity:{label:'Relative humidity',unit:'%',convert:r=>airValue(r,'relative_humidity'),color:'#397cad',decimals:1},
 pm1:{label:'PM1',unit:'µg/m³',convert:r=>airValue(r,'pm1_ug_m3'),color:'#5c8590',decimals:0},
 pm25:{label:'PM2.5',unit:'µg/m³',convert:r=>airValue(r,'pm25_ug_m3'),color:'#a46b36',decimals:0},
 pm10:{label:'PM10',unit:'µg/m³',convert:r=>airValue(r,'pm10_ug_m3'),color:'#82558b',decimals:0}
});
function latestAir(convert){return [...state.latest,...state.readings,...state.recent].filter(r=>wired(r)&&convert(r)!==null).sort((a,b)=>Date.parse(b.observed_at)-Date.parse(a.observed_at))[0];}
function latest(type,convert){return state.latest.find(r=>r.telemetry_type===type&&convert(r)!==null);}
// Keep the latest ultrasonic packet for the independent stage card. Discharge follows the latest MX2001 packet.
function latestPackUltrasonic(){
 return [...state.latest,...state.recent,...state.readings].filter(r=>Number(r.node_num)===1949224949&&r.telemetry_type==='water_distance').sort((a,b)=>Date.parse(b.observed_at)-Date.parse(a.observed_at))[0];
}
function latestRatedStage(){
 if(state.node!==1949224949)return latest(site().mxOnly?'mx2001':'water_distance',flow);
 return [...state.latest,...state.recent,...state.readings].filter(r=>Number(r.node_num)===1949224949&&r.telemetry_type==='mx2001').sort((a,b)=>Date.parse(b.observed_at)-Date.parse(a.observed_at))[0];
}

const KNOWN_RELAY_SUFFIXES={'33':'AF33 (Gold Knob)'};
const KNOWN_RELAY_NODES={
 '!b57d051f':'Hidden Valley',
 '!4d594874':'Nuka-Cola',
 '!742ecff5':'Pack Creek',
 '!65165646':'South Cottonwood',
 '!9093c167':'Cottonwood Relay',
 '!a35a4bf4':'Heltec / Moab'
};
const htmlSafe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const radio=r=>r?.radio&&typeof r.radio==='object'?r.radio:{};
function routeHops(r){
 const x=radio(r),reported=n(x.hops_away??x.hops_used);
 if(reported!==null&&Number.isInteger(reported)&&reported>=0)return reported;
 const start=n(x.hop_start),remaining=n(x.hop_limit);
 return start!==null&&remaining!==null&&start>=remaining&&remaining>=0?start-remaining:null;
}
function routeHasData(r){
 const x=radio(r);return routeHops(r)!==null||n(x.rssi)!==null||n(x.snr)!==null||
  x.relay_node!==null&&x.relay_node!==undefined||Boolean(x.relay_name||x.relay_id||x.gateway);
}
function routeRelay(r){
 const x=radio(r),h=routeHops(r);
 if(h===0)return 'Direct (no relay)';
 if(h===null)return 'Unknown';
 if(typeof x.relay_name==='string'&&x.relay_name.trim())return x.relay_name.trim()+' (reported)';
 const full=typeof x.relay_id==='string'?x.relay_id.toLowerCase():null;
 if(full&&KNOWN_RELAY_NODES[full])return KNOWN_RELAY_NODES[full]+' (full ID)';
 let last=n(x.relay_node);
 if(last===null&&typeof x.relay_node==='string'&&/^0x[0-9a-f]{1,2}$/i.test(x.relay_node))last=parseInt(x.relay_node,16);
 if(last===null||!Number.isInteger(last)||last<0||last>255)return 'Unknown';
 const suffix=last.toString(16).padStart(2,'0');
 const matches=Object.entries(KNOWN_RELAY_NODES).filter(([id])=>id.endsWith(suffix));
 return KNOWN_RELAY_SUFFIXES[suffix]||(matches.length===1?matches[0][1]+' (ID suffix only)':'0x'+suffix.toUpperCase()+' (unidentified)');
}
function routeGateway(r){
 const g=radio(r).gateway;
 if(g===null||g===undefined||!String(g).trim())return 'Not reported';
 const value=String(g).trim();
 if(value.toLowerCase()==='!'+Number(r.node_num).toString(16))return 'Not reported';
 return KNOWN_RELAY_NODES[value.toLowerCase()]||value;
}
function routeSignal(r){
 const x=radio(r),rssi=n(x.rssi),snr=n(x.snr),pieces=[];
 if(rssi!==null)pieces.push(rssi.toFixed(0)+' dBm');
 if(snr!==null)pieces.push(snr.toFixed(1)+' dB SNR');
 return pieces.join(' · ')||'Not reported';
}
function renderRoutes(){
 const section=$('routeHeading')?.closest('section');if(section)section.hidden=publicMoab()||site().kind==='gauge';
 const packets=[...new Map([...state.recent,...state.readings].filter(r=>!site().replacement||!oldCottonwood(r)).filter(routeHasData).map(r=>[String(r.id??r.observed_at+r.telemetry_type),r])).values()].sort((a,b)=>new Date(b.observed_at)-new Date(a.observed_at));
 const newest=[...state.latest,...state.readings].filter(r=>!site().replacement||!oldCottonwood(r)).filter(routeHasData).sort((a,b)=>new Date(b.observed_at)-new Date(a.observed_at))[0];
 $('routeHopCount').textContent=newest?(routeHops(newest)===null?'Unknown':String(routeHops(newest))):'—';
 $('routeLastRelay').textContent=newest?routeRelay(newest):'—';
 $('routeGateway').textContent=newest?routeGateway(newest):'—';
 $('routeSignal').textContent=newest?routeSignal(newest):'—';
 $('routePacketTime').textContent=newest?'Packet observed '+date(newest.observed_at):'No radio metadata reported';
 const count=newest?routeHops(newest):null;
 $('routeSummary').textContent=!newest?'Route unknown. The gateway has not supplied radio metadata for this station.':
  count===0?'Latest reported packet reached the receiving gateway directly (0 relay hops).':
  count===null?'Relay count unavailable for this packet.':
  'Latest reported packet used '+count+' relay hop'+(count===1?'':'s')+'. Only the last relay identifier may be available.';
 const cutoff=Date.now()-24*3600000;
 const recent=packets.filter(r=>new Date(r.observed_at).getTime()>=cutoff).slice(0,12);
 $('routeRows').innerHTML=recent.map(r=>'<tr><td>'+htmlSafe(date(r.observed_at))+'</td><td>'+htmlSafe(sensorLabel(r)+transmissionDetail(r))+'</td><td>'+
  htmlSafe(routeHops(r)??'—')+'</td><td>'+htmlSafe(routeRelay(r))+'</td><td>'+htmlSafe(routeSignal(r))+'</td></tr>').join('')||
  '<tr><td colspan="5">No route metadata in the last 24 hours.</td></tr>';
}


function configuredRating(){
 const station=state.stationInfo.find(v=>Number(v.node_num)===state.node);
 const c=station?.rating_curve;
 return site().kind==='creek'&&c&&[c.coefficient_a,c.stage_offset_ft,c.exponent_b].every(v=>n(v)!==null)?c:null;
}
function showRatingEquation(){
 const box=$('ratingEquation'),curve=configuredRating();
 box.hidden=!curve;if(!curve){$('ratingFormula').textContent='';$('ratingRange').textContent='';return;}
 const fmt=x=>Number(n(x).toPrecision(6)).toString();
 const offset=n(curve.stage_offset_ft),sign=offset<0?'+':'−';
 $('ratingFormula').innerHTML='Q = <strong>'+fmt(curve.coefficient_a)+'</strong> × (h '+sign+' '+fmt(Math.abs(offset))+')<sup>'+fmt(curve.exponent_b)+'</sup>';
 $('ratingVersion').textContent=(curve.provisional===true?'PROVISIONAL · ':'')+'VERSION '+String(curve.curve_version??'—');
 const min=n(curve.valid_stage_min_ft),max=n(curve.valid_stage_max_ft);
 $('ratingRange').textContent=(curve.provisional===true?'Two-point linear estimate; outside measured range is extrapolated. Values are clipped at 0 cfs when below the implied zero-flow intercept (not independently measured). ':'')+'Q in cfs · h = calibrated stage in feet'+(min!==null&&max!==null?' · observed rating range '+min.toFixed(3)+'–'+max.toFixed(3)+' ft':'');
}
function renderRatingMeasurements(){
 const archive=$('cottonwoodOriginalRating');if(archive){archive.hidden=!site().replacement;const rows=$('cottonwoodOriginalRatingRows');if(site().replacement&&rows)rows.innerHTML=state.ratingMeasurements.filter(p=>Number(p.node_num)===1695962694).map(p=>'<tr><td>'+htmlSafe(p.stage_ft)+'</td><td>'+htmlSafe(p.observed_discharge_cfs??p.discharge_cfs)+'</td><td>'+htmlSafe(p.measured_at??p.measurement_date??'')+'</td></tr>').join('');}

 const box=$('ratingPoints'),rows=$('ratingPointsRows');
 if(!box||!rows)return;
 // Collapse when switching stations, but keep an expanded table open on refresh.
 if(state.ratingPointsStation!==state.node){
   box.open=false;
   state.ratingPointsStation=state.node;
 }
 const points=state.ratingMeasurements.filter(p=>Number(p.node_num)===state.node);
 box.hidden=!points.length&&!site().replacement;
 if(!points.length){rows.innerHTML=site().replacement?'<tr><td colspan="6">No new stage–discharge measurements. Awaiting field calibration.</td></tr>':'';if(site().replacement){$('ratingPointsCount').textContent='0 measurements · new rating';$('ratingPointsNote').textContent='New datum and field measurements required. Historical rating remains archived separately.';}return;}
 const included=points.filter(p=>p.included_in_rating!==false).length;
 const excluded=points.length-included;
 $('ratingPointsCount').textContent=included+' included'+(excluded?' · '+excluded+' excluded':'');
 const precision=v=>{
   const x=n(v);
   if(x===null)return '—';
   return Number(x.toFixed(4)).toString();
 };
 const status=p=>{
   if(p.included_in_rating===false)return 'Excluded · model-derived estimate';
   if(p.point_quality==='modeled_adjustment')return 'Adjusted for fit';
   if(p.point_quality==='observed')return 'Observed · included';
   if(p.point_quality==='user_reported')return 'User-reported · included';
   return 'Included';
 };
 rows.innerHTML=points.map(p=>{
   const sourceDate=p.measurement_date?String(p.measurement_date).slice(0,10):null;
   const measured=sourceDate
     ?sourceDate+(p.measurement_time_local?' · '+p.measurement_time_local:'')
     :p.measured_at?date(p.measured_at):'Not provided';
   const observed=p.observed_discharge_cfs===null||p.observed_discharge_cfs===undefined
     ?(p.point_quality==='user_reported'?p.discharge_cfs:null):p.observed_discharge_cfs;
   const fitted=p.included_in_rating===false?null:p.discharge_cfs;
   const hint=p.included_in_rating===false&&n(p.discharge_cfs)!==null
      ?' · est. '+precision(p.discharge_cfs)+' cfs (not fitted)':'';
   return '<tr><td>'+htmlSafe(precision(p.stage_ft))+'</td>'+
     '<td>'+htmlSafe(precision(observed))+'</td>'+
     '<td>'+htmlSafe(precision(fitted))+'</td>'+
     '<td>'+htmlSafe(measured)+'</td>'+
     '<td title="'+htmlSafe(p.notes??'')+'">'+htmlSafe(status(p)+hint)+'</td></tr>';
 }).join('');
 $('ratingPointsNote').textContent=state.node===1949224949
   ?'Pack Creek V6: eight included points (one adjusted for fitting) and one excluded model-derived peak. Observed Q and Q used for fitting are shown separately.'
   :points.length===2
     ?'Mill Creek: provisional two-point linear discharge estimate. Values outside 1.50–2.55 ft are extrapolated.'
     :'Stage–discharge calibration points recorded; further measurements improve the rating.';
}
// Trends are short-term measured changes, not long-term statistical trend tests.
function shortTrend(type,convert,windowHours,minSpanHours,staleHours,baseThreshold,relativeThreshold){
 const candidates=(state.recent.length?state.recent:state.readings)
  .filter(r=>r.telemetry_type===type&&convert(r)!==null)
  .sort((a,b)=>new Date(a.observed_at)-new Date(b.observed_at));
 const newest=candidates.at(-1);if(!newest)return null;
 const end=new Date(newest.observed_at).getTime();
 if(!Number.isFinite(end)||end>Date.now()+60000||Date.now()-end>staleHours*3600000)return null;
 const older=candidates.find(r=>{const t=new Date(r.observed_at).getTime();return t>=end-windowHours*3600000&&t<end;});
 if(!older)return null;
 const span=(end-new Date(older.observed_at).getTime())/3600000;
 if(span<minSpanHours)return null;
 const startValue=convert(older),endValue=convert(newest),delta=endValue-startValue;
 const tolerance=Math.max(baseThreshold,Math.abs(startValue)*relativeThreshold);
 return {direction:delta>tolerance?'up':delta< -tolerance?'down':'flat',delta,span,windowHours};
}

// Groundwater responds on longer time scales than stream stage. Use a 30-day
// least-squares trend through daily medians so hourly barometric and thermal
// noise cannot control the direction indicator.
function median(values){
 const sorted=values.slice().sort((a,b)=>a-b),middle=Math.floor(sorted.length/2);
 return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
}
function groundwaterTrend(convert,baseThreshold,sourceType=null){
 const merged=[...state.trendReadings,...state.readings],seen=new Set();
 const candidates=merged.filter(r=>{
  if(!['rugged_troll','mx2001'].includes(r.telemetry_type)||(sourceType&&r.telemetry_type!==sourceType)||convert(r)===null)return false;
  const key=String(r.source_id??r.id??(r.telemetry_type+'|'+r.observed_at));
  if(seen.has(key))return false;seen.add(key);return true;
 }).sort((a,b)=>new Date(a.observed_at)-new Date(b.observed_at));
 const newest=candidates.at(-1);if(!newest)return null;
 const end=Date.parse(newest.observed_at),dayMs=86400000,windowDays=30;
 if(!Number.isFinite(end)||end>Date.now()+60000||Date.now()-end>7*3600000)return null;
 const buckets=new Map();
 for(const r of candidates){
  const t=Date.parse(r.observed_at),v=convert(r);
  if(!Number.isFinite(t)||t<end-windowDays*dayMs||t>end||v===null)continue;
  const day=Math.floor(t/dayMs);
  if(!buckets.has(day))buckets.set(day,[]);
  buckets.get(day).push(v);
 }
 const daily=[...buckets].map(([day,values])=>({x:day,y:median(values)})).sort((a,b)=>a.x-b.x);
 if(daily.length<21)return null;
 const span=daily.at(-1).x-daily[0].x;
 if(span<21)return null;
 const meanX=daily.reduce((sum,p)=>sum+p.x,0)/daily.length;
 const meanY=daily.reduce((sum,p)=>sum+p.y,0)/daily.length;
 const denominator=daily.reduce((sum,p)=>sum+(p.x-meanX)**2,0);
 if(!denominator)return null;
 const slope=daily.reduce((sum,p)=>sum+(p.x-meanX)*(p.y-meanY),0)/denominator;
 const delta=slope*span;
 return {direction:delta>baseThreshold?'up':delta< -baseThreshold?'down':'flat',delta,span,windowDays,points:daily.length,method:'least-squares slope through daily medians'};
}

/* Flood evidence, not proof the HOBO was destroyed. Include rises that
   peaked and receded within the last three hours. */
function recentFloodRise(ultrasonic,hoboTime,measuredFlow,now){
 const convert=measuredFlow?flow:stage;
 let strongest=null;
 for(let i=0;i<ultrasonic.length-1;i++){
  const first=ultrasonic[i],firstTime=Date.parse(first.observed_at),firstValue=convert(first);
  if(firstValue===null||!Number.isFinite(firstValue))continue;
  for(let j=i+1;j<ultrasonic.length;j++){
   const crest=ultrasonic[j],crestTime=Date.parse(crest.observed_at),crestValue=convert(crest);
   if(crestValue===null||!Number.isFinite(crestValue))continue;
   if(crestTime-firstTime<30*60000||crestTime<now-3*3600000||
      crestTime<hoboTime-30*60000)continue;
   const rise=crestValue-firstValue;
   const threshold=measuredFlow?Math.max(0.25,Math.abs(firstValue)*0.10):
    Math.max(0.15,Math.abs(firstValue)*0.03);
   if(rise<threshold)continue;
   if(!strongest||rise>strongest.rise)strongest={rise,firstTime,crestTime};
  }
 }
 return strongest;
}
function hoboFloodEvidence(){
 if(site().kind!=='creek')return null;
 const now=Date.now(),hour=3600000;
 const hobo=state.latest.find(r=>r.telemetry_type==='mx2001'&&(stage(r)!==null||temp(r)!==null));
 if(!hobo)return null;
 const hoboTime=Date.parse(hobo.observed_at);
 if(!Number.isFinite(hoboTime)||hoboTime>now+60000||now-hoboTime<1*hour)return null;
 const ultrasonic=state.recent.filter(r=>r.telemetry_type==='water_distance'&&stage(r)!==null)
  .filter(r=>{const t=Date.parse(r.observed_at);return Number.isFinite(t)&&t<=now+60000&&t>=now-3*hour;})
  .sort((a,b)=>Date.parse(a.observed_at)-Date.parse(b.observed_at));
 if(ultrasonic.length<2||now-Date.parse(ultrasonic.at(-1).observed_at)>hour)return null;
 const afterHobo=ultrasonic.filter(r=>Date.parse(r.observed_at)>hoboTime);
 if(afterHobo.length<2||Date.parse(afterHobo.at(-1).observed_at)-Date.parse(afterHobo[0].observed_at)<20*60000)return null;
 const measuredFlow=site().flow&&state.node!==1949224949,rise=recentFloodRise(ultrasonic,hoboTime,measuredFlow,now);
 if(!rise)return null;
 return {hoboHours:(now-hoboTime)/hour,measuredFlow,rise:rise.rise,
  riseSpanHours:(rise.crestTime-rise.firstTime)/hour};
}
function renderHoboFloodWarning(){
 const badge=$('hoboFloodWarning');
 if(!badge)return;
 const evidence=hoboFloodEvidence();
 badge.hidden=!evidence;badge.textContent='';
 if(!evidence)return;
 const title=document.createElement('strong');
 title.textContent='Likely destroyed in flash flood (unconfirmed)';
 const detail=document.createElement('span');
 detail.textContent=' No valid HOBO reading for '+evidence.hoboHours.toFixed(1)+' hours. Ultrasonic readings show '+(evidence.measuredFlow?'estimated discharge':'stage (independent of the discharge series)')+' rose '+evidence.rise.toFixed(2)+(evidence.measuredFlow?' cfs':' ft')+' over '+evidence.riseSpanHours.toFixed(1)+' hours during the last 3 hours, even if now receding. Inspect the site: BLE, radio or power failure could also explain this.';
 badge.append(title,detail);
}

function setTrend(id,trend,unit){
 const el=$(id);if(!el)return;
 if(!trend){el.className='trend-indicator trend-unavailable';el.textContent='Trend unavailable · insufficient data for the selected trend period';el.title='';return;}
 const arrow={up:'↑',down:'↓',flat:'→'}[trend.direction];
 const word={up:'Rising',down:'Falling',flat:'Steady'}[trend.direction];
 const decimals=unit==='cfs'||unit==='ft'?2:1;
 const period=trend.windowDays?'over '+trend.windowDays+' days':'/ '+trend.span.toFixed(1)+'h';
 el.className='trend-indicator trend-'+trend.direction;
 el.innerHTML='<span class="trend-arrow" aria-hidden="true">'+arrow+'</span> '+word+' · '+(trend.delta>0?'+':'')+trend.delta.toFixed(decimals)+' '+unit+' '+period;
 el.title=trend.windowDays?trend.windowDays+'-day trend · '+trend.method+' · '+trend.points+' daily medians':trend.windowHours+'h observation window · comparison of measured values';
}
function renderTrends(){
 const groundwater=site().kind==='groundwater';
 setTrend('flowTrend',site().flow&&(state.node!==1949224949||flow(latestRatedStage())!==null)?shortTrend(site().mxOnly||state.node===1949224949?'mx2001':'water_distance',flow,3,0.75,1.5,0.10,0.025):null,'cfs');
 setTrend('waterElevationTrend',groundwater?groundwaterTrend(mathesonElevation,0.05):null,'ft');
  const temperatureTrend=groundwater?groundwaterTrend(temp,0.2,'mx2001'):shortTrend(['relay','air'].includes(site().kind)?'environment':'mx2001',moab()?hoboMoabTemp:temp,6,2,3,0.5,0);
 setTrend('tempTrend',temperatureTrend,'°F');
 if(groundwater&&!temperatureTrend)$('tempTrend').textContent='MX2001 trend pending · needs 21+ days of post-installation readings; sensor change excluded';
}

// Reconcile older HTML still open/cached in a browser with the current JS.
// Never fail an entire station refresh because a newer presentational ID
// was absent from the already-open page.
function ensureMeasurementMarkup(){
 if(!$('mathesonInstrumentNote')&&$('chartReadout')){
  const note=document.createElement('p');note.id='mathesonInstrumentNote';note.className='instrument-handoff-note';note.hidden=true;
  $('chartReadout').insertAdjacentElement('afterend',note);
 }
 const stageCard=$('stageCard');
 if(!$('stageLabel')&&stageCard){
  const heading=stageCard.querySelector('.eyebrow');
  if(heading)heading.id='stageLabel';
 }
 if(!$('waterElevationCard')&&stageCard){
  const card=document.createElement('article');card.className='reading';card.id='waterElevationCard';card.hidden=true;card.innerHTML='<p class="eyebrow">Water-surface elevation</p><div class="number"><strong id="waterElevation">—</strong><span>ft</span></div><p id="waterElevationTime" class="timestamp">Waiting for groundwater observations</p><div id="waterElevationTrend" class="trend-indicator trend-unavailable" aria-live="polite">Trend unavailable</div><div class="reading-foot">Calculated from the 3,968.52 ft top-of-casing reference elevation</div>';stageCard.insertAdjacentElement('afterend',card);
 }
 const groundwaterCard=$('waterElevationCard');
 if(groundwaterCard&&!$('waterElevationTrend')){
  const trend=document.createElement('div');trend.id='waterElevationTrend';trend.className='trend-indicator trend-unavailable';trend.setAttribute('aria-live','polite');trend.textContent='Trend unavailable';
  groundwaterCard.querySelector('.reading-foot')?.insertAdjacentElement('beforebegin',trend);
 }
 const metricTabs=document.querySelector('[data-metric="stage"]')?.parentElement;
 if(metricTabs&&!metricTabs.querySelector('[data-metric="elevation"]'))metricTabs.insertAdjacentHTML('afterbegin','<button data-metric="elevation" type="button" aria-pressed="false" hidden>Water-surface elevation</button>');
 if(!$('hoboStageCard')&&stageCard){
  const card=document.createElement('article');
  card.className='reading';
  card.id='hoboStageCard';
  card.hidden=true;
  card.innerHTML='<p class="eyebrow">HOBO MX2001 stage</p><div class="number"><strong id="hoboStageCurrent">—</strong><span>ft</span></div><p id="hoboStageTime" class="timestamp">Waiting for HOBO stage</p><div class="reading-foot">Independent pressure-based stage · HOBO MX2001</div>';
  stageCard.insertAdjacentElement('afterend',card);
 }
 const table=$('rows')?.closest('table');
 if(table){
  table.classList.add('measurement-table');
  const header=table.querySelector('thead tr');
  if(header&&!header.id)header.id='measurementHead';
  if(!$('measurementPagination')){
   const pager=document.createElement('div');
   pager.id='measurementPagination';
   pager.className='measurement-pagination';
   pager.hidden=true;
   pager.innerHTML='<button id="measurementPrev" type="button">← Previous</button><span id="measurementPageStatus" aria-live="polite">Page 1 of 1</span><button id="measurementNext" type="button">Next →</button>';
   table.closest('.table-scroll')?.insertAdjacentElement('afterend',pager);
  }
 }
}
function renderSensorDiagnostics(){
 for(const [kind,type,ids] of [['water','water_distance',['cc01WaterWarning']],
     ['hobo','mx2001',['cc01HoboWarning','cc01TempWarning']]]){
   const last=state.sensorEvents.find(e=>Number(e.node_num)===1695962694&&e.sensor===kind);
   const latest=state.allLatest.find(r=>Number(r.node_num)===1695962694&&r.telemetry_type===type &&
       (type==='mx2001'?temp(r)!==null:stage(r)!==null));
   const cleared=latest && last && new Date(latest.received_at).getTime()>new Date(last.received_at).getTime();
   const suspended=state.cc01Polling && (kind==='water'?state.cc01Polling.applied_water_enabled===false:state.cc01Polling.applied_hobo_enabled===false);
   const active=state.node===1695962694&&!!last&&!cleared&&!suspended;
   const label=kind==='water'?'Station unavailable':last?.status==='ble_unavailable'?'BLE to HOBO unavailable':'HOBO read failed';
   for(const id of ids){const el=$(id);if(!el)continue;el.hidden=!active;
     if(active)el.textContent=label+' · reported '+date(last.received_at);
   }
 }
}
// EPA 40 CFR 58 Appendix G (2024 revision); PM1 uses PM2.5 bands as a local proxy.
const pmBands={pm1:[9,35.4,55.4,125.4,225.4],pm25:[9,35.4,55.4,125.4,225.4],pm10:[54,154,254,354,424]};
const pmCategories=['Good','Moderate','Unhealthy for sensitive groups','Unhealthy','Very unhealthy','Hazardous'];
const pmProxyCategories=['Low','Moderate','Elevated','High','Very high','Extreme'];
function pmScreening(key,n,observedAt,now=Date.now()){
 if(!pmBands[key]||typeof n!=='number'||!Number.isFinite(n)||n<0)return {level:-1,label:'No measurement'};
 const age=now-Date.parse(observedAt);
 if(!Number.isFinite(age)||age< -60000||age>2*3600000)return {level:-1,label:'Stale reading'};
 const concentration=key==='pm10'?Math.trunc(n):Math.trunc(n*10)/10;
 const index=pmBands[key].findIndex(max=>concentration<=max),level=index<0?5:index;
 return {level,label:(key==='pm1'?pmProxyCategories:pmCategories)[level]};
}
function renderAirQuality(){
 for(const key of airMetrics){
  const card=$(key+'Card');if(!card)continue;card.hidden=!moab();
  const m=metrics[key],r=latestAir(m.convert),n=r?m.convert(r):null;
  $(key+'Value').textContent=value(n,m.decimals);
  $(key+'Time').textContent=r?'Observed '+date(r.observed_at):'Awaiting wired sensor upload';
  if(pmBands[key]){
   const indicator=$(key+'Indicator'),status=pmScreening(key,n,r?.observed_at);
   if(indicator){indicator.className='pm-indicator pm-level-'+(status.level<0?'none':status.level);indicator.textContent=status.label+(status.level<0?'':key==='pm1'?' · PM1 proxy':' · AQI band');}
  }
 }
}
function renderInstrumentIdentity(station){
 const root=$('instrumentation');if(!root)return;
 const heading=root.querySelector('h3');if(heading)heading.textContent='Instrumentation';
 const fields=[['Hardware / radio',station.board||'Unverified'],['Sensors / instruments',station.instruments||'Unverified'],['Firmware (last established)',station.installed||'Unverified'],...(station.target?[['Firmware target / available release',station.target]]:[]),['Verification evidence',station.evidence||'No direct version report']];
 if(site().kind!=='gauge')fields.unshift(['Node ID','!'+state.node.toString(16)]);
 const dl=document.createElement('dl');dl.className='instrument-identity';
 for(const [label,v] of fields){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=v;dl.append(dt,dd);}
 const caption=document.createElement('p');caption.className='muted';caption.textContent='Inventory audited December 7, 2026 MST. Firmware target does not mean installed; normal telemetry is not a VERSION response.';
 if(heading)heading.insertAdjacentElement('afterend',dl);else root.prepend(dl);
 dl.insertAdjacentElement('afterend',caption);
}
function renderConditions(){
 const gauge=site().kind==='gauge',replacement=site().replacement===true, replacementRated=replacement&&configuredRating()?.active===true;
 const pack=state.node===1949224949;
 const cardOrder=pack?['flowCard','hoboStageCard','temperatureCard','phCard','stageCard','batteryCard']:['hoboStageCard','stageCard','temperatureCard','replacementDistanceCard','batteryCard','flowCard'];
 for(const card of $('readingCards').children){const rank=cardOrder.indexOf(card.id);card.style.order=(replacement||pack)?String(rank<0?cardOrder.length:rank):'';}
 $('hoboStageCard').querySelector('.reading-foot').textContent=replacement?'0.43 ft is equivalent to 5 cfs · field reference':'Independent pressure-based stage · HOBO MX2001';
 if(replacement&&!replacementRated&&state.metric==='flow')state.metric='ultrasonicStage';
 if($('replacementDistanceCard'))$('replacementDistanceCard').hidden=!replacement;
 if($('gaugeDailyCard'))$('gaugeDailyCard').hidden=!gauge;
 metrics.flow.label=gauge?'Published discharge':'Estimated discharge';
 if($('batteryCard'))$('batteryCard').hidden=publicMoab();
 if(publicMoab()&&!['temp','aht','humidity','pm1','pm25','pm10'].includes(state.metric))state.metric='temp';
 const station=site(),distanceOnly=station.kind==='distance',relay=station.kind==='relay',air=station.kind==='air',radioOnly=station.radioOnly===true,temperatureOnly=(relay||air)&&!radioOnly,groundwater=station.kind==='groundwater',mxOnly=station.mxOnly===true,water=state.node===1949224949?latestPackUltrasonic():latest('water_distance',plottedStage),hs=latest('mx2001',stage),troll=latest('rugged_troll',stage),level=groundwater?(hs||troll):mxOnly?hs:([1949224949,1695962694].includes(state.node)?water:(water||hs)),rated=latestRatedStage(),therm=groundwater?state.latest.find(r=>['mx2001','rugged_troll'].includes(r.telemetry_type)&&temp(r)!==null):moab()?latest('environment',hoboMoabTemp):state.node===647393146?(latest('mx2001',temp)||latest('environment',temp)):latest(temperatureOnly?'environment':'mx2001',temp),device=state.latest.find(r=>r.telemetry_type==='device'&&(battery(r)!==null||batteryVoltage(r)!==null));
  const stationTitle=$('stationTitle');stationTitle.textContent=station.name;const locationNote=$('packCreekLocation');if(locationNote){const locations={1949224949:'Near the confluence of Mill Creek',1252758033:'Power Dam',1668198402:'Highway 95',1695962694:'Highway 95',2004386937:'U18',2425602407:'Elk Ridge · 7,800 feet elevation'};locationNote.textContent=locations[state.node]||'';locationNote.hidden=!locationNote.textContent;}if(state.node===1252758033){const status=document.createElement('span');status.textContent=' (In development)';status.style.color='#d93636';stationTitle.append(status);}$('temperatureLabel').textContent=temperatureOnly?'Air temperature':state.node===647393146?'HOBO temperature':groundwater?'Groundwater temperature':state.node===1695962694?'HOBO MX2001 water temperature':'Water temperature';$('stageLabel').textContent=distanceOnly?'Sensor distance':groundwater?'Water depth above logger':mxOnly?'HOBO MX2001 stage':state.node===1695962694?'MB7388 ultrasonic stage':state.node===1949224949?'Flash Flood Sensor':station.sensor+' stage';$('hoboStageCard').querySelector('.eyebrow').textContent=state.node===1949224949?'Creek Stage Sensor':'HOBO MX2001 stage';
  if((state.node===1695962694||radioOnly||distanceOnly)&&state.metric==='temp')state.metric=radioOnly?'battery':'stage';
 const unavailableBadge=$('cc01StationUnavailable');if(unavailableBadge)unavailableBadge.hidden=state.node!==1695962694;
 $('readingCards').className='readings '+(temperatureOnly||radioOnly?'creek':station.flow?'':'creek')+(state.node===1695962694?' cottonwood':'');$('flowCard').hidden=!station.flow;$('stageCard').hidden=temperatureOnly||radioOnly;$('hoboStageCard').hidden=temperatureOnly||radioOnly||distanceOnly||groundwater||mxOnly||state.node===1695962694;$('temperatureCard').hidden=state.node===1695962694||radioOnly||distanceOnly;$('waterElevationCard').hidden=!groundwater;
 $('batteryPct').textContent=value(device?battery(device):null,0);$('batteryVoltage').textContent=value(device?batteryVoltage(device):null,3);$('batteryTime').textContent=device?'Observed '+date(device.observed_at):'No battery telemetry available';
 $('stage').textContent=state.node===1949224949&&stage(level)===null?'--':displayStage(level?plottedStage(level):null);$('hoboStageCurrent').textContent=displayStage(hs?stage(hs):null);$('flow').textContent=state.node===1949224949&&flow(rated)===null?'--':value(rated?flow(rated):null);$('temp').textContent=value(therm?temp(therm):null,1);$('waterElevation').textContent=displayStage(level?mathesonElevation(level):null);
 $('stageSource').textContent=distanceOnly?'Raw distance from the sensor to the target, not stream stage':groundwater?(level?sensorLabel(level):station.sensor)+' · measured feet of water above the logger':mxOnly?'HOBO MX2001 pressure-based stage · Display rounded to 0.01 ft':(level?.telemetry_type==='mx2001'?'HOBO MX2001 pressure-based stage':station.sensor+' ultrasonic water-level sensor')+' · Display rounded to 0.01 ft';
  $('temperatureSource').textContent=moab()?'HOBO MX2203 · BLE logger · °F':temperatureOnly?'Air-temperature telemetry · latest available observation':groundwater?(therm?sensorLabel(therm)+' · instrument-specific temperature':'No validated groundwater temperature'):'HOBO MX2001 · latest available observation';
 $('stageTime').textContent=level?(state.node===1949224949&&stage(level)===null?'Invalid ultrasonic stage · observed ':'Observed ')+date(level.observed_at)+transmissionDetail(level):groundwater?'No water-depth observation available':state.node===1949224949?'No ultrasonic observation available':distanceOnly?'No valid distance observation available':'No calibrated stage observation available';$('hoboStageTime').textContent=hs?'Observed '+date(hs.observed_at)+transmissionDetail(hs):'No HOBO stage observation available';
 $('waterElevationTime').textContent=level?'Observed '+date(level.observed_at)+transmissionDetail(level):'No groundwater observation available';
 $('flowTime').textContent=rated?(state.node===1949224949?(flow(rated)===null?'Discharge unavailable · HOBO packet ':'HOBO MX2001 stage · observed '):'Stage observed ')+date(rated.observed_at)+transmissionDetail(rated):(state.node===1949224949?'No HOBO MX2001 observation available':'No stage available for a discharge estimate');
  $('tempTime').textContent=therm?'Observed '+date(therm.observed_at)+transmissionDetail(therm):temperatureOnly?'Awaiting air-temperature readings':groundwater?'No groundwater-temperature observation available':'No HOBO water-temperature observation available';
  $('instrumentation').innerHTML=state.node===647393146?'<h3>Instrumentation</h3><dl><dt>Radio</dt><dd>Seeed XIAO nRF52840.</dd><dt>HOBO choices</dt><dd>Primary MX temperature logger or MX2001; secondary MX2501 pH when assigned. The radio supports two assigned logger slots, so three simultaneous independent loggers are not implied.</dd><dt>Data</dt><dd>Temperature, MX2001 stage, and MX2501 pH are shown only when received.</dd></dl>':state.node===1683604927?'<h3>Instrumentation</h3><dl><dt>Radio</dt><dd>Seeed XIAO nRF52840.</dd><dt>Logger</dt><dd>HOBO MX2001 for stage and temperature; MX2501 pH appears when reported.</dd><dt>History</dt><dd>Earlier Power Dam measurements are archived separately. No discharge rating is applied here.</dd></dl>':distanceOnly?'<h3>Instrumentation</h3><dl><dt>Ultrasonic sensor</dt><dd>DYP-A08 reports distance to the target, not calibrated water level or flow.</dd><dt>Radio</dt><dd>Battery voltage and estimated charge are shown when reported.</dd></dl>':moab()?'<h3>Instrumentation</h3><dl><dt>Air temperature</dt><dd>HOBO MX2203 BLE logger is the primary temperature source. AHT20 wired temperature is shown separately under AHT; existing correction retained.</dd><dt>Relative humidity</dt><dd>AHT20 wired to Heltec Hub; humidity in %.</dd><dt>Particulate matter</dt><dd>PMS5003 atmospheric PM1, PM2.5 and PM10 mass concentrations, in µg/m³.</dd><dt>Data path</dt><dd>Wired sensors → Heltec → Wi-Fi → database.</dd><dt>Temperature source change</dt><dd>Wired temperature includes a provisional offset where marked in the reading history. HOBO observations are unchanged and remain separately labeled.</dd></dl>':radioOnly?'<h3>Instrumentation</h3><dl><dt>Station role</dt><dd>Meshtastic relay radio.</dd><dt>Telemetry path</dt><dd>Device telemetry travels over the Meshtastic LoRa mesh to the internet gateway.</dd><dt>Measured parameters</dt><dd>Radio battery and mesh-route metadata when available.</dd></dl>':temperatureOnly?'<h3>Instrumentation</h3><dl><dt>Temperature sensor</dt><dd>'+station.sensor+'</dd><dt>Telemetry path</dt><dd>Sensor to field radio, then over the Meshtastic LoRa mesh to the internet gateway.</dd><dt>Measured parameters</dt><dd>Air temperature, radio battery, and mesh-route metadata when available.</dd></dl>':groundwater?'<h3>U18 well reference</h3><dl><dt>Station</dt><dd>USGS Matheson Wetlands Well U18</dd><dt>Rugged TROLL 100 sensing port</dt><dd>35.30 ft below top of casing.</dd><dt>HOBO MX2001 sensing port</dt><dd>18.25 ft below casing, installed Oct. 23, 2026 at 3:35 PM MDT. Earlier MX2001 telemetry is excluded from the U18 hydrograph because it predates the verified installation datum.</dd><dt>Installation field reading</dt><dd>12.09 ft of water above the MX2001 at 3:35 PM MDT, entered as a documented field observation, not an automatic radio transmission.</dd><dt>Field validation</dt><dd>Manual depth 6.15 ft; MX2001 implied 6.16 ft at 3:35 PM MDT (0.01 ft difference).</dd><dt>Top-of-casing reference elevation</dt><dd>3,968.52 ft; vertical datum not verified.</dd><dt>Land-surface elevation</dt><dd>3,966.78 ft; shown as the brown reference line on the elevation graph.</dd><dt>Observed water-level pattern</dt><dd>During the available record, groundwater elevation was highest in late winter and early spring, declined through summer into early fall, and began recovering in October.</dd><dt>Observed temperature pattern</dt><dd>Groundwater temperature stayed near 60–62 °F. It was warmest in winter and coolest in late spring to early summer, reflecting the delayed and muted subsurface response to seasonal air temperature.</dd><dt>Trend method</dt><dd>Water-surface elevation uses a 30-day least-squares trend through daily medians. Groundwater-temperature trends use only post-installation MX2001 observations and require at least 21 days of data; the instrument handoff is not counted as warming.</dd><dt>Temperature instrument change</dt><dd>Rugged TROLL 100 ended Oct. 23 at 11:00 AM MDT; MX2001 was installed at 3:35 PM MDT. Last TROLL temperature: 61.2 °F; first verified post-installation MX2001 temperature: 64.2 °F. The approximately 3 °F difference coincides with different instruments and sensing depths, not a verified abrupt warming event.</dd><dt>Record limitation</dt><dd>Historical TROLL data in this database begin Nov. 25, 2025. Earlier observations were not included in the imported logger record. Seasonal patterns are preliminary, not a long-term baseline.</dd><dt>Coordinates</dt><dd>38.59645009, −109.5736423</dd><dt>Calculation</dt><dd>Water-surface elevation uses each instrument’s measured sensing-port depth and the common top-of-casing elevation. The TROLL and MX2001 records are joined without an artificial offset.</dd></dl>':mxOnly?'<h3>Instrumentation</h3><dl><dt>Stage and water temperature</dt><dd>HOBO MX2001 pressure and temperature logger.</dd><dt>Location</dt><dd>Power Dam on Mill Creek.</dd><dt>Telemetry path</dt><dd>HOBO MX2001 to the field radio, then over the Meshtastic LoRa mesh to the internet gateway.</dd><dt>Discharge</dt><dd>Three-point power rating from HOBO MX2001 calibration points: 1.50 ft = 5.49 cfs, 1.62 ft = 7.5 cfs, and 2.55 ft = 47 cfs. Values outside the 1.50–2.55 ft calibration range are extrapolated.</dd></dl>':state.node===1695962694?'<h3>Instrumentation</h3><dl><dt>Stage sensor</dt><dd>MB7388 ultrasonic sensor; feet relative to the station datum.</dd><dt>Field rating points</dt><dd>0.85 ft = 6.6 cfs (Oct. 28, 2026, 3:30 PM MDT) and 7.8 ft = 4,000 cfs (Oct. 23, 2026, 12:09 PM MDT).</dd><dt>Rating status</dt><dd>Provisional two-point rating. It is fitted exactly to these field points; collect additional measurements before treating intermediate or extrapolated estimates as established.</dd><dt>Telemetry path</dt><dd>MB7388 to the field radio, then over the Meshtastic LoRa mesh to the internet gateway.</dd></dl>':'<h3>Instrumentation</h3><dl><dt>Ultrasonic stage</dt><dd>'+station.sensor+'; feet relative to the station datum.</dd><dt>Water temperature</dt><dd>HOBO MX2001; degrees Fahrenheit.</dd><dt>HOBO reference stage</dt><dd>'+ (hs?value(stage(hs))+' ft':'No observation available')+'</dd><dt>Reference observation time</dt><dd>'+(hs?date(hs.observed_at):'No observation available')+'</dd>'+(station.flow?'<dt>Discharge</dt><dd>Estimated from HOBO MX2001 stage only using the Pack Creek rating curve. Ultrasonic stage remains independent; no ultrasonic discharge substitution.</dd>':'<dt>Discharge</dt><dd>No rating curve established.</dd>')+'</dl>';
 if($('flowLabel'))$('flowLabel').textContent=mxOnly&&state.node===1252758033?'Estimated discharge · provisional':'Estimated discharge';
 $('ratingNote').textContent=mxOnly
   ?(rated?.discharge_rating_status?.startsWith('extrapolated')
     ?'Provisional 2-point estimate · extrapolated '+(rated.discharge_rating_status.endsWith('high')?'ABOVE':'BELOW')+' the observed 1.50–2.55 ft range. High uncertainty.'
     :'Three included calibration points · 1.50 ft = 5.49 cfs; 1.62 ft = 7.5 cfs; 2.55 ft = 47 cfs.')
   :(rated?.discharge_rating_status?.startsWith('extrapolated')
     ?'Rating estimate · extrapolated '+(rated.discharge_rating_status.endsWith('high')?'above':'below')+' the measured rating range.'
     :'Calculated from the station’s stage–discharge rating.');
 if(state.node===1949224949){$('ratingNote').textContent+=!rated?' No HOBO MX2001 packet available.':stage(rated)===null?' Latest HOBO stage invalid; discharge unavailable.':flow(rated)===null?' Latest HOBO stage has no discharge estimate.':' HOBO MX2001 only.';}
 const newest=state.latest[0];$('observationStatus').textContent=newest?'Latest observation · '+date(newest.observed_at):'No '+station.name+' measurements available';
 renderAirQuality();renderTrends();renderHoboFloodWarning();renderSensorDiagnostics();
  $('phCard').hidden=!phStation(state.node);
  $('phValue').textContent=value(state.phLatest?ph(state.phLatest):null,2);
  $('phTime').textContent=state.phError?'pH feed temporarily unavailable':state.phLatest?'Received '+date(state.phLatest.observed_at):'Awaiting first pH reading';
  document.querySelectorAll('[data-metric]').forEach(b=>{b.hidden=(publicMoab()&&b.dataset.metric==='battery')||((airMetrics.includes(b.dataset.metric)||b.dataset.metric==='aht')&&!moab())||(b.dataset.metric==='ph'&&!phStation(state.node))||(b.dataset.metric==='flow'&&!station.flow)||(b.dataset.metric==='stage'&&(temperatureOnly||radioOnly))||(b.dataset.metric==='temp'&&(state.node===1695962694||radioOnly||distanceOnly))||(b.dataset.metric==='elevation'&&!groundwater)||(['hoboStage','ultrasonicStage'].includes(b.dataset.metric)&&!replacement);b.setAttribute('aria-pressed',String(b.dataset.metric===state.metric));if(b.dataset.metric==='temp')b.textContent=temperatureOnly?'Air temperature':groundwater?'Groundwater temperature':'Water temperature';if(b.dataset.metric==='stage')b.textContent=distanceOnly?'Sensor distance':groundwater?'Water depth above logger':'Creek stage';});
  metrics.stage.label=distanceOnly?'Sensor distance':groundwater?'Water depth above logger':'Creek stage';metrics.temp.label=temperatureOnly?'Air temperature':groundwater?'Groundwater temperature':'Water temperature';
 const distanceButton=document.querySelector('[data-metric="distance"]');if(distanceButton)distanceButton.hidden=!replacement;
 const dailyButton=document.querySelector('[data-metric="daily"]');if(dailyButton)dailyButton.hidden=!gauge;
 if(gauge){
  const s=latest('state_gauge_stage',stage),f=latest('state_gauge_flow',flow),d=latest('state_gauge_daily',metrics.daily.convert);
  for(const id of ['batteryCard','temperatureCard','hoboStageCard','waterElevationCard','phCard'])if($(id))$(id).hidden=true;
  $('stageLabel').textContent='State gauge height';$('stage').textContent=displayStage(s?stage(s):null);
  $('stageSource').textContent='Published gauge height · Utah Division of Water Rights';
  $('stageTime').textContent=s?'Observed '+date(s.observed_at):'No state gauge height available';
  $('flowLabel').textContent='Published hourly discharge';$('flow').textContent=value(f?flow(f):null);
  $('flowTime').textContent=f?'Observed '+date(f.observed_at):'No state discharge available';
  $('ratingNote').textContent='Utah DWRi published discharge, not a local rating-curve estimate.';
  if($('gaugeDailyValue'))$('gaugeDailyValue').textContent=value(d?metrics.daily.convert(d):null);
  if($('gaugeDailyTime'))$('gaugeDailyTime').textContent=d?'Published for '+date(d.observed_at):'No daily mean available';
  setTrend('flowTrend',shortTrend('state_gauge_flow',flow,3,0.75,1.5,0.10,0.025),'cfs');
  $('instrumentation').innerHTML='<h3>External state gauge</h3><dl><dt>Source</dt><dd>Utah Division of Water Rights HydroServer · '+site().stateGaugeName+' · Station '+site().stateGaugeId+'.</dd><dt>Parameters</dt><dd>Published gauge height (ft), hourly discharge (cfs) and daily mean discharge (cfs). These are independent series; no local rating is applied.</dd><dt>Location label</dt><dd>'+site().name+' is the local display name. State source identity is retained.</dd><dt>Refresh</dt><dd>Latest source values and historical observations are retrieved on demand. Observation times are shown as published.</dd></dl>';
  document.querySelectorAll('[data-metric]').forEach(b=>{b.hidden=!['flow','stage','daily'].includes(b.dataset.metric);b.setAttribute('aria-pressed',String(b.dataset.metric===state.metric));if(b.dataset.metric==='stage')b.textContent='Gauge height';});
  metrics.stage.label='Gauge height';
 }
 if(replacement){
  const d=latest('water_distance',rawDistance),s=latest('water_distance',stage),f=latest('water_distance',flow);
  $('replacementDistance').textContent=displayStage(d?rawDistance(d):null);$('replacementDistanceTime').textContent=d?'Observed '+date(d.observed_at):'No post-reassignment distance observation';
  $('stageLabel').textContent='Calibrated stage (Flash Flood Sensor)';$('stage').textContent=displayStage(s?stage(s):null);$('stageTime').textContent=s?'Observed '+date(s.observed_at):'New stage datum not calibrated';$('stageSource').textContent='DYP-A08 · calibrated water level only';
  $('flowLabel').textContent='Discharge';$('flow').textContent=value(f?flow(f):null);$('flowTime').textContent=f?'Observed '+date(f.observed_at):'Awaiting new stage–discharge rating';$('ratingNote').textContent=replacementRated?'Replacement stage–discharge rating; historical rating is not applied.':'Replacement rating starts empty; historical rating is not applied.';
  $('hoboStageCard').hidden=false;$('hoboStageCard').querySelector('.eyebrow').textContent='Creek Stage';$('temperatureCard').hidden=false;$('temperatureLabel').textContent='Water Temperature';$('flowCard').hidden=!replacementRated;
  const ultrasonicTab=document.querySelector('[data-metric="ultrasonicStage"]');if(ultrasonicTab)ultrasonicTab.parentElement.prepend(ultrasonicTab);
  document.querySelectorAll('[data-metric]').forEach(b=>{b.hidden=!['flow','distance','battery','temp','hoboStage','ultrasonicStage'].includes(b.dataset.metric)||(b.dataset.metric==='flow'&&!replacementRated);b.setAttribute('aria-pressed',String(b.dataset.metric===state.metric));if(b.dataset.metric==='temp')b.textContent='Water Temperature';});
  $('instrumentation').innerHTML='<h3>Replacement station</h3><dl><dt>Radio</dt><dd>RAK4631 !636eb002, DYP-A08 ultrasonic and HOBO MX2001 stage / water temperature. Current logger readings shown only when received.</dd><dt>Datum and rating</dt><dd>New calibration required. Raw distance is not stage. No discharge until a new rating is established.</dd><dt>Original record</dt><dd>Original and replacement measurements are combined here. The old datum and rating apply only to the original record. Historical data are labeled by instrument and source node; no line joins the two installations.</dd></dl>';
 }
 if(state.node===1695962694){$('observationStatus').textContent='Historical archive · flood-damaged radio retired';$('instrumentation').insertAdjacentHTML('beforeend','<p>Original instrument and rating only. For the replacement, choose South Cottonwood.</p>');}
 if(state.node===647393146){const refs=state.ratingMeasurements.filter(p=>Number(p.node_num)===state.node&&p.included_in_rating!==false&&n(p.stage_ft)!==null&&n(p.observed_discharge_cfs??p.discharge_cfs)!==null);const ref=refs.at(-1);if(ref){$('stageSource').textContent+=' · Field rating reference: '+Number(ref.stage_ft).toFixed(2)+' ft = '+Number(ref.observed_discharge_cfs??ref.discharge_cfs).toFixed(1)+' cfs (not live discharge)';}}
 renderInstrumentIdentity(station);
 const summary=document.createElement('p');summary.className='station-location';summary.textContent=instrumentationSummary(station);$('instrumentation').querySelector('h3').insertAdjacentElement('afterend',summary);
}
function instrumentationSummary(station){return station.kind==='gauge'?station.detail+' · Independent state-operated gauge; no mesh radio':station.detail;}

function cvicCurveMarkup(){
 const W=650,H=265,L=48,R=20,T=12,B=35,x=h=>L+(h-.2)/.8*(W-L-R),y=q=>H-B-q/4*(H-B-T);
 const poly=p=>p.map(v=>x(v.h).toFixed(1)+','+y(v.q).toFixed(1)).join(' ');
 let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="CVIC stage-discharge comparison: published versus independent provisional rating" style="display:block;width:100%;max-width:760px">';
 for(let q=0;q<=4;q++)svg+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(q)+'" y2="'+y(q)+'" stroke="currentColor" opacity=".15"/><text x="'+(L-8)+'" y="'+(y(q)+4)+'" text-anchor="end" font-size="11" fill="currentColor">'+q+'</text>';
 for(let i=1;i<=5;i++){const h=i*.2;svg+='<text x="'+x(h)+'" y="'+(H-B+17)+'" text-anchor="middle" font-size="11" fill="currentColor">'+h.toFixed(1)+'</text>';}
 svg+='<polyline points="'+poly(CVIC_POINTS.slice().sort((a,b)=>a.h-b.h).map(p=>({h:p.h,q:p.published})))+'" stroke="#b87926" stroke-width="2" fill="none"/>';
 svg+='<polyline points="'+poly(CVIC_KNOTS)+'" stroke="#137f70" stroke-width="3" fill="none"/>';
 for(const p of CVIC_POINTS)svg+='<circle cx="'+x(p.h)+'" cy="'+y(p.q)+'" r="4" fill="'+(p.included?'#137f70':'none')+'" stroke="'+(p.included?'#137f70':'#b42318')+'" stroke-width="2"><title>'+p.date+' · '+p.h.toFixed(3)+' ft · '+p.q+' cfs'+(p.included?'':' · excluded from fit')+'</title></circle>';
 svg+='<text x="'+((L+W-R)/2)+'" y="'+(H-3)+'" text-anchor="middle" font-size="11" fill="currentColor">Gauge stage (ft)</text><text x="12" y="'+((T+H-B)/2)+'" transform="rotate(-90 12 '+((T+H-B)/2)+')" text-anchor="middle" font-size="11" fill="currentColor">Discharge (cfs)</text></svg>';
 const rows=CVIC_POINTS.map(p=>'<tr><td>'+p.date+'</td><td>'+p.h.toFixed(3)+'</td><td>'+p.q+'</td><td>'+p.published.toFixed(3)+'</td><td>'+value(cvicRating(p.h),3)+'</td><td title="'+htmlSafe(p.note)+'">'+(p.included?'Included':'Excluded · QA/QC')+(p.note?' · '+htmlSafe(p.note):'')+'</td></tr>').join('');
 return '<p><strong>'+CVIC_RATING_VERSION+'</strong> · Equal-weight monotone least-squares fit (isotonic regression), linear interpolation between fitted stage knots. No extrapolation outside 0.250–0.597 ft. 11 of 13 comparisons used; two changing-stage pairs retained for QA/QC but excluded. Apr 16, 2026 and 45 pre-archive records have no comparable state readings.</p><p style="font-size:.9rem"><span style="color:#137f70;font-weight:700">Teal line: local rating</span> · <span style="color:#b87926;font-weight:700">Amber line: published comparison</span> · Filled circles: included field Q · Open red circles: excluded field Q.</p>'+svg+'<div style="overflow-x:auto"><table class="measurement-table"><thead><tr><th>Date</th><th>Stage (ft)</th><th>Field Q (cfs)</th><th>State Q (cfs)</th><th>Local fit (cfs)</th><th>Fit status / notes</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>State discharge is preserved. Local estimates use state stage at each observation time, not state Q multiplied by a constant. Historic field methods and datum consistency are not fully verified. Dec 9 state Q is not time-matched.</p>';
}
function renderCvicRating(){
 const active=state.node===CVIC_NODE,flowCard=$('flowCard');
 let card=$('cvicCorrectedCard'),button=document.querySelector('[data-metric="corrected"]'),details=$('cvicRatingComparison');
 if(active&&!card&&flowCard){card=document.createElement('article');card.className='reading flow';card.id='cvicCorrectedCard';card.innerHTML='<p class="eyebrow">Corrected discharge · provisional</p><div class="number"><strong id="cvicCorrectedValue">—</strong><span>cfs</span></div><p id="cvicCorrectedTime" class="timestamp"></p><div id="cvicCorrectedNote" class="reading-foot"></div>';flowCard.insertAdjacentElement('afterend',card);}
 if(active&&!button){const anchor=document.querySelector('[data-metric="flow"]');if(anchor){button=document.createElement('button');button.type='button';button.dataset.metric='corrected';button.textContent='Corrected vs published';button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>{if(state.node!==CVIC_NODE)return;state.metric='corrected';document.querySelectorAll('[data-metric]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));renderChart();});anchor.insertAdjacentElement('afterend',button);}}
 if(active&&!details){const anchor=$('ratingPoints')||$('readingCards');if(anchor){details=document.createElement('details');details.id='cvicRatingComparison';details.style.margin='16px 0';details.style.padding='12px';details.style.border='1px solid currentColor';details.style.borderRadius='8px';details.innerHTML='<summary style="cursor:pointer;font-weight:700">Local rating curve and field comparisons (13)</summary>'+cvicCurveMarkup();anchor.insertAdjacentElement('afterend',details);}}
 if(card)card.hidden=!active;if(button){button.hidden=!active;button.setAttribute('aria-pressed',String(active&&state.metric==='corrected'));}if(details)details.hidden=!active;
 if(!active||!card)return;
 const row=latest('state_gauge_stage',stage),h=row?stage(row):null,q=cvicRating(h);
 $('cvicCorrectedValue').textContent=value(q,2);
 $('cvicCorrectedTime').textContent=row?'Stage observed '+date(row.observed_at)+' · '+h.toFixed(3)+' ft':'No state stage available';
 $('cvicCorrectedNote').textContent=CVIC_RATING_VERSION+' · '+(h===null?'Awaiting stage':q===null?'Outside calibrated range; no estimate':'11-point field fit · 0.250–0.597 ft · not an official state rating');
}

function selectStation(){
 if(state.metric==='corrected'&&state.node!==CVIC_NODE)state.metric=site().flow?'flow':'stage';
 syncGaugeControls();
 if(site().replacement&&!['flow','distance','battery','temp','hoboStage','ultrasonicStage'].includes(state.metric))state.metric='ultrasonicStage';
 if(!site().replacement&&['distance','hoboStage','ultrasonicStage'].includes(state.metric))state.metric=site().flow?'flow':site().radioOnly?'battery':['relay','air'].includes(site().kind)?'temp':'stage';
 if(site().kind==='gauge'&&!['flow','stage','daily','corrected'].includes(state.metric))state.metric='flow';
 if(site().kind!=='gauge'&&state.metric==='daily')state.metric=site().flow?'flow':site().radioOnly?'battery':['relay','air'].includes(site().kind)?'temp':'stage';
 if((airMetrics.includes(state.metric)||state.metric==='aht')&&!moab())state.metric=['relay','air'].includes(site().kind)?'temp':site().kind==='groundwater'?'elevation':site().flow?'flow':'stage';
 if(state.metric==='ph'&&!phStation(state.node))state.metric=site().radioOnly?'battery':['relay','air'].includes(site().kind)?'temp':site().kind==='groundwater'?'elevation':site().flow?'flow':'stage';
 ensureMeasurementMarkup();
 state.readings=state.allReadings.filter(r=>Number(r.node_num)===state.node);state.latest=state.allLatest.filter(r=>Number(r.node_num)===state.node);state.recent=state.allRecent.filter(r=>Number(r.node_num)===state.node);state.measurementPage=0;
 if(['relay','air'].includes(site().kind)&&['flow','stage','elevation'].includes(state.metric))state.metric='temp';else if(state.metric==='elevation'&&site().kind!=='groundwater')state.metric=site().flow?'flow':'stage';else if(site().kind==='groundwater'&&['flow','stage'].includes(state.metric))state.metric='elevation';else if(state.metric==='flow'&&!site().flow)state.metric='stage';
 renderConditions();renderCvicRating();renderChart();showRatingEquation();renderRatingMeasurements();renderRows();renderRoutes();
}
function series(){
 const m=metrics[state.metric];
 if(state.node===CVIC_NODE&&state.metric==='corrected'){const points=convert=>state.readings.filter(r=>convert(r)!==null).map(r=>({x:Date.parse(r.observed_at),y:convert(r),r})).sort((a,b)=>a.x-b.x);return [{type:'state_gauge_flow',color:'#b87926',points:points(flow)},{type:'cvic_corrected',color:'#137f70',points:points(cvicCorrected)}];}
 if(site().replacement){const groups=state.metric==='hoboStage'?[[true,'mx2001','#65759b'],[false,'mx2001',m.color]]:state.metric==='ultrasonicStage'?[[true,'water_distance','#b47b4e'],[false,'water_distance',m.color]]:state.metric==='flow'?[[true,'water_distance','#b47b4e'],[true,'mx2001','#65759b'],[false,'water_distance',m.color]]:state.metric==='temp'?[[true,'mx2001','#b47b4e'],[false,'mx2001',m.color]]:state.metric==='battery'?[[true,'device','#b47b4e'],[false,'device',m.color]]:[[true,'water_distance','#b47b4e'],[false,'water_distance',m.color]];return groups.map(([old,type,color])=>({type,color,points:state.readings.filter(r=>oldCottonwood(r)===old&&r.telemetry_type===type&&m.convert(r)!==null).map(r=>({x:Date.parse(r.observed_at),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}));}
 if(site().kind==='gauge')return [{type:'state_gauge',color:m.color,points:state.readings.filter(r=>m.convert(r)!==null).map(r=>({x:Date.parse(r.observed_at),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}];
 if(moab()&&(airMetrics.includes(state.metric)||['temp','aht'].includes(state.metric))){const convert=state.metric==='temp'?hoboMoabTemp:m.convert;const type=state.metric==='temp'?'environment':'air_quality';return [{type,color:m.color,points:state.readings.filter(r=>r.telemetry_type===type&&convert(r)!==null).map(r=>({x:Date.parse(r.observed_at),y:convert(r),r})).sort((a,b)=>a.x-b.x)}]};
 if(state.node===647393146&&state.metric==='temp')return ['environment','mx2001'].map(type=>({type,color:type==='environment'?'#999999':m.color,points:state.readings.filter(r=>r.telemetry_type===type&&m.convert(r)!==null).map(r=>({x:Date.parse(r.observed_at),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}));
 if(state.metric==='ph')return [{type:'mx2501',color:m.color,points:state.phReadings.filter(r=>ph(r)!==null).map(r=>({x:Date.parse(r.observed_at),y:ph(r),r})).sort((a,b)=>a.x-b.x)}];
 if(site().kind==='groundwater'&&state.metric==='temp')return ['rugged_troll','mx2001'].map(type=>({type,color:type==='rugged_troll'?'#486a8a':'#b26738',points:state.readings.filter(r=>r.telemetry_type===type&&m.convert(r)!==null&&(type!=='mx2001'||Date.parse(r.observed_at)>=MATHESON_MX_FINAL_INSTALLED_AT)).map(r=>({x:Date.parse(r.observed_at),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}));
 if(site().kind==='groundwater'&&state.metric==='elevation')return [{type:'groundwater_handoff',color:m.color,points:state.readings.filter(r=>['rugged_troll','mx2001'].includes(r.telemetry_type)&&m.convert(r)!==null).map(r=>({x:new Date(r.observed_at).getTime(),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}];
 if((site().mxOnly&&['stage','flow'].includes(state.metric))||(state.node===1949224949&&state.metric==='flow'))return [{type:'mx2001',color:m.color,points:state.readings.filter(r=>r.telemetry_type==='mx2001'&&m.convert(r)!==null).map(r=>({x:new Date(r.observed_at).getTime(),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}];
 return (state.metric==='stage'?(site().kind==='groundwater'?['rugged_troll','mx2001']:['water_distance','mx2001']):[state.metric==='battery'?'device':state.metric==='temp'?(['relay','air'].includes(site().kind)?['environment']:(site().kind==='groundwater'?['rugged_troll','mx2001']:['mx2001'])):['water_distance']]).flat().map(type=>({type,color:type==='mx2001'&&state.metric==='stage'&&site().kind!=='groundwater'?'#b47b4e':m.color,points:state.readings.filter(r=>r.telemetry_type===type&&m.convert(r)!==null).map(r=>({x:new Date(r.observed_at).getTime(),y:m.convert(r),r})).sort((a,b)=>a.x-b.x)}));
}
// Only Matheson U18's HOBO MX2001 logs every three hours. Allow 30 minutes
// for ordinary timestamp drift; a missed three-hour cycle still shows as a gap.
// The TROLL-to-HOBO instrument change is handled separately and remains dashed.
const MATHESON_MX_GAP_TOLERANCE_HOURS=3.5;
const chartGapThresholdHours=(nodeNum,previous,current,standardHours)=>nodeNum===2004386937&&previous?.r?.telemetry_type==='mx2001'&&current?.r?.telemetry_type==='mx2001'?Math.max(standardHours,MATHESON_MX_GAP_TOLERANCE_HOURS):standardHours;
function renderChart(){
 if(site().kind==='gauge'&&!gaugeBounds){$('sampleCount').textContent='Awaiting timeframe';$('chart').innerHTML='<div class="empty">Choose a timeframe and click Load Graph to view historical data.</div>';$('chartReadout').textContent='No historical data requested.';return;}
 const m=metrics[state.metric],data=series(),pts=data.flatMap(s=>s.points);$('sampleCount').textContent=pts.length+' observation'+(pts.length===1?'':'s')+' · '+(site().kind==='gauge'&&gaugeBounds?'requested timeframe':state.hours===SINCE_INCEPTION_HOURS?'since inception':state.hours===2160?'90 days':state.hours<=24?state.hours+' hours':state.hours/24+' days')+(state.metric==='ph'?(state.phTruncated?' · latest 20,000 observations':''):(state.sampleIntervalHours?' · sampled every '+state.sampleIntervalHours+'h':''));
 const handoffNote=$('mathesonInstrumentNote'),handoffRelevant=site().kind==='groundwater'&&['temp','elevation'].includes(state.metric);
 if(handoffNote){
  handoffNote.hidden=!handoffRelevant;
  if(handoffRelevant)handoffNote.textContent=state.metric==='temp'
   ?'Instrument change · Oct 23, 2026 at 3:35 PM MDT: Rugged TROLL 100 → HOBO MX2001. Last TROLL temperature: 61.2 °F; first verified post-installation MX2001 temperature: 64.2 °F. Different sensors and depths (35.30 vs 18.25 ft below casing) mean the ~3 °F step is not evidence of sudden groundwater warming. Temperature series are separate; trend calculations never cross this change.'
   :'Instrument change · Oct 23, 2026 at 3:35 PM MDT: Rugged TROLL 100 → HOBO MX2001. Each water-level reading uses the correct sensing-port depth (35.30 ft TROLL; 18.25 ft MX2001) for the shared top-of-casing elevation calculation. The chart marks the sensor change.';
 }
 $('chartLegend').textContent=state.metric==='ph'?'HOBO MX2501 · pH · gateway receipt time':state.metric==='elevation'?'Water-surface elevation · joined TROLL + MX2001 record · brown line is land surface at 3,966.78 ft':state.metric==='battery'?'Battery percentage · device telemetry':state.metric==='stage'?(site().kind==='distance'?'DYP-A08 · raw distance, not stream stage':site().kind==='groundwater'?'Water above each logger · shown separately because instrument depths differ':site().mxOnly?'HOBO MX2001 pressure-based stage':site().sensor+' stage (teal) · HOBO MX2001 stage (clay)'):state.metric==='flow'?(site().mxOnly?'Provisional discharge estimate · HOBO MX2001 stage (2-point linear model)':'Estimated discharge · '+(state.node===1949224949?'HOBO MX2001':site().sensor)+' stage'):(['relay','air'].includes(site().kind)?'Air temperature · '+site().name:site().kind==='groundwater'?'Groundwater temperature · TROLL 100 (blue) | MX2001 (orange) · independent records':'Water temperature · HOBO MX2001');
 if(site().replacement)$('chartLegend').textContent=({hoboStage:'MX2001 stage (ft): original (blue-gray), replacement (clay). Independent installation datums.',ultrasonicStage:'Calibrated ultrasonic stage (ft): original MB7388 (brown), replacement DYP-A08 (teal). Raw distance excluded.',flow:'Rated discharge: original rating V2 and replacement rating kept separate.',distance:'Raw sensor-to-water distance (ft): original (brown), replacement (blue). Not stage.',temp:'MX2001 water temperature (°F): original (brown), replacement (clay).',battery:'Battery charge: original (brown), replacement (blue-gray).'}[state.metric]||'')+' No connecting line across instruments or installations.';
 if(site().kind==='gauge')$('chartLegend').textContent=(state.metric==='stage'?'Published gauge height':state.metric==='daily'?'Published daily mean discharge':'Published hourly discharge')+' · Utah DWRi HydroServer';
 if(state.node===CVIC_NODE&&state.metric==='corrected')$('chartLegend').textContent='Teal: provisional local rating V1, based on stage (0.250–0.597 ft); amber: original published hourly discharge. Local gaps include out-of-range stages; no local extrapolation.';
 const gapHours=site().kind==='gauge'&&state.metric==='daily'?30:state.metric==='ph'?3:site().kind==='groundwater'&&state.sampleIntervalHours===3?3:state.sampleIntervalHours?Math.max(3,2*state.sampleIntervalHours):3;
 $('gapLegend').innerHTML='<i aria-hidden="true"></i> Dashed amber: gaps over '+gapHours+'h'+(site().kind==='groundwater'&&gapHours<MATHESON_MX_GAP_TOLERANCE_HOURS?' (Matheson MX2001: over 3.5h)':'')+(site().kind==='groundwater'&&state.metric==='temp'?'; independent sensor histories, no connecting line':site().kind==='groundwater'?'; TROLL-to-HOBO transition':'')+' · unmeasured intervals';
 $('chartReadout').textContent='Select an observation to view its time and value.';
 if(state.metric==='ph'&&state.phError){$('chart').innerHTML='<div class="empty">pH feed temporarily unavailable. Refresh to retry.</div>';return;}
 const hoboOutage=['hoboStage','temp'].includes(state.metric),outageStart=Date.parse(hoboOutage?'2026-10-22T02:42:34Z':'2026-11-01T22:32:38Z'),outageEnd=Date.parse(hoboOutage?'2026-12-09T00:04:44Z':'2026-12-08T22:28:43Z');
 const outageLabel=hoboOutage?'MX2001 offline / station subsequently destroyed by flood':'Sensor offline / station destroyed by flood',outageDates=hoboOutage?'Oct 21 evening – Dec 8, 2026 (MT)':'Nov 1 – Dec 8, 2026';
 if(!pts.length){const outage=site().replacement&&Date.now()-state.hours*3600000<outageEnd&&Date.now()>outageStart;$('chart').innerHTML='<div class="empty">No '+m.label.toLowerCase()+' observations in this period. Try a longer time range.'+(outage?'<p style="background:#f3e5d4;color:#754719;padding:12px">'+outageLabel+' · '+outageDates+'</p>':'')+'</div>';return;}
 const end=site().kind==='gauge'&&gaugeBounds?gaugeBounds.end:Date.now(),start=site().kind==='gauge'&&gaugeBounds?gaugeBounds.start:state.hours===SINCE_INCEPTION_HOURS?Math.min(...pts.map(p=>p.x),end-60000):end-state.hours*3600000;
 const floodGap=site().replacement&&start<outageEnd&&end>outageStart;
 if(floodGap)$('chartLegend').textContent+=' · Shaded band: '+outageLabel+' ('+outageDates+').';
 const firmwareEvents=state.node===1949224949&&['stage','flow'].includes(state.metric)?PACK_FIRMWARE_EVENTS.filter(e=>e.time>=start&&e.time<=end):[];
 const W=1100,H=300,L=65,R=22,T=firmwareEvents.length?53+(firmwareEvents.length-1)*33:20,B=42;
 if(moab()&&airMetrics.includes(state.metric))$('chartLegend').textContent=metrics[state.metric].label+' · '+(state.metric==='humidity'?'AHT20':'PMS5003 atmospheric mass concentration')+' · wired';
 if(moab()&&state.metric==='temp')$('chartLegend').textContent='HOBO MX2203 air temperature · BLE logger only';
 if(moab()&&state.metric==='aht')$('chartLegend').textContent='AHT20 wired air temperature · existing provisional correction retained';
 if(firmwareEvents.length)$('chartLegend').textContent+=' · Purple dashed vertical lines: '+firmwareEvents.map(e=>e.label+' · '+e.stamp).join('; ');
 const vals=pts.map(p=>p.y);if(state.metric==='elevation')vals.push(MATHESON_LAND_SURFACE_ELEVATION_FT);const lo=Math.min(...vals),hi=Math.max(...vals),pad=Math.max((hi-lo)*.15,m.unit==='cfs'?.5:(m.unit==='ft'||m.unit==='pH')?.05:.5),min=m.unit==='%'?Math.max(0,lo-pad):m.unit==='cfs'?Math.max(0,lo-pad):lo-pad,max=m.unit==='%'?Math.min(100,hi+pad):hi+pad;
 const x=v=>L+(v-start)/(end-start)*(W-L-R),y=v=>T+(max-v)/(max-min)*(H-T-B);
 let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+site().name+' '+m.label+' in '+m.unit+'"><text class="axis-label" x="'+L+'" y="12">'+m.unit+'</text>';
 for(let i=0;i<=4;i++){const v=max-i*(max-min)/4,yy=y(v);svg+='<line class="grid-line" x1="'+L+'" x2="'+(W-R)+'" y1="'+yy+'" y2="'+yy+'"/><text class="axis-label" x="'+(L-9)+'" y="'+(yy+4)+'" text-anchor="end">'+v.toFixed(m.decimals)+'</text>';}
 for(let i=0;i<=4;i++){const xx=L+i*(W-L-R)/4;svg+='<text class="axis-label" x="'+xx+'" y="'+(H-10)+'" text-anchor="'+(i===0?'start':i===4?'end':'middle')+'">'+shortDate(start+i*(end-start)/4)+'</text>';}
 if(floodGap){const left=x(Math.max(start,outageStart)),right=x(Math.min(end,outageEnd)),width=right-left,mid=(left+right)/2;svg+='<rect x="'+left.toFixed(2)+'" y="'+T+'" width="'+width.toFixed(2)+'" height="'+(H-B-T)+'" fill="#d9a76d" fill-opacity="0.24" stroke="#a76e33" stroke-dasharray="5 4"><title>'+outageLabel+' · '+outageDates+'</title></rect>';if(width>=180){svg+='<text x="'+mid.toFixed(2)+'" y="'+(T+20)+'" text-anchor="middle" fill="#754719" font-size="12" font-weight="700">'+(hoboOutage?'MX2001 offline / flood outage':outageLabel)+'</text><text x="'+mid.toFixed(2)+'" y="'+(T+36)+'" text-anchor="middle" fill="#754719" font-size="11">'+outageDates+'</text>';} }
 firmwareEvents.forEach((event,index)=>{
  const fx=x(event.time).toFixed(2),leftSide=Number(fx)>W-300,labelX=Number(fx)+(leftSide?-9:9),anchor=leftSide?'end':'start',top=27+index*33;
  svg+='<line class="pack-firmware-marker" x1="'+fx+'" x2="'+fx+'" y1="'+(top+19)+'" y2="'+(H-B)+'" stroke="#7953a5" stroke-width="2" stroke-dasharray="6 5"><title>Pack Creek '+event.label+' · '+event.stamp+'</title></line>';
  svg+='<text x="'+labelX.toFixed(2)+'" y="'+top+'" text-anchor="'+anchor+'" fill="#7953a5" font-size="14" font-weight="700">'+event.label+'</text>';
  svg+='<text x="'+labelX.toFixed(2)+'" y="'+(top+16)+'" text-anchor="'+anchor+'" fill="#7953a5" font-size="12">'+event.stamp+'</text>';
 });
 if(handoffRelevant&&MATHESON_MX_FINAL_INSTALLED_AT>=start&&MATHESON_MX_FINAL_INSTALLED_AT<=end){
  const hx=x(MATHESON_MX_FINAL_INSTALLED_AT),leftSide=hx>W-290,labelX=leftSide?hx-9:hx+9,anchor=leftSide?'end':'start';
  svg+='<line class="instrument-handoff-marker" x1="'+hx.toFixed(2)+'" x2="'+hx.toFixed(2)+'" y1="'+T+'" y2="'+(H-B)+'"><title>Instrument change: Rugged TROLL 100 to HOBO MX2001, Oct 23 2026 at 3:35 PM MDT</title></line>';
  svg+='<text class="instrument-handoff-label" x="'+labelX.toFixed(2)+'" y="32" text-anchor="'+anchor+'">TROLL → MX2001</text>';
  svg+='<text class="instrument-handoff-subtitle" x="'+labelX.toFixed(2)+'" y="47" text-anchor="'+anchor+'">Oct 23 · 3:35 PM MDT</text>';
 }
 if(state.metric==='elevation'){
   const landY=y(MATHESON_LAND_SURFACE_ELEVATION_FT);
   svg+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+landY+'" y2="'+landY+'" stroke="#7b4f2c" stroke-width="2"/><text x="'+(W-R-5)+'" y="'+(landY-6)+'" text-anchor="end" fill="#7b4f2c" font-size="13" font-weight="700">Land surface · 3,966.78 ft</text>';
 }

 data.forEach((s,si)=>{
   let measured='',segs=[],current=[],gaps=[];
   const point=p=>x(p.x).toFixed(2)+','+y(p.y).toFixed(2);
   for(let i=0;i<s.points.length;i++){
     const p=s.points[i],prev=s.points[i-1];
     if(i>0&&(p.x-prev.x>(s.type==='cvic_corrected'?1.1:chartGapThresholdHours(state.node,prev,p,gapHours))*3600000||(s.type==='groundwater_handoff'&&prev.r.telemetry_type!==p.r.telemetry_type))){
       if(current.length)segs.push(current);
       current=[p];gaps.push([prev,p]);
     }else current.push(p);
   }
   if(current.length)segs.push(current);
   for(const segment of segs){
     if(segment.length<2)continue;
     measured='M'+segment.map(point).join(' L');
     svg+='<path class="chart-line" stroke="'+s.color+'" d="'+measured+'"/>';
   }
   for(const [a,b] of gaps){
     if(s.type==='cvic_corrected')continue;
     svg+='<path class="chart-gap" d="M'+point(a)+' L'+point(b)+'" aria-label="Interpolated gap; no measurements between these times"><title>Missing observations · dashed interpolation, not measured values</title></path>';
   }
   s.points.forEach((p,i)=>{
     const label=date(p.r.observed_at)+' · '+p.y.toFixed(m.decimals)+' '+m.unit+' · '+(s.type==='cvic_corrected'?'Provisional local stage-discharge rating V1':sensorLabel(p.r))+transmissionDetail(p.r)+(state.metric==='flow'&&p.r.discharge_rating_status?.startsWith('extrapolated')?' · extrapolated':'');
     svg+='<circle class="chart-dot" cx="'+x(p.x).toFixed(2)+'" cy="'+y(p.y).toFixed(2)+'" r="3.5" fill="'+s.color+'" tabindex="0" data-series="'+si+'" data-point="'+i+'" aria-label="'+htmlSafe(label)+'"><title>'+htmlSafe(label)+'</title></circle>';
   });
 });
 $('chart').innerHTML=svg+'</svg>';
 $('chart').querySelectorAll('.chart-dot').forEach(dot=>{const show=()=>{$('chartReadout').textContent=dot.getAttribute('aria-label');};dot.addEventListener('pointerenter',show);dot.addEventListener('focus',show);dot.addEventListener('click',show);});
}
const phTemperature=r=>r.telemetry_type==='mx2501'&&n(r.metrics?.temperature_c??r.temperature_c)!==null?n(r.metrics?.temperature_c??r.temperature_c)*9/5+32:null;
const phElectrode=r=>r.telemetry_type==='mx2501'?n(r.metrics?.electrode_mv):null;
function recentColumns(){
 const phColumns=phStation(state.node)?[
  {label:'pH',cell:r=>r.telemetry_type==='mx2501'?value(ph(r),2):'—',cls:'measurement-value'},
  {label:'MX2501 water · °F',cell:r=>value(phTemperature(r),1),cls:'measurement-value'},
  {label:'Electrode · mV',cell:r=>value(phElectrode(r),2),cls:'measurement-value'}
 ]:[];
 const batteryColumns=[
  {label:'Battery · %',cell:r=>r.telemetry_type==='device'?value(battery(r),0):'—',cls:'measurement-value'},
  {label:'Battery · V',cell:r=>r.telemetry_type==='device'?value(batteryVoltage(r),3):'—',cls:'measurement-value'}
 ];
 const common=[
  {label:'Observed · MT',cell:r=>date(r.observed_at),cls:'measurement-time'},
  {label:'Sensor',cell:r=>sensorLabel(r),cls:'measurement-sensor'},
  {label:'Source',cell:r=>transmissionLabel(r),cls:'measurement-source'}
 ];
 if(site().replacement)return [...common,{label:'Installation',cell:r=>oldCottonwood(r)?'Original · !65165646':'Replacement · !636eb002',cls:'measurement-source'},{label:'Sensor distance · ft',cell:r=>value(rawDistance(r)),cls:'measurement-value'},{label:'Calibrated stage · ft',cell:r=>value(stage(r)),cls:'measurement-value'},{label:'Discharge · cfs',cell:r=>value(flow(r)),cls:'measurement-value'},{label:'Rating version',cell:r=>r.rating_curve_version??'—',cls:'measurement-source'},{label:'Water temp · °F',cell:r=>value(temp(r),1),cls:'measurement-value'},...batteryColumns];
 if(site().kind==='gauge')return [...common,{label:'Gauge height · ft',cell:r=>value(stage(r)),cls:'measurement-value'},{label:'Hourly discharge · cfs',cell:r=>value(flow(r)),cls:'measurement-value'},...(state.node===CVIC_NODE?[{label:'Local corrected Q · cfs',cell:r=>value(cvicCorrected(r)),cls:'measurement-value'}]:[]),{label:'Daily mean · cfs',cell:r=>value(metrics.daily.convert(r)),cls:'measurement-value'}];
 if(moab())return [...common,{label:'HOBO air temp · °F',cell:r=>value(hoboMoabTemp(r),1),cls:'measurement-value'},{label:'AHT temp · °F',cell:r=>value(ahtTemp(r),1),cls:'measurement-value'},...airMetrics.map(key=>({label:metrics[key].label+' · '+metrics[key].unit,cell:r=>value(metrics[key].convert(r),metrics[key].decimals),cls:'measurement-value'})),...batteryColumns];
 if(state.node===1695962694)return [
  ...common,
  {label:'MB7388 stage · ft',cell:r=>r.telemetry_type==='water_distance'?displayStage(stage(r)):'—',cls:'measurement-value'},
  {label:'HOBO stage · ft',cell:r=>r.telemetry_type==='mx2001'?displayStage(stage(r)):'—',cls:'measurement-value'},
  {label:'HOBO water · °F',cell:r=>r.telemetry_type==='mx2001'?value(temp(r),1):'—',cls:'measurement-value'},
  ...batteryColumns
 ];
 if(site().kind==='groundwater')return [
  ...common,
  {label:'Water above logger · ft',cell:r=>['rugged_troll','mx2001'].includes(r.telemetry_type)?displayStage(stage(r)):'—',cls:'measurement-value'},
  {label:'Water elevation · ft',cell:r=>['rugged_troll','mx2001'].includes(r.telemetry_type)?displayStage(mathesonElevation(r)):'—',cls:'measurement-value'},
  {label:'Groundwater · °F',cell:r=>['rugged_troll','mx2001'].includes(r.telemetry_type)?value(temp(r),1):'—',cls:'measurement-value'},
  ...batteryColumns
 ];
 if(site().radioOnly)return [...common,...batteryColumns];
 if(site().kind==='distance')return [...common,{label:'Sensor distance · ft',cell:r=>displayStage(rawDistance(r)),cls:'measurement-value'},...batteryColumns];
 if(['relay','air'].includes(site().kind))return [
  ...common,
  {label:'Air temp · °F',cell:r=>value(temp(r),1),cls:'measurement-value'},
  ...batteryColumns
 ];
 if(site().mxOnly)return [
  ...common,
  {label:'HOBO stage · ft',cell:r=>r.telemetry_type==='mx2001'?displayStage(stage(r)):'—',cls:'measurement-value'},
  {label:'Est. flow · cfs',cell:r=>r.telemetry_type==='mx2001'?value(flow(r))+(r.discharge_rating_status?.startsWith('extrapolated')?'*':''):'—',cls:'measurement-value'},
  {label:'HOBO water · °F',cell:r=>r.telemetry_type==='mx2001'?value(temp(r),1):'—',cls:'measurement-value'},
  ...phColumns,...batteryColumns
 ];
 return [
  ...common,
  {label:site().sensor+' stage · ft',cell:r=>r.telemetry_type==='water_distance'?displayStage(stage(r)):'—',cls:'measurement-value'},
  {label:'HOBO stage · ft',cell:r=>r.telemetry_type==='mx2001'?displayStage(stage(r)):'—',cls:'measurement-value'},
  {label:'Flow · cfs',cell:r=>r.telemetry_type===(state.node===1949224949?'mx2001':'water_distance')?value(flow(r))+(flow(r)!==null&&r.discharge_rating_status?.startsWith('extrapolated')?'*':''):'—',cls:'measurement-value'},
  {label:'HOBO water · °F',cell:r=>r.telemetry_type==='mx2001'?value(temp(r),1):'—',cls:'measurement-value'},
  ...phColumns,...batteryColumns
 ];
}
function renderRows(){
 const columns=recentColumns();
 $('measurementHead').innerHTML=columns.map(col=>'<th scope="col">'+htmlSafe(col.label)+'</th>').join('');
 const observed=state.readings.filter(r=>r.telemetry_type!=='device'||battery(r)!==null||batteryVoltage(r)!==null);
 const pageCount=Math.max(1,Math.ceil(observed.length/state.measurementPageSize));
 state.measurementPage=Math.min(Math.max(0,state.measurementPage),pageCount-1);
 const start=state.measurementPage*state.measurementPageSize;
 const pageRows=observed.slice(start,start+state.measurementPageSize);
 $('rows').innerHTML=pageRows.map(r=>'<tr>'+columns.map(col=>'<td class="'+col.cls+'">'+htmlSafe(col.cell(r))+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="'+columns.length+'">No observations in the selected period.</td></tr>';
 const pager=$('measurementPagination'),prev=$('measurementPrev'),next=$('measurementNext'),status=$('measurementPageStatus');
 if(pager)pager.hidden=observed.length<=state.measurementPageSize;
 if(prev)prev.disabled=state.measurementPage===0;
 if(next)next.disabled=state.measurementPage>=pageCount-1;
 if(status)status.textContent='Page '+(state.measurementPage+1)+' of '+pageCount+' · '+observed.length+' measurements';
 $('export').disabled=!state.readings.length;$('export').textContent=state.sampleIntervalHours?'Download sampled CSV ↓':'Download CSV ↓';
 $('samplingNotice').textContent=state.sampleIntervalHours?' · Long-range CSV includes sampled chart observations only.':'';
}
let gaugeChoice='24',gaugeBounds=null,gaugeQuery=null;
function syncGaugeControls(){const show=site().kind==='gauge';$('gaugeHistoryControls').hidden=!show;const regular=document.querySelector('#record .range');if(regular){regular.hidden=show;regular.style.display=show?'none':''}}
function selectGaugePeriod(v){gaugeChoice=v;$('gaugeDates').hidden=v!=='custom';document.querySelectorAll('[data-gauge-period]').forEach(b=>{const on=b.dataset.gaugePeriod===v;b.setAttribute('aria-pressed',String(on));b.style.background=on?'#875015':'#fff';b.style.color=on?'#fff':'#44290d'});$('gaugeStatus').textContent='Click Load Graph or press Enter to apply the selected period.'}
const fmtGaugeDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'});function gaugeDay(t){const a=fmtGaugeDay.formatToParts(t),v=k=>a.find(x=>x.type===k).value;return v('year')+'-'+v('month')+'-'+v('day')}
$('gaugeStart').value=gaugeDay(Date.now()-7*86400000);$('gaugeEnd').value=gaugeDay(Date.now());
document.querySelectorAll('[data-gauge-period]').forEach(b=>b.addEventListener('click',()=>selectGaugePeriod(b.dataset.gaugePeriod)));
$('gaugeLoad').addEventListener('click',()=>{if(state.busy||site().kind!=='gauge')return;let q='&gauge=history';if(gaugeChoice==='custom'){const a=$('gaugeStart').value,b=$('gaugeEnd').value;if(!a||!b||a>b||Date.parse(b)-Date.parse(a)>366*86400000){$('gaugeStatus').textContent='Choose a valid date range up to one year.';return}q+='&start='+encodeURIComponent(a)+'&end='+encodeURIComponent(b)}else{state.hours=Number(gaugeChoice);q+='&hours='+gaugeChoice}gaugeQuery=q;load()});
$('gaugeHistoryControls').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id!=='gaugeLoad'){e.preventDefault();$('gaugeLoad').click()}});
async function load(){
 if(state.busy)return;state.busy=true;const gauge=site().kind==='gauge';syncGaugeControls();$('stationSelect').disabled=true;$('gaugeLoad').disabled=true;if(gauge&&gaugeQuery)$('gaugeStatus').textContent='Retrieving observations from Utah Water Rights…';$('refresh').disabled=true;$('refresh').textContent='↻ Loading…';$('error').hidden=true;
 document.querySelectorAll('[data-hours]').forEach(b=>b.disabled=true);
 try{
 const phNode=state.node,phHours=state.hours;
 const phRequest=phStation(phNode)?fetch('/api/pack-creek-ph?node='+phNode+'&hours='+Math.min(8760,phHours),{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(async r=>{if(!r.ok)throw Error('pH HTTP '+r.status);const d=await r.json();if(!d.ok||!Array.isArray(d.readings))throw Error('Invalid pH feed');return d;}).catch(()=>null):Promise.resolve(null);
 const trendRequest=state.node===2004386937&&state.hours!==720?fetch('/api/watershed-readings?hours=720',{cache:'no-store'}).then(async r=>r.ok?await r.json():null).catch(()=>null):Promise.resolve(null);
 const response=await fetch('/api/watershed-readings?node='+state.node+(gauge?(gaugeQuery||'&gauge=latest'):'&hours='+state.hours),{cache:'no-store'});if(!response.ok)throw new Error('Watershed API HTTP '+response.status);const data=await response.json();if(!data.ok||!Array.isArray(data.readings)||!Array.isArray(data.latest))throw new Error('Invalid response');
 if(gauge){gaugeBounds=data.gauge_range?{start:Date.parse(data.gauge_range.start),end:Date.parse(data.gauge_range.end)}:null;if(gaugeBounds)state.hours=(gaugeBounds.end-gaugeBounds.start)/3600000;$('gaugeStatus').textContent=(gaugeBounds?'Loaded '+data.readings.length+' observations · '+date(data.gauge_range.start)+' to '+date(data.gauge_range.end):'Latest readings shown. Choose a period to load the graph.')+(data.gauge_errors?.length?' · Source warning: '+data.gauge_errors.join('; '):'');}
 const trendData=await trendRequest;
 const phData=await phRequest;
 if(state.node===phNode&&state.hours===phHours){const asReading=r=>r&&Number.isFinite(r.ph)&&r.ph>=0&&r.ph<=14&&Number.isFinite(Date.parse(r.received_at))?{node_num:phNode,telemetry_type:'mx2501',observed_at:r.received_at,metrics:{ph:r.ph,source:'auto'}}:null;state.phReadings=(phData?.readings||[]).map(asReading).filter(Boolean);state.phLatest=asReading(phData?.latest);state.phError=phStation(phNode)&&!phData;state.phTruncated=phData?.truncated===true;}
 state.allLatest=data.latest.filter(valid).sort((a,b)=>new Date(b.observed_at)-new Date(a.observed_at));state.allReadings=data.readings.filter(valid).sort((a,b)=>new Date(b.observed_at)-new Date(a.observed_at));
 if(state.node===2004386937)state.trendReadings=(trendData?.readings||data.readings).filter(valid).filter(r=>Number(r.node_num)===2004386937);
 else state.trendReadings=[];
 state.allRecent=Array.isArray(data.recent)?data.recent.filter(valid).sort((a,b)=>new Date(b.observed_at)-new Date(a.observed_at)):[];
 state.stationInfo=Array.isArray(data.stations)?data.stations:[];state.ratingMeasurements=Array.isArray(data.rating_measurements)?data.rating_measurements:[];state.sampleIntervalHours=n(data.sample_interval_hours_by_node?.[String(state.node)]??data.sample_interval_hours);state.sensorEvents=Array.isArray(data.sensor_events)?data.sensor_events:[];state.cc01Polling=data.cc01_polling||null;state.backupReadings=data.backup_readings===true;if(state.backupReadings&&state.metric==='flow')state.metric='stage';selectStation();
 if(state.backupReadings){$('error').textContent='Live database temporarily unavailable. Displaying pending emergency backup telemetry; these observations are not yet stored in Neon.';$('error').hidden=false;}
 }catch(error){ console.error('Watershed data or rendering error, build '+DASHBOARD_BUILD+':',error);const reason=error instanceof Error?error.message:'Unknown issue';$('error').textContent='Could not load measurements ('+reason+'). '+(state.latest.length?'Previously loaded readings may remain. ':'')+'Build: '+DASHBOARD_BUILD+'.';$('error').hidden=false;if(!state.latest.length){$('observationStatus').textContent='Creek observations unavailable';$('chart').innerHTML='<div class="empty">Observations are temporarily unavailable.</div>';$('rows').innerHTML='<tr><td colspan="'+recentColumns().length+'">Observations unavailable.</td></tr>';}}
 finally{state.busy=false;$('stationSelect').disabled=false;$('gaugeLoad').disabled=false;$('refresh').disabled=false;$('refresh').textContent='↻ Refresh readings';document.querySelectorAll('[data-hours]').forEach(b=>b.disabled=false);}
}
$('refresh').addEventListener('click',()=>{if(site().kind==='gauge'){gaugeQuery=null;gaugeBounds=null;}load()});
const stationGroupColors={"647393146":"#24599a","1222051909":"#59636e","1252758033":"#236b48","1577197109":"#59636e","1949224949":"#99501b","2004386937":"#7045a0","2425602407":"#59636e","2740603892":"#087581","4294967296":"#24599a","4294967297":"#24599a"};
function styleStationSelector(){const select=$('stationSelect');for(const opt of select.options){const name=opt.textContent.toLowerCase();const color=stationGroupColors[opt.value]||(name.includes('castle creek')?'#24599a':name.includes('mill creek')?'#236b48':name.includes('pack creek')?'#99501b':name.includes('matheson')?'#7045a0':name.includes('moab')?'#087581':'#59636e');opt.style.color=color;opt.style.backgroundColor='#fff';opt.style.fontWeight='600'}select.style.color=select.selectedOptions[0]?.style.color||'#334155';select.style.fontWeight='600';}
styleStationSelector();
function selectStationNode(id){styleStationSelector();state.node=Number(id);gaugeQuery=null;gaugeBounds=null;if(site().kind==='gauge'){state.hours=24;state.metric='flow';selectGaugePeriod('24');$('gaugeStatus').textContent='Select a period to load the graph.';}else if(![6,12,24,72,168,336,720,1440,2160,SINCE_INCEPTION_HOURS].includes(state.hours))state.hours=12;syncGaugeControls();if(state.node===1695962694){state.hours=2160;state.metric='stage';}else if(site().replacement){state.hours=72;state.metric='ultrasonicStage';}state.phLatest=null;state.phReadings=[];state.phError=false;$('phValue').textContent='—';$('phTime').textContent='Loading pH…';if(state.metric==='ph'&&!phStation(state.node))state.metric=site().radioOnly?'battery':['relay','air'].includes(site().kind)?'temp':site().kind==='groundwater'?'elevation':site().flow?'flow':'stage';$('phCard').hidden=!phStation(state.node);document.querySelector('[data-metric="ph"]').hidden=!phStation(state.node);if(site().kind==='groundwater'){state.hours=SINCE_INCEPTION_HOURS;state.metric='elevation';}else if(site().radioOnly){if(state.hours===SINCE_INCEPTION_HOURS)state.hours=12;state.metric='battery';}else if(state.hours===SINCE_INCEPTION_HOURS){state.hours=12;state.metric=['relay','air'].includes(site().kind)?'temp':site().flow?'flow':'stage';}document.querySelectorAll('[data-hours]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.hours)===state.hours)));document.querySelectorAll('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.metric===state.metric)));load();}
$('stationSelect').addEventListener('change',e=>{if(e.target.value==='castle'){openCastleOverview();return;}if(compareState.open)compareView(false);castleHubMode('none');selectStationNode(e.target.value);});
document.addEventListener('click',e=>{
 if(e.target?.id==='measurementPrev'&&state.measurementPage>0){state.measurementPage--;renderRows();}
 if(e.target?.id==='measurementNext'){const count=state.readings.filter(r=>r.telemetry_type!=='device'||battery(r)!==null||batteryVoltage(r)!==null).length;if((state.measurementPage+1)*state.measurementPageSize<count){state.measurementPage++;renderRows();}}
});
document.querySelectorAll('[data-hours]').forEach(b=>b.addEventListener('click',()=>{state.hours=Number(b.dataset.hours);document.querySelectorAll('[data-hours]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));load();}));
document.querySelectorAll('[data-metric]').forEach(b=>b.addEventListener('click',()=>{state.metric=b.dataset.metric;document.querySelectorAll('[data-metric]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderChart();}));
$('export').addEventListener('click',()=>{
 const groundwater=site().kind==='groundwater',mxOnly=site().mxOnly===true,radioOnly=site().radioOnly===true;
 const headers=site().replacement?['observed_at_UTC','observed_at_Mountain_Time','station','source_node_id','installation','sensor','distance_ft','calibrated_stage_ft','discharge_cfs','rating_version','rating_status','water_temperature_F','battery_percent','battery_voltage_v']:site().kind==='gauge'?['observed_at_UTC','observed_at_Mountain_Time','station','source','series','value','unit']:radioOnly?['observed_at_UTC','observed_at_Mountain_Time','station','sensor','battery_percent','battery_voltage_v','mesh_hops','last_relay','receiving_gateway','rssi_dbm','snr_db','transmission_source']:groundwater?['observed_at_UTC','observed_at_Mountain_Time','station','sensor','sensor_depth_below_top_of_casing_ft','water_above_logger_ft','water_surface_elevation_ft','water_temperature_F','battery_percent','battery_voltage_v','mesh_hops','last_relay','receiving_gateway','rssi_dbm','snr_db','transmission_source']:mxOnly?['observed_at_UTC','observed_at_Mountain_Time','station','sensor','stage_ft','water_temperature_F','battery_percent','battery_voltage_v','mesh_hops','last_relay','receiving_gateway','rssi_dbm','snr_db','transmission_source']:['observed_at_UTC','observed_at_Mountain_Time','station','sensor','stage_ft','ultrasonic_stage_ft','hobo_stage_ft','estimated_discharge_cfs','rating_status',['relay','air'].includes(site().kind)?'air_temperature_F':'water_temperature_F','battery_percent','battery_voltage_v','mesh_hops','last_relay','receiving_gateway','rssi_dbm','snr_db','transmission_source'];
 const rows=site().replacement?state.readings.map(r=>[r.observed_at,date(r.observed_at),site().name,'!'+sourceNode(r).toString(16),oldCottonwood(r)?'original':'replacement',sensorLabel(r),rawDistance(r),stage(r),flow(r),r.rating_curve_version??'',r.discharge_rating_status||'',temp(r),battery(r),batteryVoltage(r)]):site().kind==='gauge'?state.readings.map(r=>[r.observed_at,date(r.observed_at),site().name,'Utah DWRi HydroServer / '+site().stateGaugeId,r.telemetry_type,stage(r)??flow(r)??metrics.daily.convert(r),r.telemetry_type==='state_gauge_stage'?'ft':'cfs']):radioOnly?state.readings.map(r=>[r.observed_at,date(r.observed_at),site().name,r.telemetry_type,battery(r),batteryVoltage(r),routeHops(r),routeHasData(r)?routeRelay(r):'',routeHasData(r)?routeGateway(r):'',n(radio(r).rssi),n(radio(r).snr),transmissionLabel(r)]):groundwater?state.readings.map(r=>[r.observed_at,date(r.observed_at),site().name,r.telemetry_type,mathesonSensorDepth(r),stage(r),mathesonElevation(r),temp(r),battery(r),batteryVoltage(r),routeHops(r),routeHasData(r)?routeRelay(r):'',routeHasData(r)?routeGateway(r):'',n(radio(r).rssi),n(radio(r).snr),transmissionLabel(r)||'']):mxOnly?state.readings.map(r=>[r.observed_at,date(r.observed_at),site().name,r.telemetry_type,r.telemetry_type==='mx2001'?stage(r):null,r.telemetry_type==='mx2001'?temp(r):null,battery(r),batteryVoltage(r),routeHops(r),routeHasData(r)?routeRelay(r):'',routeHasData(r)?routeGateway(r):'',n(radio(r).rssi),n(radio(r).snr),transmissionLabel(r)||'']):state.readings.map(r=>[r.observed_at,date(r.observed_at),site().name,r.telemetry_type,stage(r),r.telemetry_type==='water_distance'?stage(r):null,r.telemetry_type==='mx2001'?stage(r):null,flow(r),flow(r)!==null?(r.discharge_rating_status||''):'',temp(r),battery(r),batteryVoltage(r),routeHops(r),routeHasData(r)?routeRelay(r):'',routeHasData(r)?routeGateway(r):'',n(radio(r).rssi),n(radio(r).snr),transmissionLabel(r)||'']);
 if(state.node===CVIC_NODE){headers.push('local_corrected_discharge_cfs','local_rating_version');rows.forEach((row,i)=>{const q=cvicCorrected(state.readings[i]);row.push(q,q===null?'':CVIC_RATING_VERSION);});}
 if(site().kind==='distance'){headers[4]='sensor_distance_ft';state.readings.forEach((r,i)=>{rows[i][4]=rawDistance(r);});}
 if(moab()){const idx=headers.indexOf('air_temperature_F');if(idx>=0){headers[idx]='hobo_air_temperature_F';rows.forEach((row,i)=>{row[idx]=hoboMoabTemp(state.readings[i])})}headers.push('aht_temperature_F','relative_humidity_percent','pm1_ug_m3','pm25_ug_m3','pm10_ug_m3');rows.forEach((row,i)=>{const r=state.readings[i];row.push(ahtTemp(r),...airMetrics.map(key=>metrics[key].convert(r)));});}
 if(phStation(state.node)){headers.push('ph','mx2501_water_temperature_F','electrode_mv');rows.forEach((row,i)=>{const r=state.readings[i];row.push(r.telemetry_type==='mx2501'?ph(r):null,phTemperature(r),phElectrode(r));});}
 const csv=[headers,...rows].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=site().name.toLowerCase().replaceAll(' ','-')+'-'+(state.hours===SINCE_INCEPTION_HOURS?'since-inception':state.hours+'h')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});

/* Owner access comes from the unified System Administration login cookie.
   The server enforces privacy for all telemetry and history endpoints. */
const PS_STATIONS=[2425602407,1222051909,463824004,2650172798,4241345683,3044869407,3943979587,1683604927,1439303287,1695962694,1577197109];
function syncOwnerStations(unlocked,stations=[]){
 ownerUnlocked=unlocked;
 const select=$('stationSelect');
 let group=$('psStationGroup');
 if(unlocked&&!group){
  group=document.createElement('optgroup');group.id='psStationGroup';group.label='Private stations';
  for(const {node_num:id,station_name:name} of stations){if(id===1695962694||!PS_STATIONS.includes(id)||!SITES[id]||typeof name!=='string')continue;SITES[id].name=name;const option=document.createElement('option');option.value=String(id);option.textContent=name;group.append(option);}
  select.append(group);
 }else if(!unlocked&&group)group.remove();
 styleStationSelector();
 if(!unlocked&&typeof compareState!=='undefined'&&compareState.open){compareView(false);}
 if(typeof waState!=='undefined'&&waState.open){if(!unlocked)waClose();else waRefreshOptions();}
 if(!unlocked&&PS_STATIONS.includes(state.node)){
  state.node=1949224949;select.value=String(state.node);
  state.readings=[];state.latest=[];state.recent=[];state.allReadings=[];state.allLatest=[];state.allRecent=[];state.trendReadings=[];
  $('chart').replaceChildren();$('rows').replaceChildren();
  $('observationStatus').textContent='Loading public station readings';
  if(!state.busy)load();else window.location.reload();
 }
}
(async()=>{
 try{
  const response=await fetch('/api/private-stations',{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)return;
  const data=await response.json();syncOwnerStations(data.authenticated===true,data.stations||[]);
 }catch{/* Private stations fail closed. */}
})();


/* Compare stations: use the same authorization-filtered feed as the station detail view. */
const compareMetrics={
 flow:{label:'Discharge',unit:'cfs',dec:2,zero:true,gap:3,method:'Compare local rated discharge with state-published hourly flow. Pack Creek uses MX2001 stage only. No discharge is inferred from uncalibrated stage. Rating extrapolations are labeled. Flow differences alone do not quantify diversions or gains and losses.'},
 waterTemp:{label:'Stream water temperature',unit:'°F',dec:1,gap:3,method:'Compare HOBO MX2001 water temperatures in streams, not ambient or groundwater temperatures. MX2501 electrode temperature is not silently substituted. Changes in site exposure and logger assignment matter.'},
 ph:{label:'Water pH',unit:'pH',dec:2,gap:3,method:'Compare measured MX2501 pH only. pH is logarithmic; the sample median is descriptive, not a hydrogen-ion mass balance. Check calibration and logger assignments before interpreting differences.'},
 airTemp:{label:'Air temperature',unit:'°F',dec:1,gap:4,method:'Compare documented ambient-temperature streams and Moab air sensors. HOBO and corrected AHT20 are separate series when accessible. Elevation, sensor shielding and exposure can explain differences; no lapse-rate correction is assumed.'},
 stageChange:{label:'Change in stage',unit:'ft',dec:2,gap:3,method:'Each station and instrument is referenced to its first valid reading in the selected window. Absolute gauge datums are not interchangeable. Compare timing and direction of response, not absolute water level, discharge or flood depth.'},
 daily:{label:'Published daily mean discharge',unit:'cfs',dec:2,zero:true,gap:36,method:'Compare the two state gauges using their published daily means only. Irregular local spot measurements and hourly values are not averaged into artificial daily means.'}
};
const compareColors=['#24599a','#087d74','#a35b21','#7652a1','#3f743f','#aa4864'];
const compareState={metric:'flow',hours:168,selected:[],token:0,results:[],series:[],start:0,end:0,open:false};
const compareEl=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e;};
const compareSvg=(tag,attrs,content)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(content!==undefined)e.textContent=content;return e;};
function compareEligible(id,m){
 const s=SITES[id];if(!s||s.radioOnly)return false;
 if(m==='flow')return s.kind==='gauge'||s.kind==='creek'&&(s.flow||id===647393146);
 if(m==='daily')return s.kind==='gauge';
 if(m==='waterTemp')return s.kind==='creek';
 if(m==='ph')return s.kind==='creek'&&phStation(id);
 if(m==='stageChange')return s.kind==='gauge'||s.kind==='creek';
 if(m==='airTemp')return s.kind==='air'||s.kind==='relay'&&id!==4241345683;
 return false;
}
function compareAvailable(m=compareState.metric){return [...Array.from($('stationSelect').options).filter(o=>o.value!=='castle').map(o=>({id:Number(o.value),name:o.textContent.trim()})),...castleHubStations.map(s=>({id:s.id,name:s.name}))].filter(s=>compareEligible(s.id,m));}
function compareDefaults(m){
 const list=compareAvailable(m),ids=list.map(s=>s.id);
 if(m==='flow')return [1949224949,4294967296,4294967297,1252758033].filter(id=>ids.includes(id));
 if(m==='airTemp')return [2740603892,2425602407,...ids.filter(id=>id!==2740603892&&id!==2425602407)].filter((id,i,a)=>ids.includes(id)&&a.indexOf(id)===i).slice(0,4);
 return ids.slice(0,4);
}
function compareSource(r,id,m){
 const t=r.telemetry_type,k=SITES[id]?.kind,old=Number(r.source_node_num??r.node_num)===1695962694;
 const epoch=old?'original':'current';
 if(m==='flow'){
  if(k==='gauge')return t==='state_gauge_flow'?'State hourly discharge':null;
  if(id===1949224949)return t==='mx2001'?'MX2001 rated discharge':null;
  if(old)return t==='water_distance'?'Original MB7388 · rating V2':null;
  return t==='mx2001'?'MX2001 rated discharge':t==='water_distance'?'Calibrated ultrasonic · rated discharge':null;
 }
 if(m==='daily')return t==='state_gauge_daily'?'State published daily mean':null;
 if(m==='waterTemp')return t==='mx2001'?(old?'Original MX2001':'HOBO MX2001'):null;
 if(m==='ph')return t==='mx2501'?'HOBO MX2501':null;
 if(m==='airTemp'){
  if(id===2740603892)return t==='air_quality'&&r.metrics?.source==='heltec_wired'?'AHT20 wired (corrected where marked)':t==='environment'?'HOBO ambient temperature':null;
  return t==='environment'?'Environmental temperature · logger model as documented':null;
 }
 if(m==='stageChange'){
  if(k==='gauge')return t==='state_gauge_stage'?'Published gauge height':null;
  if(old)return t==='water_distance'?'Original MB7388':t==='mx2001'?'Original MX2001':null;
  if(id===1668198402)return t==='mx2001'?'Replacement MX2001':t==='water_distance'?'Replacement DYP-A08':null;
  if(id===1949224949||SITES[id]?.mxOnly)return t==='mx2001'?'HOBO MX2001':null;
  return t==='water_distance'?'Calibrated ultrasonic':null;
 }
 return null;
}
function compareValue(r,id,m){
 if(m==='flow')return flow(r);
 if(m==='daily')return n(r.metrics?.daily_mean_discharge_cfs);
 if(m==='waterTemp'||m==='airTemp')return temp(r);
 if(m==='ph')return ph(r);
 if(m==='stageChange')return stage(r);
 return null;
}
function compareSeries(result,m,start,end){
 const groups=new Map();
 for(const r of result.data?.readings||[]){
  if(Number(r.node_num)!==result.id)continue;
  const x=Date.parse(r.observed_at),v=compareValue(r,result.id,m),source=compareSource(r,result.id,m);
  if(!source||!Number.isFinite(x)||x<start||x>end||v===null||!Number.isFinite(v)||(m==='flow'||m==='daily')&&v<0)continue;
  const epoch=r.station_epoch||'current',mac=r.metrics?.logger_mac||'',rating=m==='flow'?(r.rating_curve_version??(SITES[result.id].kind==='gauge'?'published':'unknown')):'';
  const key=source+'|'+epoch+'|'+rating+'|'+mac;
  if(!groups.has(key))groups.set(key,{source,epoch,mac,rating,points:new Map()});
  groups.get(key).points.set(x,{x,y:v,original:v,quality:r.discharge_rating_status||'',sourceNode:r.source_node_num??r.node_num});
 }
 return [...groups.values()].map((g,i)=>{const points=[...g.points.values()].sort((a,b)=>a.x-b.x),baseline=m==='stageChange'?points[0].y:null;return {...result,source:g.source,epoch:g.epoch,mac:g.mac,rating:g.rating,baseline,dash:i?'7 4':'',points:points.map(p=>({...p,y:baseline===null?p.y:p.y-baseline}))};});
}
function compareSegments(points,gap){
 const out=[];for(const p of points){const last=out.at(-1);if(!last||p.x-last.at(-1).x>gap*3600000)out.push([p]);else last.push(p);}return out;
}
function compareMedian(v){const s=[...v].sort((a,b)=>a-b);return !s.length?null:(s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;}
function compareBins(points,m){return new Set(points.map(p=>Math.floor(p.x/(m==='daily'?86400000:3600000))));}
function compareSyncChoices(reset=false){
 const list=compareAvailable(),ids=list.map(s=>s.id);
 compareState.selected=reset?compareDefaults(compareState.metric):compareState.selected.filter(id=>ids.includes(id));
 if(!compareState.selected.length&&ids.length)compareState.selected=compareDefaults(compareState.metric);
 const root=$('compareStationChoices');root.replaceChildren();
 for(const s of list){const label=compareEl('label','compare-station-choice'),input=compareEl('input');input.type='checkbox';input.checked=compareState.selected.includes(s.id);input.disabled=!input.checked&&compareState.selected.length>=6;input.addEventListener('change',()=>{compareState.selected=input.checked?[...compareState.selected,s.id]:compareState.selected.filter(id=>id!==s.id);$('comparePreset').value='';compareSyncChoices();compareLoad();});label.append(input,compareEl('span','',s.name));root.append(label);}
 $('compareSelectionCount').textContent=compareState.selected.length+' / 6';
 $('compareMethod').textContent=compareMetrics[compareState.metric].method;
 $('compareChartTitle').textContent=compareMetrics[compareState.metric].label;
}
function compareView(open){
 if(open&&typeof waState!=='undefined'&&waState.open)waClose(false);
 compareState.open=open;$('castleComparison').hidden=!open;$('castleCompareToggle').setAttribute('aria-expanded',String(open));$('castleCompareToggle').lastChild.textContent=open?' Back to station details':' Compare stations';
 for(const id of ['conditions','record'])$(id).hidden=open;
 const route=document.querySelector('.mesh-route');if(route)route.hidden=open;
 if(!open){compareState.token++;compareState.results=[];compareState.series=[];$('compareExport').disabled=true;$('castleCompareChart').replaceChildren();$('castleCompareCards').replaceChildren();$('compareStats').replaceChildren();$('castleCompareLegend').replaceChildren();}
 else{compareSyncChoices(!compareState.selected.length);compareLoad();}
}
function compareRender(results,start,end){
 const m=compareState.metric,metric=compareMetrics[m],root=$('castleCompareChart'),legend=$('castleCompareLegend'),cards=$('castleCompareCards'),body=$('compareStats');
 root.replaceChildren();legend.replaceChildren();cards.replaceChildren();body.replaceChildren();
 const series=results.flatMap(s=>compareSeries(s,m,start,end));compareState.series=series;
 const fmt=v=>v===null||!Number.isFinite(v)?'—':v.toFixed(metric.dec);
 const all=series.flatMap(s=>s.points);
 const shared=results.filter(r=>series.some(s=>s.id===r.id)).map(r=>compareBins(series.filter(s=>s.id===r.id).flatMap(s=>s.points),m));
 const overlap=shared.length>1?[...shared[0]].filter(k=>shared.every(set=>set.has(k))).length:0;
 const sharedLabel=m==='daily'?'UTC-day bins':'hourly UTC bins';
 $('compareOverlap').textContent=shared.length<2?'Fewer than two stations have observations in this window.':overlap+' common '+sharedLabel+' across '+shared.length+' stations with data (not exact simultaneous pairs).';
 for(const r of results){
  const list=series.filter(s=>s.id===r.id),count=list.reduce((a,s)=>a+s.points.length,0),card=compareEl('article','castle-station-card');card.style.setProperty('--station-color',r.color);
  card.append(compareEl('p','castle-kicker',r.error?'SOURCE UNAVAILABLE':count?'OBSERVATIONS AVAILABLE':'NO DATA IN PERIOD'),compareEl('h3','',r.name));
  const latest=list.flatMap(s=>s.points.map(p=>({...p,source:s.source}))).sort((a,b)=>b.x-a.x)[0];
  const v=compareEl('div','castle-card-value');v.append(compareEl('span','castle-metric-label',metric.label+' · latest in window'),compareEl('strong','',latest?fmt(latest.y)+' '+metric.unit:'—'),compareEl('small','',latest?date(latest.x)+' · '+latest.source:r.error?'Request failed; refresh to retry.':'No qualifying measurements.'));card.append(v);
  if(list.length>1)card.append(compareEl('p','castle-source',list.length+' independent instrument/rating series'));
  if(r.data?.gauge_errors?.length)card.append(compareEl('p','castle-warning','State source reports unavailable series.'));
  if(latest&&end-latest.x>metric.gap*3600000)card.append(compareEl('p','castle-warning','Latest qualifying observation is stale for this comparison.'));
  if(list.some(s=>s.points.some(p=>p.quality.startsWith('extrapolated'))))card.append(compareEl('p','castle-warning','Includes extrapolated rating values.'));
  const button=compareEl('button','castle-detail-link','Open station details');button.type='button';button.onclick=()=>{compareView(false);if(castleHubIds.has(r.id)){openCastleDetail(r.id);return;}$('stationSelect').value=String(r.id);$('stationSelect').dispatchEvent(new Event('change'));};card.append(button);cards.append(card);
  if(!list.length){const tr=compareEl('tr');[r.name,'0','—','—','—','—'].forEach(v=>tr.append(compareEl('td','',v)));body.append(tr);}
 }
 const macs=new Map();for(const s of series){if(s.mac){if(!macs.has(s.mac))macs.set(s.mac,new Set());macs.get(s.mac).add(s.id);}}
 const duplicate=[...macs.values()].some(ids=>ids.size>1);
 if(duplicate)$('compareOverlap').textContent+=' Warning: the same logger MAC appears at more than one station; these series may not be independent.';
 for(const s of series){
  const vals=s.points.map(p=>p.y),tr=compareEl('tr'),last=s.points.at(-1);
  const label=s.name+' · '+s.source+(s.baseline!==null?' (baseline '+fmt(s.baseline)+' ft)':'')+(s.rating&&s.rating!=='published'?' · rating '+s.rating:'');
  [label,String(vals.length),fmt(compareMedian(vals)),fmt(Math.min(...vals)),fmt(Math.max(...vals)),date(last.x)].forEach(v=>tr.append(compareEl('td','',v)));body.append(tr);
  const item=compareEl('span','castle-legend-item'),sw=compareEl('i','castle-swatch');sw.style.background=s.color;if(s.dash){sw.style.background='repeating-linear-gradient(to right,'+s.color+' 0 5px, transparent 5px 8px)';}item.append(sw,compareEl('span','',s.name+' · '+s.source));legend.append(item);
 }
 $('compareExport').disabled=!all.length;
 if(!all.length){root.append(compareEl('p','castle-empty','No comparable observations in this period. Try a longer window or different stations.'));return;}
 let low=Math.min(...all.map(p=>p.y)),high=Math.max(...all.map(p=>p.y));if(metric.zero)low=0;if(m==='stageChange'){low=Math.min(0,low);high=Math.max(0,high);}
 const pad=(high-low)*.08||Math.max(.1,Math.abs(high)*.03);if(!metric.zero)low-=pad;high+=pad;
 const W=920,H=330,L=70,R=23,T=24,B=54,X=t=>L+(t-start)/(end-start)*(W-L-R),Y=v=>T+(high-v)/(high-low)*(H-T-B);
 const svg=compareSvg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':metric.label+' comparison; missing observations are not interpolated.'});
 svg.append(compareSvg('title',{},metric.label+' comparison'));
 for(let i=0;i<=5;i++){const v=low+(high-low)*i/5,y=Y(v);svg.append(compareSvg('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:'#e1e7eb'}),compareSvg('text',{x:L-8,y:y+4,'text-anchor':'end',fill:'#526370','font-size':12},fmt(v)));}
 for(let i=0;i<=4;i++){const t=start+(end-start)*i/4,x=X(t);svg.append(compareSvg('text',{x,y:H-22,'text-anchor':i===0?'start':i===4?'end':'middle',fill:'#526370','font-size':11},shortDate(t)));}
 svg.append(compareSvg('text',{x:8,y:14,fill:'#526370','font-size':12},metric.unit));
 if(m==='stageChange')svg.append(compareSvg('line',{x1:L,x2:W-R,y1:Y(0),y2:Y(0),stroke:'#82929d','stroke-dasharray':'4 4'}));
 for(const s of series)for(const segment of compareSegments(s.points,metric.gap)){
  if(segment.length>1)svg.append(compareSvg('polyline',{points:segment.map(p=>X(p.x)+','+Y(p.y)).join(' '),fill:'none',stroke:s.color,'stroke-width':2.4,'stroke-dasharray':s.dash,'stroke-linejoin':'round'}));
  for(const p of segment){const label=s.name+' · '+s.source+' · '+date(p.x)+' · '+fmt(p.y)+' '+metric.unit+(p.quality?' · '+p.quality:'');const dot=compareSvg('circle',{cx:X(p.x),cy:Y(p.y),r:segment.length>250?1.6:3,fill:s.color,tabindex:0,'aria-label':label});dot.append(compareSvg('title',{},label));const show=()=>$('compareReadout').textContent=label;dot.addEventListener('pointerenter',show);dot.addEventListener('focus',show);svg.append(dot);}
 }
 root.append(svg);
}
async function compareLoad(){
 if(!compareState.open)return;
 const token=++compareState.token,m=compareState.metric,hours=compareState.hours,end=Math.floor(Date.now()/300000)*300000,start=end-hours*3600000;
 const allowed=compareAvailable(m),selected=compareState.selected.map(id=>allowed.find(s=>s.id===id)).filter(Boolean).slice(0,6);
 compareState.start=start;compareState.end=end;compareState.results=[];compareState.series=[];$('compareExport').disabled=true;
 $('castleCompareRefresh').disabled=true;$('castleCompareChart').replaceChildren();$('castleCompareCards').replaceChildren();$('castleCompareLegend').replaceChildren();$('compareStats').replaceChildren();$('compareOverlap').textContent='';
 $('compareReadout').textContent='Hover or focus on a point for its observation and source.';
 if(selected.length<2){$('castleCompareStatus').textContent='Select at least two compatible stations.';$('castleCompareRefresh').disabled=false;return;}
 $('castleCompareStatus').textContent='Loading '+selected.length+' station histories…';
 const results=await Promise.all(selected.map(async(s,i)=>{const info={...s,color:compareColors[i]};try{const path='/api/watershed-readings?node='+s.id+'&hours='+hours+(SITES[s.id]?.kind==='gauge'?'&gauge=history':'');const res=await fetch(path,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(35000)});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();if(!data.ok||!Array.isArray(data.readings))throw Error('Invalid response');return {...info,data};}catch(e){return {...info,error:true};}}));
 if(token!==compareState.token||!compareState.open)return;
 const current=new Set(compareAvailable(m).map(s=>s.id));compareState.results=results.filter(s=>current.has(s.id));compareRender(compareState.results,start,end);
 const issues=compareState.results.filter(s=>s.error||s.data?.gauge_errors?.length).length;
 $('castleCompareStatus').textContent=(issues?'Partial results · '+issues+' source(s) reported an issue. ':'')+date(start)+' to '+date(end)+' · Mountain Time';$('castleCompareRefresh').disabled=false;
}
$('castleCompareToggle').addEventListener('click',()=>compareView(!compareState.open));
$('castleCompareRefresh').addEventListener('click',compareLoad);
$('compareMetric').addEventListener('change',e=>{compareState.metric=e.target.value;$('comparePreset').value='';compareSyncChoices(true);compareLoad();});
$('comparePeriod').addEventListener('change',e=>{compareState.hours=Number(e.target.value);compareLoad();});
$('comparePreset').addEventListener('change',e=>{const p=e.target.value;if(!p)return;compareState.metric=p==='castle'?'flow':p;$('compareMetric').value=compareState.metric;compareSyncChoices(true);if(p==='castle'){const allowed=new Set(compareAvailable().map(s=>s.id));compareState.selected=[647393146,4294967296,4294967297].filter(id=>allowed.has(id));compareSyncChoices();}compareLoad();});

$('compareExport').addEventListener('click',()=>{
 const allowed=new Set(compareAvailable().map(s=>s.id));const rows=[['station','node_id','source_node_id','installation','instrument','logger_mac','rating_version','observed_at_UTC','observed_at_Mountain_Time','parameter','value','unit','original_value','baseline_ft','rating_status']];
 for(const s of compareState.series.filter(s=>allowed.has(s.id)))for(const p of s.points)rows.push([s.name,s.id>4294967295?'state-gauge':'!'+s.id.toString(16),p.sourceNode>4294967295?'state-gauge':'!'+Number(p.sourceNode).toString(16),s.epoch,s.source,s.mac,s.rating,new Date(p.x).toISOString(),date(p.x),compareMetrics[compareState.metric].label,p.y,compareMetrics[compareState.metric].unit,p.original,s.baseline,p.quality]);
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='station-comparison-'+compareState.metric+'-'+compareState.hours+'h.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
});

/* Castle Creek hub: independent current cards and optional historical overlays. */
const castleHubStations=[
 {id:647393146,name:'Castle Creek at Castleton',label:'At Castleton',source:'Local HOBO monitoring',color:'#24599a'},
 {id:4294967296,name:'Castle Creek Above Diversion',label:'Above Diversion',source:'Utah DWRi · CVIC DIVERSION (9921)',color:'#087d74'},
 {id:4294967297,name:'Castle Creek at Daystar Diversion',label:'At Daystar Diversion',source:'Utah DWRi · QUAKIE POND (9920)',color:'#a35b21'}
];
const castleHubIds=new Set(castleHubStations.map(s=>s.id));
const castleHub={mode:'none',metric:'flow',hours:24,selected:new Set(castleHubIds),current:new Map(),history:new Map(),currentToken:0,historyToken:0,start:0,end:0};
function castleHubMode(mode){
 if(typeof waState!=='undefined'&&waState.open)waClose(false);
 castleHub.mode=mode;
 $('castleHub').hidden=mode!=='overview';$('castleHubBack').hidden=mode!=='detail';$('castleCompareToggle').hidden=mode!=='none';
 for(const id of ['conditions','record'])$(id).hidden=mode==='overview';
 const route=document.querySelector('.mesh-route');if(route)route.hidden=mode==='overview';
 if(mode!=='overview'){castleHub.currentToken++;castleHub.historyToken++;}
}
function openCastleOverview(){
 if(compareState.open)compareView(false);
 $('stationSelect').value='castle';styleStationSelector();castleHubMode('overview');
 castleHub.selected=new Set(castleHubIds);castleHubSyncChoices();
 castleHubRenderCards();castleHubRenderChart();castleHubRefresh();
}
function openCastleDetail(id){
 if(!castleHubIds.has(id))return;
 if(state.busy){$('castleHubCurrentStatus').textContent='Station details are still loading. Select the station again when that request finishes.';return;}
 if(compareState.open)compareView(false);
 $('stationSelect').value='castle';styleStationSelector();castleHubMode('detail');selectStationNode(id);
}
function castleHubSyncChoices(){
 const root=$('castleHubChoices');root.replaceChildren();
 for(const s of castleHubStations){
  const label=compareEl('label','castle-hub-choice');label.style.setProperty('--station-color',s.color);
  const input=compareEl('input');input.type='checkbox';input.checked=castleHub.selected.has(s.id);
  input.addEventListener('change',()=>{if(input.checked)castleHub.selected.add(s.id);else castleHub.selected.delete(s.id);castleHubRenderChart();});
  const swatch=compareEl('i','castle-swatch');swatch.style.background=s.color;
  label.append(input,swatch,compareEl('span','',s.label));root.append(label);
 }
}
async function castleHubRequest(path,timeout=20000){
 const res=await fetch(path,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(timeout)});
 if(!res.ok)throw Error('HTTP '+res.status);const d=await res.json();if(!d.ok)throw Error('Invalid response');return d;
}
function castleHubLatest(rows,type,convert){
 return (rows||[]).filter(r=>r.telemetry_type===type&&Number.isFinite(Date.parse(r.observed_at))&&Date.parse(r.observed_at)<=Date.now()&&convert(r)!==null&&Number.isFinite(convert(r))).sort((a,b)=>Date.parse(b.observed_at)-Date.parse(a.observed_at))[0]||null;
}
function castleHubReading(label,row,convert,unit,dec=2,fallback='No measurement available',freshHours=3){
 const cell=compareEl('div','castle-hub-reading');const v=row?convert(row):null;
 cell.append(compareEl('span','castle-metric-label',label),compareEl('strong','',v===null?'—':v.toFixed(dec)+' '+unit),compareEl('small','',row?'Observed '+date(row.observed_at):fallback));
 if(row&&Date.now()-Date.parse(row.observed_at)>freshHours*3600000){const mx2001Error=Number(row.node_num)===647393146&&row.telemetry_type==='mx2001';const warning=compareEl('span','castle-warning',mx2001Error?'error: needs firmware correction':'Last reported · source may be delayed');if(mx2001Error){warning.style.color='#b42318';warning.style.fontWeight='700';}cell.append(warning);}
 return cell;
}
function castleHubRenderCards(){
 const root=$('castleHubCards');root.replaceChildren();
 for(const s of castleHubStations){
  const result=castleHub.current.get(s.id),data=result?.data;
  const rows=[...(data?.latest||[]),...(data?.recent||[])].filter(r=>Number(r.node_num)===s.id);
  const card=compareEl('article','castle-station-card');card.style.setProperty('--station-color',s.color);
  card.append(compareEl('p','castle-kicker','CASTLE CREEK'),compareEl('h3','',s.label),compareEl('p','castle-source',s.source));
  const grid=compareEl('div','castle-hub-readings');
  const add=(label,type,convert,unit,dec=2,fallback,age=3)=>grid.append(castleHubReading(label,castleHubLatest(rows,type,convert),convert,unit,dec,fallback,age));
  if(s.id===647393146){
   add('Discharge estimate','mx2001',flow,'cfs',2,'No valid discharge estimate');
   add('Stage · MX2001','mx2001',stage,'ft');
   add('Water temperature · MX2001','mx2001',temp,'°F',1);
   const p=result?.ph?.latest,px=p&&Number.isFinite(p.ph)&&p.ph>=0&&p.ph<=14&&Number.isFinite(Date.parse(p.received_at))?{node_num:s.id,telemetry_type:'mx2501',observed_at:p.received_at,metrics:{ph:p.ph}}:null;
   const pRows=px?[...rows,px]:rows;
   grid.append(castleHubReading('Water pH · MX2501',castleHubLatest(pRows,'mx2501',ph),ph,'pH'));
   add('Water temperature · MX2501','mx2501',phTemperature,'°F',1);
   add('Electrode potential · MX2501','mx2501',phElectrode,'mV',1);
   add('Radio battery','device',battery,'%',0,undefined,24);
   add('Battery voltage','device',batteryVoltage,'V',3,undefined,24);
  }else{
   add('Published hourly discharge','state_gauge_flow',flow,'cfs');
   add('Gauge height','state_gauge_stage',stage,'ft');
   add('Published daily mean','state_gauge_daily',metrics.daily.convert,'cfs',2,undefined,48);
  }
  card.append(grid);
  if(!result||result.loading)card.append(compareEl('p','castle-hub-status','Fetching latest observations…'));
  else if(result.error)card.append(compareEl('p','castle-warning','Latest request failed; retained values are last reported, not new.'));
  else if(data?.gauge_errors?.length)card.append(compareEl('p','castle-warning','Source reports one or more unavailable series.'));
  const button=compareEl('button','castle-detail-link','Open station details');button.type='button';button.onclick=()=>openCastleDetail(s.id);card.append(button);root.append(card);
 }
}
function castleHubRenderChart(){
 const root=$('castleHubChart'),legend=$('castleHubLegend'),m=castleHub.metric,metric=compareMetrics[m];root.replaceChildren();legend.replaceChildren();
 const start=castleHub.start,end=castleHub.end;
 const selected=castleHubStations.filter(s=>castleHub.selected.has(s.id));
 const series=selected.flatMap(s=>compareSeries({...s,data:castleHub.history.get(s.id)?.data},m,start,end));
 for(const s of selected){const item=compareEl('span','castle-legend-item'),sw=compareEl('i','castle-swatch');sw.style.background=s.color;const count=series.filter(x=>x.id===s.id).reduce((n,x)=>n+x.points.length,0);item.append(sw,compareEl('span','',s.label+' · '+(count?count+' obs.':'no '+(m==='flow'?'discharge':'stage')+' data')));legend.append(item);}
 const all=series.flatMap(s=>s.points);if(!all.length||!(end>start)){root.append(compareEl('p','castle-empty',!selected.length?'Select a station to display its series.':'No qualifying observations in the selected period yet.'));return;}
 let low=Math.min(...all.map(p=>p.y)),high=Math.max(...all.map(p=>p.y));if(m==='flow')low=0;else{low=Math.min(0,low);high=Math.max(0,high);}
 const pad=(high-low)*.08||Math.max(.1,Math.abs(high)*.03);if(m!=='flow')low-=pad;high+=pad;
 const W=920,H=310,L=65,R=24,T=22,B=52,X=t=>L+(t-start)/(end-start)*(W-L-R),Y=v=>T+(high-v)/(high-low)*(H-T-B);
 const svg=compareSvg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':metric.label+' comparison with observation gaps'});
 for(let i=0;i<=5;i++){const v=low+(high-low)*i/5,y=Y(v);svg.append(compareSvg('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:'#e1e7eb'}),compareSvg('text',{x:L-8,y:y+4,'text-anchor':'end',fill:'#526370','font-size':12},v.toFixed(2)));}
 for(let i=0;i<=4;i++){const t=start+(end-start)*i/4;svg.append(compareSvg('text',{x:X(t),y:H-19,'text-anchor':i===0?'start':i===4?'end':'middle',fill:'#526370','font-size':11},shortDate(t)));}
 svg.append(compareSvg('text',{x:8,y:14,fill:'#526370','font-size':12},metric.unit));
 if(m==='stageChange')svg.append(compareSvg('line',{x1:L,x2:W-R,y1:Y(0),y2:Y(0),stroke:'#82929d','stroke-dasharray':'4 4'}));
 for(const s of series)for(const seg of compareSegments(s.points,metric.gap)){
  if(seg.length>1)svg.append(compareSvg('polyline',{points:seg.map(p=>X(p.x)+','+Y(p.y)).join(' '),fill:'none',stroke:s.color,'stroke-width':2.6,'stroke-dasharray':s.dash,'stroke-linejoin':'round'}));
  for(const p of seg){const label=s.name+' · '+date(p.x)+' · '+p.y.toFixed(2)+' '+metric.unit;const dot=compareSvg('circle',{cx:X(p.x),cy:Y(p.y),r:seg.length>250?1.6:3,fill:s.color,tabindex:0,'aria-label':label});dot.append(compareSvg('title',{},label));const show=()=>$('castleHubReadout').textContent=label;dot.addEventListener('pointerenter',show);dot.addEventListener('focus',show);svg.append(dot);}
 }
 root.append(svg);
}
async function castleHubRefreshCurrent(){
 const token=++castleHub.currentToken;
 for(const s of castleHubStations)castleHub.current.set(s.id,{...castleHub.current.get(s.id),loading:true,error:false});
 castleHubRenderCards();$('castleHubCurrentStatus').textContent='Refreshing latest observations from each source…';
 await Promise.all(castleHubStations.map(async s=>{
  const local=s.id===647393146,base='/api/watershed-readings?node='+s.id;
  const prior=castleHub.current.get(s.id)||{};
  const main=castleHubRequest(base+(local?'&hours=12':'&gauge=latest')).then(data=>({data})).catch(()=>({error:true}));
  const phReq=local?castleHubRequest('/api/pack-creek-ph?node='+s.id+'&hours=24',12000).catch(()=>null):Promise.resolve(null);
  // Render the current gauge data independently of slow history or pH.
  const result=await main;if(token!==castleHub.currentToken||castleHub.mode!=='overview')return;
  const current=castleHub.current.get(s.id)||prior;const merged=result.data?{...result.data,latest:[...(current.data?.latest||[]),...(result.data.latest||[])]}:current.data;castleHub.current.set(s.id,{...current,...result,data:merged,loading:false});castleHubRenderCards();
  if(local){const phData=await phReq;if(token!==castleHub.currentToken||castleHub.mode!=='overview')return;const current=castleHub.current.get(s.id);castleHub.current.set(s.id,{...current,ph:phData||prior.ph});castleHubRenderCards();}
 }));
 if(token===castleHub.currentToken&&castleHub.mode==='overview')$('castleHubCurrentStatus').textContent='Latest available source observations · refreshed '+date(Date.now())+'. Observation times are shown for each value.';
}
async function castleHubLoadHistory(){
 const token=++castleHub.historyToken,hours=castleHub.hours,end=Math.floor(Date.now()/300000)*300000,start=end-hours*3600000;
 castleHub.start=start;castleHub.end=end;castleHub.history=new Map();castleHubRenderChart();$('castleHubHistoryStatus').textContent='Loading selected time window…';
 await Promise.all(castleHubStations.map(async s=>{
  const path='/api/watershed-readings?node='+s.id+'&hours='+hours+(s.id===647393146?'':'&gauge=history');
  const result=await castleHubRequest(path,35000).then(data=>({data})).catch(()=>({error:true}));
  if(token!==castleHub.historyToken||castleHub.mode!=='overview')return;
  castleHub.history.set(s.id,result);castleHubRenderChart();
  // If a historical response contains a newer current sample, use it.
  if(result.data){const prior=castleHub.current.get(s.id)||{};const latest=[...(prior.data?.latest||[]),...(result.data.latest||[])];castleHub.current.set(s.id,{...prior,data:{...prior.data,...result.data,latest}});castleHubRenderCards();}
 }));
 if(token!==castleHub.historyToken||castleHub.mode!=='overview')return;
 const issues=[...castleHub.history.values()].filter(r=>r.error||r.data?.gauge_errors?.length).length;
 $('castleHubHistoryStatus').textContent=(issues?'Partial results · '+issues+' source(s) reported a problem. ':'')+date(start)+' to '+date(end)+' · Mountain Time';
}
function castleHubRefresh(){castleHubRefreshCurrent();castleHubLoadHistory();}
$('castleHubBack').addEventListener('click',openCastleOverview);
$('castleHubRefresh').addEventListener('click',castleHubRefresh);
$('castleHubMetric').addEventListener('change',e=>{castleHub.metric=e.target.value;$('castleHubChartTitle').textContent=compareMetrics[castleHub.metric].label+' comparison';$('castleHubMethod').textContent=compareMetrics[castleHub.metric].method;castleHubRenderChart();});
document.querySelectorAll('[data-castle-hub-hours]').forEach(b=>b.addEventListener('click',()=>{castleHub.hours=Number(b.dataset.castleHubHours);document.querySelectorAll('[data-castle-hub-hours]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));castleHubLoadHistory();}));

/* Watershed Analytics — no writes, requests use existing authorization-filtered endpoints. */
const waMetrics={...compareMetrics,hoboStage:{label:'HOBO MX2001 stage',unit:'ft',dec:2,gap:3,method:'Pressure-based MX2001 stage; local datum.'},ultrasonicStage:{label:'Ultrasonic calibrated stage',unit:'ft',dec:2,gap:3,method:'Valid calibrated ultrasonic stage only, not raw distance; local datum.'},gaugeHeight:{label:'Published gauge height',unit:'ft',dec:2,gap:3,method:'State-published height; local gauge datum.'},environmentTemp:{label:'Environmental temperature',unit:'°F',dec:1,gap:4,method:'Environmental telemetry only; exposure or medium may be unverified.'},battery:{label:'Radio battery',unit:'%',dec:0,gap:4,method:'Device battery percentage only; reported percentage is not measured capacity.'},distance:{label:'Raw sensor distance',unit:'ft',dec:2,gap:3,method:'Valid uncalibrated or calibrated sensor-to-target distance; not interchangeable with water stage.'},groundTemp:{label:'Groundwater temperature',unit:'°F',dec:1,gap:4,method:'Groundwater logger temperatures; keep TROLL and MX2001 installations separate.'}};
Object.assign(waMetrics,{
 batteryVoltage:{label:'Radio battery voltage',unit:'V',dec:3,gap:4,method:'Device telemetry voltage; not logger battery voltage.'},
 mx2501Temp:{label:'Water temperature · MX2501',unit:'°F',dec:1,gap:3,method:'Temperature from the pH logger; separate from MX2001.'},
 electrode:{label:'Electrode potential · MX2501',unit:'mV',dec:1,gap:3,method:'Measured pH electrode potential.'},
 groundElevation:{label:'Groundwater surface elevation',unit:'ft',dec:2,gap:4,method:'Elevation calculated using the documented U18 casing and instrument depths; reference datum not independently verified.'},
 groundDepth:{label:'Depth to groundwater',unit:'ft',dec:2,gap:4,method:'Depth below U18 top of casing using the installed logger depth.'},
 aht:{label:'Wired air temperature · AHT20',unit:'°F',dec:1,gap:4,method:'Wired AHT20 observations, retaining the existing correction where marked.'},
 humidity:{label:'Relative humidity',unit:'%',dec:1,gap:4,method:'Wired AHT20 relative humidity.'},
 pm1:{label:'PM1',unit:'µg/m³',dec:0,gap:4,method:'PMS5003 atmospheric particle mass concentration.'},
 pm25:{label:'PM2.5',unit:'µg/m³',dec:0,gap:4,method:'PMS5003 atmospheric particle mass concentration.'},
 pm10:{label:'PM10',unit:'µg/m³',dec:0,gap:4,method:'PMS5003 atmospheric particle mass concentration.'}
});
const waState={open:false,token:0,replayTimer:null,cache:new Map(),replay:null,range:null};
const waEl=compareEl,waSvg=compareSvg;
const waFmt=(v,d=2)=>Number.isFinite(v)?Number(v).toFixed(d):'—';
const waDay=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
const waHour=t=>Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',hour:'2-digit',hourCycle:'h23'}).format(new Date(t)));
const waDateFmt=t=>Number.isFinite(t)?new Date(t).toLocaleString('en-US',{timeZone:'America/Denver',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):'—';
function waStations(){
 // Include every creek hub, independently of the active detail page; private nodes
 // are contributed only by the authenticated station selector.
 const groups=typeof creekHubGroups==='undefined'?castleHubStations:Object.values(creekHubGroups).flatMap(g=>g.stations);
 const a=[...Array.from($('stationSelect').options).filter(o=>o.value!=='castle').map(o=>({id:Number(o.value),name:o.textContent.trim()})),...groups.map(s=>({id:s.id,name:s.name}))];
 return [...new Map(a.filter(s=>SITES[s.id]&&(!PS_STATIONS.includes(s.id)||ownerUnlocked)&&s.id!==1695962694).map(s=>[s.id,s])).values()];
}
function waEligible(id,m){
 const s=SITES[id];if(!s)return false;
 if(['battery','batteryVoltage'].includes(m))return s.kind!=='gauge'&&(id!==2740603892||ownerUnlocked);
 if(s.kind==='gauge')return ['flow','daily','stageChange','gaugeHeight'].includes(m);
 if(m==='hoboStage')return s.kind==='creek';
 if(m==='ultrasonicStage'||m==='floodStage')return [1949224949,1668198402].includes(id);
 if(m==='distance')return s.kind==='distance'||[1949224949,1668198402].includes(id);
 if(['groundTemp','groundElevation','groundDepth'].includes(m))return s.kind==='groundwater';
 if(['ph','mx2501Temp','electrode'].includes(m))return phStation(id);
 if(['aht','humidity','pm1','pm25','pm10'].includes(m))return id===2740603892;
 if(m==='environmentTemp')return !s.radioOnly&&s.kind!=='distance'&&s.kind!=='groundwater';
 return compareEligible(id,m);
}
function waOptions(el,items,preferred){const before=preferred??el.value;el.replaceChildren();for(const [v,t] of items){const o=waEl('option','',t);o.value=String(v);el.append(o);}if(items.some(([v])=>String(v)===String(before)))el.value=String(before);}
function waRefreshOptions(reset=false){
 const list=waStations(),current=Number($('waStation').value);
 waOptions($('waStation'),list.map(s=>[s.id,s.name]),reset&&list.some(s=>s.id===state.node)?state.node:current);
 if(!$('waStation').value&&list.length)$('waStation').value=String(list[0].id);
 waOptions($('waMetric'),Object.entries(waMetrics).filter(([m])=>waEligible(Number($('waStation').value),m)).map(([m,o])=>[m,o.label+' · '+o.unit]),$('waMetric').value||'flow');
 waRefreshLabOptions(list);
 if(typeof waExtra!=='undefined')waExtraChoices();
 $('waMethod').textContent=waMetrics[$('waMetric').value]?.method||'Select a compatible station and parameter.';
 const root=$('waReplayStations'),prev=new Set(Array.from(root.querySelectorAll('input:checked')).map(x=>Number(x.value)));root.replaceChildren();
 const eligible=list.filter(s=>waEligible(s.id,$('waMetric').value));
 for(const s of eligible){const l=waEl('label','compare-station-choice'),i=waEl('input');i.type='checkbox';i.value=String(s.id);i.checked=prev.size?prev.has(s.id):eligible.slice(0,3).some(x=>x.id===s.id);i.addEventListener('change',()=>{if(root.querySelectorAll('input:checked').length>6)i.checked=false;});l.append(i,waEl('span','',s.name));root.append(l);}
}
function waRefreshLabOptions(list=waStations()){
 const initial=$('waStation').value||String(state.node);
 for(const axis of ['X','Y']){
  const station=$('wa'+axis+'Station'),metric=$('wa'+axis+'Metric');
  waOptions(station,list.map(s=>[s.id,s.name]),station.value||initial);
  const choices=Object.entries(waMetrics).filter(([m])=>waEligible(Number(station.value),m));
  const preferred=metric.value||(axis==='Y'&&choices.some(([m])=>m==='ph')?'ph':'flow');
  waOptions(metric,choices.map(([m,o])=>[m,o.label+' · '+o.unit]),preferred);
  $('wa'+axis+'Note').textContent=waMetrics[metric.value]?.method||'No compatible variable available.';
 }
}
function waStopReplay(){if(waState.replayTimer!==null){clearInterval(waState.replayTimer);waState.replayTimer=null;}}
function waClear(){waState.token++;waStopReplay();waState.cache.clear();waState.replay=null;document.querySelectorAll('.wa-result').forEach(x=>{x.replaceChildren();delete x.dataset.completed;});if(typeof waExtra!=='undefined'){waExtra.field=null;waExtra.fieldToken++;}document.querySelectorAll('[data-wa-run]').forEach(x=>x.disabled=false);}
function waClose(restore=true){waState.open=false;waClear();$('watershedAnalytics').hidden=true;$('waToggle').setAttribute('aria-expanded','false');$('waToggle').textContent='Watershed Analytics';if(restore){const mode=castleHub.mode;$('castleHub').hidden=mode!=='overview';for(const id of ['conditions','record'])$(id).hidden=mode==='overview';const route=document.querySelector('.mesh-route');if(route)route.hidden=mode==='overview';$('castleCompareToggle').hidden=mode!=='none';}}
function waOpen(){if(compareState.open)compareView(false);waState.open=true;$('watershedAnalytics').hidden=false;$('waToggle').setAttribute('aria-expanded','true');$('waToggle').textContent='Close Analytics';$('castleHub').hidden=true;for(const id of ['conditions','record'])$(id).hidden=true;const route=document.querySelector('.mesh-route');if(route)route.hidden=true;$('castleCompareToggle').hidden=true;waRefreshOptions(true);waRangeControls();}
function waBounds(h){if(waState.range&&waState.range.hours===h)return waState.range;const end=Math.floor(Date.now()/300000)*300000;return {start:end-h*3600000,end};}
function waMidnight(day){if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return NaN;const t=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==day)return NaN;for(const h of [6,7]){const x=t+h*3600000;if(waDay(x)===day&&waHour(x)===0)return x;}return NaN;}
function waSelectRange(lab){const prefix=lab?'waLab':'wa',choice=$(prefix+'Hours').value;const now=Date.now();let end=now,start;if(choice==='archive'){start=waMidnight('2025-11-25');}else if(choice==='custom'){const a=$(prefix+'Start').value,b=$(prefix+'End').value;start=waMidnight(a);const t=Date.parse(b+'T00:00:00Z');end=Number.isFinite(t)?Math.min(now,waMidnight(new Date(t+86400000).toISOString().slice(0,10))-1):NaN;}else{start=end-Number(choice)*3600000;}if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>733*86400000)throw Error('Choose a valid date range, up to two years.');return {start,end,hours:(end-start)/3600000};}
function waRangeControls(){for(const p of ['wa','waLab']){const custom=$(p+'Hours').value==='custom';$(p+'Custom').hidden=!custom;const end=$(p+'End'),start=$(p+'Start');if(!end.value)end.value=waDay(Date.now());if(!start.value)start.value=waDay(Date.now()-30*86400000);}}
async function waFetch(id,h){
 if(!waStations().some(s=>s.id===id))throw Error('Station is not accessible');
 const bounds=waBounds(h),key=id+':'+bounds.start+':'+bounds.end;if(waState.cache.has(key))return waState.cache.get(key);
 const promise=(async()=>{
 const gauge=SITES[id].kind==='gauge';
 const request=async path=>{const res=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(60000)});if(!res.ok)throw Error('Station request HTTP '+res.status);const data=await res.json();if(!data.ok||!Array.isArray(data.readings))throw Error('Invalid station response');return data;};
 if(!gauge)return request('/api/watershed-readings?node='+id+'&analytics_start='+encodeURIComponent(new Date(bounds.start).toISOString())+'&analytics_end='+encodeURIComponent(new Date(bounds.end).toISOString()));
 const chunks=[];for(let start=bounds.start;start<=bounds.end;){const end=Math.min(bounds.end,start+90*86400000-1);chunks.push([start,end]);start=end+1;}
 const readings=new Map(),errors=[];let result=null,success=0;
 for(const [start,end] of chunks){try{const d=await request('/api/watershed-readings?node='+id+'&gauge=history&start='+waDay(start)+'&end='+waDay(end));result=d;success++;for(const r of d.readings)if(Date.parse(r.observed_at)>=bounds.start&&Date.parse(r.observed_at)<=bounds.end)readings.set(r.id??r.telemetry_type+'|'+r.observed_at,r);for(const e of d.gauge_errors||[])errors.push(waDay(start)+' to '+waDay(end)+': '+e);}catch(e){errors.push(waDay(start)+' to '+waDay(end)+': '+String(e.message||e));}}
 if(!success)throw Error('All state-gauge history requests failed');
 return {...result,readings:[...readings.values()],gauge_errors:errors,analytics_range:bounds,analytics_resolution:'native'};
 })();
 waState.cache.set(key,promise);try{return await promise;}catch(e){waState.cache.delete(key);throw e;}
}
function waSeries(id,m,data,h){
 const {start,end}=waBounds(h),name=waStations().find(s=>s.id===id)?.name||SITES[id].name,base={id,name,color:'#24599a',data};
 if(!['battery','batteryVoltage','distance','groundTemp','groundElevation','groundDepth','hoboStage','ultrasonicStage','floodStage','gaugeHeight','environmentTemp','mx2501Temp','electrode','aht','humidity','pm1','pm25','pm10'].includes(m))return compareSeries(base,m,start,end).map(s=>({...s,label:s.name+' · '+s.source+(s.rating&&s.rating!=='published'?' · rating '+s.rating:'')}));
 const groups=new Map();for(const r of data.readings||[]){if(Number(r.node_num)!==id)continue;const x=Date.parse(r.observed_at);if(!Number.isFinite(x)||x<start||x>end)continue;let v=null,source='';
 if(m==='battery'){v=battery(r);source='Device battery';}
 if(m==='batteryVoltage'){v=batteryVoltage(r);source='Device battery voltage';}
 if(m==='mx2501Temp'){v=phTemperature(r);source='HOBO MX2501';}
 if(m==='electrode'){v=phElectrode(r);source='HOBO MX2501';}
 if(['groundElevation','groundDepth'].includes(m)&&['rugged_troll','mx2001'].includes(r.telemetry_type)){v=m==='groundElevation'?mathesonElevation(r):mathesonDepth(r);source=r.telemetry_type==='rugged_troll'?'Rugged TROLL 100':'HOBO MX2001';}
 if(['aht','humidity','pm1','pm25','pm10'].includes(m)&&wired(r)){v=metrics[m].convert(r);source=m==='aht'||m==='humidity'?'AHT20':'PMS5003';}
 if(m==='hoboStage'&&r.telemetry_type==='mx2001'){v=stage(r);source=r.station_epoch==='historical'?'Original HOBO MX2001 stage':'HOBO MX2001 stage';}
 if((m==='ultrasonicStage'||m==='floodStage')&&r.telemetry_type==='water_distance'&&(r.metrics?.stage_calibrated===true||r.metrics?.stage_calibrated===1)&&(r.metrics?.distance_valid===true||r.metrics?.distance_valid===1)){v=stage(r);source=r.station_epoch==='historical'?'Original calibrated ultrasonic stage':'Calibrated ultrasonic stage';}
 if(m==='gaugeHeight'&&r.telemetry_type==='state_gauge_stage'){v=stage(r);source='Published gauge height';}
 if(m==='environmentTemp'&&r.telemetry_type==='environment'){v=temp(r);source=r.metrics?.logger_model?'Environmental · '+r.metrics.logger_model:'Environmental temperature · medium unverified';}
 if(m==='distance'){v=rawDistance(r);source=r.station_epoch==='historical'?'Original ultrasonic':'Ultrasonic';}
 if(m==='groundTemp'&&['rugged_troll','mx2001'].includes(r.telemetry_type)){v=temp(r);source=r.telemetry_type==='rugged_troll'?'Rugged TROLL 100':'HOBO MX2001';}
 if(!Number.isFinite(v))continue;const k=source+'|'+(r.station_epoch||'current')+'|'+(r.metrics?.logger_mac||'')+'|'+(r.source_node_num??r.node_num);
 if(!groups.has(k))groups.set(k,{...base,source,label:name+' · '+source,points:new Map(),mac:r.metrics?.logger_mac||'',epoch:r.station_epoch||'current'});
 groups.get(k).points.set(x,{x,y:v,original:v,quality:'',sourceNode:r.source_node_num??id});}
 return [...groups.values()].map(s=>({...s,points:[...s.points.values()].sort((a,b)=>a.x-b.x)}));
}
function waNotice(root,t,warn=false){root.append(waEl('p',warn?'wa-warning':'muted',t));}
function waTable(root,heads,rows){const box=waEl('div','wa-table'),t=waEl('table'),h=waEl('thead'),tr=waEl('tr');heads.forEach(v=>tr.append(waEl('th','',v)));h.append(tr);t.append(h);const b=waEl('tbody');for(const row of rows){const r=waEl('tr');row.forEach(v=>r.append(waEl('td','',String(v??'—'))));b.append(r);}t.append(b);box.append(t);root.append(box);return box;}
function waCards(root,items){const g=waEl('div','wa-stat-grid');for(const [label,v] of items){const c=waEl('div','wa-stat');c.append(waEl('small','',label),waEl('strong','',String(v)));g.append(c);}root.append(g);return g;}
function waPlot(root,series,{xLabel='',yLabel='',time=false,gap=Infinity,scatter=false,cursor=null,axis=null}={}){
 const all=series.flatMap(s=>s.points).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));if(!all.length){waNotice(root,'No qualifying observations.',true);return null;}
 let xmin=axis?.start??Math.min(...all.map(p=>p.x)),xmax=axis?.end??Math.max(...all.map(p=>p.x)),ymin=Math.min(...all.map(p=>p.y)),ymax=Math.max(...all.map(p=>p.y));if(xmin===xmax){xmin-=time?3600000:1;xmax+=time?3600000:1;}const pad=(ymax-ymin)*.08||Math.max(.1,Math.abs(ymax)*.03);ymin-=pad;ymax+=pad;
 const W=900,H=300,L=67,R=22,T=18,B=55,X=x=>L+(x-xmin)/(xmax-xmin)*(W-L-R),Y=y=>T+(ymax-y)/(ymax-ymin)*(H-T-B);
 const wrap=waEl('div','wa-plot'),svg=waSvg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':yLabel+' versus '+xLabel});svg.append(waSvg('title',{},yLabel+' versus '+xLabel));
 for(let i=0;i<=4;i++){const y=ymin+(ymax-ymin)*i/4;svg.append(waSvg('line',{x1:L,x2:W-R,y1:Y(y),y2:Y(y),stroke:'#e1e7eb'}),waSvg('text',{x:L-7,y:Y(y)+4,'text-anchor':'end',fill:'#526370','font-size':11},waFmt(y,2)));const x=xmin+(xmax-xmin)*i/4;svg.append(waSvg('text',{x:X(x),y:H-22,'text-anchor':i===0?'start':i===4?'end':'middle',fill:'#526370','font-size':10},time?(xmax-xmin>60*86400000?new Date(x).toLocaleDateString('en-US',{timeZone:'America/Denver',year:'numeric',month:'short',day:xmax-xmin<=400*86400000?'numeric':undefined}):shortDate(x)):waFmt(x,2)));}
 svg.append(waSvg('text',{x:9,y:12,fill:'#526370','font-size':11},yLabel),waSvg('text',{x:W/2,y:H-5,'text-anchor':'middle',fill:'#526370','font-size':11},xLabel));
 for(const [i,s] of series.entries()){const color=s.color||compareColors[i%compareColors.length];const points=s.points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));if(!scatter||s.drawLine)for(const seg of compareSegments(points,s.gap??gap)){if(seg.length>1)svg.append(waSvg('polyline',{points:seg.map(p=>X(p.x)+','+Y(p.y)).join(' '),fill:'none',stroke:color,'stroke-width':2.2,'stroke-dasharray':s.dash||''}));}for(const p of points){const d=waSvg('circle',{cx:X(p.x),cy:Y(p.y),r:points.length>500?1.6:3,fill:color});d.append(waSvg('title',{},(s.label||s.name||'')+' · '+(time?waDateFmt(p.x):waFmt(p.x))+' · '+waFmt(p.y)));svg.append(d);}}
 const line=waSvg('line',{x1:X(cursor??xmin),x2:X(cursor??xmin),y1:T,y2:H-B,stroke:'#8d3c42','stroke-width':2,'stroke-dasharray':'5 3',visibility:cursor===null?'hidden':'visible'});svg.append(line);wrap.append(svg);root.append(wrap);
 const legend=waEl('div','castle-legend');series.forEach((s,i)=>{const k=waEl('span','castle-legend-item'),sw=waEl('i','castle-swatch');sw.style.background=s.color||compareColors[i%compareColors.length];k.append(sw,waEl('span','',s.label||s.name||'Series'));legend.append(k);});root.append(legend);return {cursor:t=>{line.setAttribute('x1',X(t));line.setAttribute('x2',X(t));line.setAttribute('visibility','visible');}};
}
function waMedian(v){return compareMedian(v);}
function waMean(v){return v.length?v.reduce((a,b)=>a+b,0)/v.length:NaN;}
function waRank(v){const a=v.map((x,i)=>({x,i})).sort((a,b)=>a.x-b.x),out=[];for(let i=0;i<a.length;){let j=i+1;while(j<a.length&&a[j].x===a[i].x)j++;for(let k=i;k<j;k++)out[a[k].i]=(i+j+1)/2;i=j;}return out;}
function waRegression(x,y){if(x.length<3||x.length!==y.length)return null;const mx=waMean(x),my=waMean(y),xx=x.reduce((s,v)=>s+(v-mx)**2,0),yy=y.reduce((s,v)=>s+(v-my)**2,0),xy=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0);if(xx<=0||yy<=0)return null;const r=Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))),slope=xy/xx;return {r,r2:r*r,slope,intercept:my-slope*mx};}
function waBins(points,step){const a=new Map();for(const p of points){const k=Math.floor(p.x/step);if(!a.has(k))a.set(k,[]);a.get(k).push(p.y);}return new Map([...a].map(([k,v])=>[k,waMedian(v)]));}
function waPairs(a,b,lag=0){const x=[],y=[],t=[];for(const [k,v] of a)if(b.has(k+lag)){x.push(v);y.push(b.get(k+lag));t.push(k);}return{x,y,t};}
function waPick(root,series,label){if(!series.length){waNotice(root,'No '+label+' series in this window.',true);return null;}if(series.length>1)waNotice(root,'Using the series with the most qualifying observations for '+label+'. Other instruments/ratings are not pooled.');return [...series].sort((a,b)=>b.points.length-a.points.length)[0];}
function waSampleNote(root,h,data){const b=waBounds(h);waNotice(root,'Requested window: '+waDateFmt(b.start)+' to '+waDateFmt(b.end)+'. Native observations where returned; gaps remain missing.');if(data?.sample_interval_hours)waNotice(root,'Source returned sampled records at '+data.sample_interval_hours+' h resolution.',true);if(data?.gauge_errors?.length)waNotice(root,'Partial external history: '+data.gauge_errors.join('; '),true);}
async function waLab(root,id,m,h,check){
 const yid=Number($('waYStation').value),ym=$('waYMetric').value,split=$('waSplit').value;
 if(!waEligible(id,m)||!waEligible(yid,ym)){waNotice(root,'Choose a compatible variable for each axis.',true);return;}
 const [a,b]=await Promise.all([waFetch(id,h),waFetch(yid,h)]);if(!check())return;
 waSampleNote(root,h,a);if(b!==a&&b.gauge_errors?.length)waNotice(root,'Y series partial history: '+b.gauge_errors.join('; '),true);const x=waPick(root,waSeries(id,m,a,h),'X'),y=waPick(root,waSeries(yid,ym,b,h),'Y');if(!x||!y)return;
 if(x.mac&&y.mac&&x.mac===y.mac&&id!==yid)waNotice(root,'The same logger MAC occurs at both stations. These series may not be independent.',true);
 if(id===yid&&m===ym)waNotice(root,'X and Y are the same parameter at the same station; self-correlation is not independent evidence.',true);
 const step=Math.max(1,a.sample_interval_hours||0,b.sample_interval_hours||0)*3600000,A=waBins(x.points,step),B=waBins(y.points,step),p=waPairs(A,B),fit=waRegression(p.x,p.y),rank=waRegression(waRank(p.x),waRank(p.y));
 waNotice(root,'X: '+x.label+' · Y: '+y.label+' · '+(step/3600000)+' h UTC-bin medians. '+p.x.length+' paired bins.');
 waCards(root,[['Paired bins',p.x.length],['Pearson r',waFmt(fit?.r,3)],['Spearman ρ',waFmt(rank?.r,3)],['Linear R²',waFmt(fit?.r2,3)]]);
 if(fit){waNotice(root,'Exploratory OLS: Y = '+waFmt(fit.intercept,4)+' + '+waFmt(fit.slope,4)+' × X. Serial dependence and common seasonality can inflate correlation; no causal or significance claim.');waPlot(root,[{label:'Paired bin medians',points:p.x.map((v,i)=>({x:v,y:p.y[i]}))}],{xLabel:waMetrics[m].label+' ('+waMetrics[m].unit+')',yLabel:waMetrics[ym].label+' ('+waMetrics[ym].unit+')',scatter:true});}
 else waNotice(root,'At least three paired bins with variation in both variables are required.',true);
 const lags=[];for(let l=-Math.floor(24*3600000/step);l<=Math.floor(24*3600000/step);l++){const p=waPairs(A,B,l),f=waRegression(p.x,p.y);if(p.x.length>=8&&f)lags.push({x:l*step/3600000,y:f.r,n:p.x.length});}
 if(lags.length){root.append(waEl('h3','','Lagged correlation'));waPlot(root,[{label:'Pearson r · ≥8 paired bins',points:lags}],{xLabel:'Lag (hours; positive = X earlier)',yLabel:'r'});const best=[...lags].sort((a,b)=>Math.abs(b.y)-Math.abs(a.y))[0];waNotice(root,'Strongest absolute correlation: '+waFmt(best.y,3)+' at '+best.x+' h ('+best.n+' pairs). Exploratory multiple-lag scan; not a travel-time estimate.');}
 root.append(waEl('h3','','Rolling trend · X series'));
 const bins=[...A].sort((a,b)=>a[0]-b[0]),windowBins=Math.max(2,Math.ceil(24*3600000/step)),rolling=[];
 if(step<24*3600000){for(const [k] of bins){const vals=[];for(let j=k-windowBins+1;j<=k;j++)if(A.has(j))vals.push(A.get(j));if(vals.length>=Math.ceil(windowBins/2))rolling.push({x:(k+1)*step,y:waMean(vals)});}
 if(rolling.length){waNotice(root,'Trailing 24-hour mean of X bin medians; at least half the expected bins required. This is not a time-weighted discharge mean.');waPlot(root,[{label:'X bin medians',color:'#8a9eac',points:bins.map(([k,v])=>({x:(k+1)*step,y:v}))},{label:'24-hour rolling mean',color:'#285e78',points:rolling}],{xLabel:'Mountain Time',yLabel:waMetrics[m].unit,time:true,gap:step/3600000*1.5});}
 else waNotice(root,'Insufficient bin coverage for a 24-hour rolling mean.');}else waNotice(root,'Daily samples cannot resolve a 24-hour rolling trend; choose a shorter window.');
 if(split){root.append(waEl('h3','','Before / after '+split));const rows=[];for(const s of [x,y])for(const [label,subset] of [['Before',s.points.filter(p=>waDay(p.x)<split)],['On/after',s.points.filter(p=>waDay(p.x)>=split)]]){const v=subset.map(p=>p.y);rows.push([s.label,label,v.length,waFmt(waMedian(v)),v.length?waFmt(Math.min(...v)):'—',v.length?waFmt(Math.max(...v)):'—']);}waTable(root,['Series','Period','Samples','Median','Minimum','Maximum'],rows);}
}
function waEvents(points,threshold,gap=3){
 const out=[];let current=null;const finish=(clipped)=>{if(!current)return;const a=current.points,peak=a.reduce((p,q)=>q.y>p.y?q:p,a[0]),first=a[0],last=a.at(-1);let integral=0;for(let i=1;i<a.length;i++)integral+=(a[i].x-a[i-1].x)/1000*(a[i].y+a[i-1].y)/2;out.push({first,last,peak,n:a.length,hours:(last.x-first.x)/3600000,rise:peak.x>first.x?(peak.y-first.y)/((peak.x-first.x)/3600000):null,recession:last.x>peak.x?(peak.y-last.y)/((last.x-peak.x)/3600000):null,integral:a.length>=2?integral:null,clipped:clipped||current.clipped,extrap:a.some(p=>p.quality?.startsWith('extrapolated'))});current=null;};
 for(let i=0;i<points.length;i++){const p=points[i],prev=points[i-1],broken=!prev||p.x-prev.x>gap*3600000;if(broken&&current)finish(true);if(p.y>=threshold){if(!current)current={points:[],clipped:broken};current.points.push(p);}else if(current)finish(false);}if(current)finish(true);return out;
}
async function waEventRun(root,id,h,check){
 const m=$('waEventMetric').value,manual=$('waThreshold').value.trim();if(!waEligible(id,m)){waNotice(root,'This station does not provide the selected event variable.',true);return;}
 const d=await waFetch(id,h);if(!check())return;waSampleNote(root,h,d);const series=waSeries(id,m,d,h);if(!series.length){waNotice(root,'No calibrated/rated observations are available. No events inferred.',true);return;}
 for(const s of series){root.append(waEl('h3','',s.label));const vals=s.points.map(p=>p.y),med=waMedian(vals),mad=waMedian(vals.map(v=>Math.abs(v-med))),threshold=manual===''?med+Math.max(3*mad,Math.abs(med)*.25,m==='flow'?.1:.05):Number(manual);if(!Number.isFinite(threshold)){waNotice(root,'Enter a valid threshold.',true);continue;}const e=waEvents(s.points,threshold,waMetrics[m].gap);waCards(root,[['Threshold',waFmt(threshold)+' '+waMetrics[m].unit],['Candidates',e.length],['Observations',s.points.length]]);
 waPlot(root,[s,{label:'Detection threshold',color:'#b14b43',dash:'5 4',gap:Infinity,points:[{x:s.points[0].x,y:threshold},{x:s.points.at(-1).x,y:threshold}]}],{xLabel:'Mountain Time',yLabel:waMetrics[m].unit,time:true,gap:waMetrics[m].gap});waNotice(root,'Event candidates require a threshold exceedance; isolated points are retained but lack duration or volume. The table integrates only above-threshold observed intervals, not total storm runoff or baseflow-separated volume.');
 waTable(root,['Start','Peak time','Peak '+waMetrics[m].unit,'End','Observed span h','Rise /h','Recession /h',...(m==='flow'?['Observed volume ac-ft']:[]),'Quality'],e.map(v=>[waDateFmt(v.first.x),waDateFmt(v.peak.x),waFmt(v.peak.y),waDateFmt(v.last.x),waFmt(v.hours),waFmt(v.rise),waFmt(v.recession),...(m==='flow'?[waFmt(v.integral===null?null:v.integral/43560,3)]:[]),(v.clipped?'Boundary/gap; incomplete':'Observed threshold exit')+(v.extrap?' · extrapolated rating':'')]));}
}
function waScale(v,low,high){if(!Number.isFinite(v))return '#e5e9ec';const f=high===low?.5:Math.max(0,Math.min(1,(v-low)/(high-low)));return 'hsl('+Math.round(210-185*f)+' 58% '+Math.round(85-32*f)+'%)';}
function waDayList(start,end){const out=[];let a=new Date(waDay(start)+'T12:00:00Z'),b=waDay(end);for(let i=0;i<735;i++){const k=a.toISOString().slice(0,10);if(k>b)break;out.push(k);a.setUTCDate(a.getUTCDate()+1);}return out;}
async function waHeat(root,id,m,h,check){
 
 const data=await waFetch(id,h);if(!check())return;waSampleNote(root,h,data);const series=waSeries(id,m,data,h),bounds=waBounds(h);if(!series.length){waNotice(root,'No qualifying observations.',true);return;}
 if(m==='daily'){waNotice(root,'Published daily means do not resolve diurnal patterns. Use Hydrologic calendar.',true);return;}
 for(const s of series){root.append(waEl('h3','',s.label));const bins=new Map();for(const p of s.points){const key=waDay(p.x)+'|'+waHour(p.x);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p.y);}const med=new Map([...bins].map(([k,v])=>[k,waMedian(v)])),vals=[...med.values()],lo=Math.min(...vals),hi=Math.max(...vals);waNotice(root,'Color range: '+waFmt(lo)+' to '+waFmt(hi)+' '+waMetrics[m].unit+' · '+med.size+' populated date/hour cells. Gray = missing. Repeated DST hour pooled.');
 const box=waEl('div','wa-heat'),table=waEl('table'),head=waEl('tr');head.append(waEl('th','','MT date'));for(let h=0;h<24;h++)head.append(waEl('th','',String(h).padStart(2,'0')));table.append(head);
 for(const day of waDayList(bounds.start,bounds.end)){const tr=waEl('tr');tr.append(waEl('th','',day));for(let h=0;h<24;h++){const k=day+'|'+h,v=med.get(k),td=waEl('td');td.style.background=waScale(v,lo,hi);td.title=day+' '+h+':00 · '+(Number.isFinite(v)?waFmt(v)+' '+waMetrics[m].unit+' · '+bins.get(k).length+' samples':'No observations');td.setAttribute('aria-label',td.title);tr.append(td);}table.append(tr);}box.append(table);root.append(box);
 const hours=Array.from({length:24},(_,h)=>{const vals=[...med].filter(([k])=>Number(k.split('|')[1])===h).map(([,v])=>v);return [String(h).padStart(2,'0')+':00',vals.length,waFmt(waMedian(vals))];});waTable(root,['Local hour','Days with observations','Median of date/hour medians'],hours);
 }
}
function waRatingFit(points,offset){const p=points.filter(p=>Number.isFinite(p.h)&&Number.isFinite(p.q)&&p.h>offset&&p.q>0);if(new Set(p.map(v=>v.h)).size<3)return null;const f=waRegression(p.map(v=>Math.log(v.h-offset)),p.map(v=>Math.log(v.q)));if(!f)return null;const a=Math.exp(f.intercept),b=f.slope;if(!Number.isFinite(a)||!Number.isFinite(b)||b<=0)return null;const pred=p.map(v=>a*Math.pow(v.h-offset,b)),rmse=Math.sqrt(waMean(p.map((v,i)=>(v.q-pred[i])**2)));return {a,b,offset,r2:f.r2,rmse,n:p.length};}
const waRatingQ=(h,c)=>{const a=n(c?.coefficient_a),b=n(c?.exponent_b),offset=n(c?.stage_offset_ft);if(a===null||b===null||offset===null)return null;return h<=offset?0:a*Math.pow(h-offset,b);};
async function waRating(root,id,h,check){
 if(SITES[id]?.kind==='gauge'){waNotice(root,'External state gauge: discharge is published by Utah DWRi; no local rating is fitted.');return;}
 if(SITES[id]?.kind!=='creek'||!SITES[id]?.flow){waNotice(root,'No active stream stage–discharge rating is configured for this station. Historical records from a repurposed instrument are not candidate points.');return;}
 const offset=Number($('waOffset').value);if(!Number.isFinite(offset)){waNotice(root,'Enter a valid candidate offset.',true);return;}
 const d=await waFetch(id,168);if(!check())return;
 const allowed=new Set([id]);if(ownerUnlocked&&SITES[id]?.replacement){for(const r of d.rating_measurements||[])if(Number(r.node_num)!==id&&d.stations?.some(s=>s.node_num===r.node_num&&s.station_type==='creek'&&s.station_name?.includes('(historical)')))allowed.add(Number(r.node_num));}
 for(const node of allowed){
 const cat=await fetch('/api/rating-curves?node='+node,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>r.ok?await r.json():null).catch(()=>null);if(!check())return;
 const station=d.stations?.find(s=>Number(s.node_num)===node);root.append(waEl('h3','',node===id?SITES[id].name:'Original installation · historical rating only'));const curve=station?.rating_curve?.active?station.rating_curve:(cat?.curves||[]).find(c=>Number(c.node_num)===node)||null;
 const rawPoints=[...(cat?.points||[]).filter(p=>Number(p.node_num)===node).map(p=>({...p,rating_curve_version:p.curve_version,included_in_rating:p.included})),...(d.rating_measurements||[]).filter(p=>Number(p.node_num)===node)];const pts=[...new Map(rawPoints.map(p=>[(p.rating_curve_version??p.rating_version??p.curve_version??'new')+'|'+p.stage_ft+'|'+(p.observed_discharge_cfs??p.discharge_cfs??p.final_discharge_cfs),p])).values()].map(p=>({h:n(p.stage_ft),q:n(p.observed_discharge_cfs??p.discharge_cfs),quality:p.point_quality||p.point_type||'unspecified',included:p.included_in_rating===true||p.included_in_rating===1,version:p.rating_curve_version??p.rating_version??'',date:p.measured_at??p.measurement_date??''})).filter(p=>p.h!==null&&p.q!==null&&p.q>=0);
 const active=curve?pts.filter(p=>p.included&&Number(p.version)===Number(curve.curve_version)):node===id&&SITES[id]?.replacement?pts.filter(p=>p.included&&!p.version):[];const unique=[...new Map(active.map(p=>[p.h+'|'+p.q,p])).values()];
 if(curve)waCards(root,[['Active version',curve.curve_version],['Coefficient a',waFmt(n(curve.coefficient_a),4)],['Offset ft',waFmt(n(curve.stage_offset_ft),3)],['Exponent b',waFmt(n(curve.exponent_b),4)]]);
 else waNotice(root,'No active local rating. Candidate fitting requires new field measurements.',true);
 const fit=waRatingFit(unique,offset);if(fit)waCards(root,[['Candidate a',waFmt(fit.a,4)],['Candidate b',waFmt(fit.b,4)],['Log-space R²',waFmt(fit.r2,4)],['RMSE cfs',waFmt(fit.rmse,3)],['Fit points',fit.n]]);
 else waNotice(root,'No candidate fit: at least three distinct positive included field stages above the fixed offset and a positive slope are required.');
 if(pts.length){const min=Math.min(...pts.map(p=>p.h)),max=Math.max(...pts.map(p=>p.h)),grid=Array.from({length:60},(_,i)=>min+(max-min)*i/59),series=[{label:'Field points',color:'#24599a',points:pts.map(p=>({x:p.h,y:p.q}))}];if(curve)series.push({label:'Active V'+curve.curve_version,color:'#087d74',points:grid.map(h=>({x:h,y:waRatingQ(h,curve)})).filter(p=>Number.isFinite(p.y))});if(fit)series.push({label:'Candidate (not installed)',color:'#a35b21',points:grid.map(h=>({x:h,y:h<=offset?0:fit.a*Math.pow(h-offset,fit.b)}))});waPlot(root,series,{xLabel:'Local stage (ft)',yLabel:'Discharge (cfs)',scatter:true});}
 waTable(root,['Stage ft','Observed Q','Active fitted Q','Active residual Qobs−Qfit','Candidate fitted Q','Version / inclusion','Quality / date'],pts.map(p=>{const pred=curve&&Number(p.version)===Number(curve.curve_version)?waRatingQ(p.h,curve):null,cv=fit&&p.h>offset?fit.a*Math.pow(p.h-offset,fit.b):null;return [waFmt(p.h,3),waFmt(p.q,3),waFmt(pred,3),waFmt(pred===null?null:p.q-pred,3),waFmt(cv,3),(p.version||'new')+' / '+(p.included?'included':'excluded'),p.quality+' '+p.date];}));}
}
async function waCalendar(root,id,m,h,check){
 const d=await waFetch(id,h);if(!check())return;waSampleNote(root,h,d);const ss=waSeries(id,m,d,h),bounds=waBounds(h);if(!ss.length){waNotice(root,'No qualifying observations.',true);return;}
 for(const s of ss){root.append(waEl('h3','',s.label));const by=new Map();for(const p of s.points){const k=waDay(p.x);if(!by.has(k))by.set(k,[]);by.get(k).push(p.y);}const days=waDayList(bounds.start,bounds.end),values=[...by.values()].map(waMedian),lo=Math.min(...values),hi=Math.max(...values);waNotice(root,by.size+' / '+days.length+' local dates with data. Colors use sample medians ('+waFmt(lo)+' to '+waFmt(hi)+' '+waMetrics[m].unit+'); gray means no observations.');
 const months=[...new Set(days.map(k=>k.slice(0,7)))];for(const month of months){root.append(waEl('h4','',month));const g=waEl('div','wa-month');['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(x=>g.append(waEl('div','muted',x)));const first=new Date(month+'-01T12:00:00Z');for(let i=0;i<first.getUTCDay();i++)g.append(waEl('div'));const total=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();for(let i=1;i<=total;i++){const k=month+'-'+String(i).padStart(2,'0'),v=by.get(k)||[],med=waMedian(v),cell=waEl('div','wa-day');if(!days.includes(k)){cell.style.opacity='.35';}cell.style.background=waScale(med,lo,hi);cell.tabIndex=0;cell.title=k+' · '+v.length+' samples · median '+waFmt(med)+' · min '+waFmt(v.length?Math.min(...v):null)+' · max '+waFmt(v.length?Math.max(...v):null);cell.append(waEl('b','',String(i)),waEl('span','',v.length?waFmt(med,waMetrics[m].dec):'—'));g.append(cell);}root.append(g);}
 waTable(root,['Mountain date','Samples','Median','Min','Max'],days.map(k=>{const v=by.get(k)||[];return [k,v.length,waFmt(waMedian(v)),waFmt(v.length?Math.min(...v):null),waFmt(v.length?Math.max(...v):null)];}));}
}
function waHealthScore(rows,id,end,start=end-168*3600000){
 const own=rows.filter(r=>Number(r.node_num)===id&&r.station_epoch!=='historical'&&Number.isFinite(Date.parse(r.observed_at))&&Date.parse(r.observed_at)<=end&&Date.parse(r.observed_at)>=start),dayCount=Math.max(1,Math.ceil((end-start)/86400000));
 const dates=new Set(own.map(r=>Date.parse(r.observed_at)).filter(t=>t>=start).map(t=>Math.min(dayCount-1,Math.floor((t-start)/86400000))));
 const newest=own.length?Math.max(...own.map(r=>Date.parse(r.observed_at))):null,age=newest===null?null:(end-newest)/3600000;
 const b=own.filter(r=>battery(r)!==null&&end-Date.parse(r.observed_at)<=48*3600000).sort((a,b)=>Date.parse(b.observed_at)-Date.parse(a.observed_at))[0],bp=b?battery(b):null;
 const presence=dates.size/dayCount,fresh=age===null?0:Math.max(0,1-age/48),weight=bp===null?80:100,score=Math.round((50*presence+30*fresh+(bp===null?0:20*bp/100))/weight*100);
 return {score,days:dates.size,dayCount,age,battery:bp,newest,n:own.length};
}
async function waHealth(root,h,check){
 const list=waStations(),{start,end}=waBounds(h),out=[];waNotice(root,'Loading selected histories for '+list.length+' authorized stations. Freshness is evaluated at the selected end date. External gauge requests do not write to the database.');
 for(let i=0;i<list.length;i+=4){const batch=await Promise.all(list.slice(i,i+4).map(async s=>{try{const d=await waFetch(s.id,h);const gauge=SITES[s.id].kind==='gauge';const rows=[...(d.readings||[]),...(d.latest||[])].filter(r=>!gauge||r.telemetry_type==='state_gauge_flow'||r.telemetry_type==='state_gauge_stage');const uniq=[...new Map(rows.map(r=>[String(r.id??r.node_num+'|'+r.telemetry_type+'|'+r.observed_at),r])).values()];if(gauge&&d.gauge_errors?.length&&!uniq.some(r=>Date.parse(r.observed_at)>=start&&Date.parse(r.observed_at)<=end))return {...s,error:true};return {...s,gauge,...waHealthScore(uniq,s.id,end,start),partial:Boolean(d.gauge_errors?.length)};}catch(e){return {...s,error:true};}}));if(!check())return;out.push(...batch);}
 const scored=out.filter(x=>!x.error);waCards(root,[['Stations assessed',scored.length+'/'+list.length],['Median score',waFmt(waMedian(scored.map(s=>s.score)),0)],['No recent observations',scored.filter(s=>s.days===0).length]]);
 waTable(root,['Station','Score /100','Days with data / window','Samples returned','Last observed','Age h','Fresh battery %','Evidence'],out.map(s=>[s.name,s.error?'Unavailable':s.score,s.error?'—':s.days+'/'+s.dayCount,s.error?'—':s.n,waDateFmt(s.newest),waFmt(s.age,1),waFmt(s.battery,0),s.error?'Request failed; not scored':s.gauge?'External source only'+(s.partial?' · partial response':''):s.battery===null?'Battery unavailable; weights normalized':'Telemetry + battery']));
 waNotice(root,'Scores use rolling 24-hour bins across the selected window, not expected packet counts. No assumption of equal radio schedules. A successful request with no observations scores zero; a failed request is unscored. Reboot counts, missed packet rate and battery capacity are not inferred.');
}
async function waReplay(root,m,h,check){
 const ids=Array.from($('waReplayStations').querySelectorAll('input:checked')).map(x=>Number(x.value)).filter(id=>waStations().some(s=>s.id===id)&&waEligible(id,m)).slice(0,6);
 if(!ids.length){waNotice(root,'Select at least one compatible station.',true);return;}
 const results=await Promise.all(ids.map(async id=>{try{return {id,data:await waFetch(id,h)};}catch{return {id,error:true};}}));if(!check())return;
 const {start,end}=waBounds(h),series=results.flatMap((r,i)=>r.error?[]:waSeries(r.id,m,r.data,h).map(s=>({...s,color:compareColors[i],sample:r.data.sample_interval_hours||0})));
 waNotice(root,'Window: '+waDateFmt(start)+' to '+waDateFmt(end)+' · '+results.filter(r=>r.error).length+' failed source request(s).');for(const r of results)if(r.data?.gauge_errors?.length)waNotice(root,'Partial external history: '+r.data.gauge_errors.join('; '),true);waSampleNote(root,h);if(!series.length){waNotice(root,'No observations for replay.',true);return;}
 const controls=waEl('div','wa-replay-controls'),play=waEl('button','','Play'),back=waEl('button','','− step'),next=waEl('button','','+ step'),clock=waEl('strong');for(const b of [play,back,next])b.type='button';controls.append(play,back,next,clock);root.append(controls);
 const slider=waEl('input','wa-replay-slider');slider.type='range';slider.min='0';const steps=Math.min(1000,Math.max(1,Math.ceil(h))),step=(end-start)/steps;slider.max=String(steps);slider.value='0';slider.setAttribute('aria-label','Historical replay time');root.append(slider);
 const plot=waPlot(root,series,{xLabel:'Mountain Time',yLabel:waMetrics[m].unit,time:true,gap:waMetrics[m].gap,cursor:start,axis:{start,end}}),cards=waEl('div');root.append(cards);
 function render(){const t=start+Number(slider.value)*step;clock.textContent=waDateFmt(t);plot?.cursor(t);cards.replaceChildren();waTable(cards,['Station / instrument','Last observation','Value '+waMetrics[m].unit,'Age h','Status'],series.map(s=>{const p=s.points.findLast(p=>p.x<=t),age=p?(t-p.x)/3600000:null,stale=age!==null&&age>Math.max(waMetrics[m].gap,s.sample*1.5);return [s.label,p?waDateFmt(p.x):'—',p&&!stale?waFmt(p.y,waMetrics[m].dec):'—',waFmt(age,1),!p?'Not yet observed':stale?'Stale · last value '+waFmt(p.y):'Observed'];}));}
 slider.addEventListener('input',render);back.onclick=()=>{slider.value=String(Math.max(0,Number(slider.value)-1));render();};next.onclick=()=>{slider.value=String(Math.min(steps,Number(slider.value)+1));render();};play.onclick=()=>{if(waState.replayTimer!==null){waStopReplay();play.textContent='Play';return;}if(Number(slider.value)>=steps)slider.value='0';play.textContent='Pause';waState.replayTimer=setInterval(()=>{if(!check()||Number(slider.value)>=steps){waStopReplay();play.textContent='Play';return;}slider.value=String(Number(slider.value)+1);render();},300);};render();waState.replay={slider};
}
async function waRun(tool){
 if(!waState.open)return;waStopReplay();waState.cache.clear();const token=++waState.token,root=$('wa-'+tool),lab=tool==='lab',id=Number($(lab?'waXStation':'waStation').value),m=$(lab?'waXMetric':'waMetric').value,h=(()=>{try{waState.range=waSelectRange(lab);return waState.range.hours;}catch(e){waState.range=null;return NaN;}})(),yid=lab?Number($('waYStation').value):null,check=()=>waState.open&&token===waState.token&&waStations().some(s=>s.id===id)&&(!lab||waStations().some(s=>s.id===yid));root.replaceChildren();delete root.dataset.completed;if(!Number.isFinite(h)){waNotice(root,'Choose a valid analysis date range up to two years.',true);return;}waNotice(root,'Loading authorized observations…');const button=document.querySelector('[data-wa-run="'+tool+'"]');button.disabled=true;
 try{const content=waEl('div');switch(tool){case 'lab':await waLab(content,id,m,h,check);break;case 'events':await waEventRun(content,id,h,check);break;case 'heat':await waHeat(content,id,m,h,check);break;case 'rating':await waRating(content,id,h,check);break;case 'calendar':await waCalendar(content,id,m,h,check);break;case 'health':await waHealth(content,h,check);break;case 'replay':await waReplay(content,m,h,check);break;case 'agreement':await waAgreement(content,id,h,check);break;case 'duration':await waDuration(content,h,check);break;case 'hysteresis':await waHysteresis(content,id,h,check);break;case 'groundwater':await waGround(content,h,check);break;case 'quality':await waQuality(content,id,h,check);break;case 'report':await waReport(content,id,m,h,check);break;}if(check()){root.replaceChildren(content);root.dataset.completed='Analysis run '+waDateFmt(Date.now())+' · selected window '+waDateFmt(waBounds(h).start)+' to '+waDateFmt(waBounds(h).end)+' · shared station '+(SITES[id]?.name||'unknown')+' · '+(waMetrics[m]?.label||m)+'. Individual series and methods below.';}}catch(e){if(check()){root.replaceChildren();waNotice(root,'Unable to complete analysis: '+String(e.message||e),true);}}finally{button.disabled=false;}
}
$('waToggle').addEventListener('click',()=>waState.open?waClose():waOpen());$('waClose').addEventListener('click',()=>waClose());
for(const id of ['waStation','waMetric','waHours','waStart','waEnd'])$(id).addEventListener('change',()=>{waClear();waRangeControls();waRefreshOptions();});
for(const id of ['waXStation','waXMetric','waYStation','waYMetric','waLabHours','waLabStart','waLabEnd','waSplit'])$(id).addEventListener('change',()=>{waState.token++;$('wa-lab').replaceChildren();delete $('wa-lab').dataset.completed;document.querySelector('[data-wa-run="lab"]').disabled=false;waRangeControls();waRefreshLabOptions();});
document.querySelectorAll('[data-wa-run]').forEach(b=>b.addEventListener('click',()=>waRun(b.dataset.waRun)));
document.querySelectorAll('[data-wa-tool]').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)for(const other of document.querySelectorAll('[data-wa-tool]'))if(other!==d)other.open=false;if(!d.open&&d.dataset.waTool==='replay')waStopReplay();if(d.open&&d.dataset.waTool==='quality')waQualityOptions();const labOpen=Boolean(document.querySelector('[data-wa-tool="lab"]')?.open);$('waSharedControls').hidden=labOpen;$('waMethod').hidden=labOpen;}));

/* Extended research tools; all calculations are client-side using authorized records. */
const waExtra={field:null,fieldToken:0};
function waExtraChoices(){
 const ids=waStations().filter(s=>waEligible(s.id,'flow')),root=$('waDurationStations'),previous=new Set(Array.from(root.querySelectorAll('input:checked')).map(x=>Number(x.value)));root.replaceChildren();
 for(const s of ids){const l=waEl('label','compare-station-choice'),i=waEl('input');i.type='checkbox';i.value=String(s.id);i.checked=previous.size?previous.has(s.id):ids.slice(0,3).some(x=>x.id===s.id);i.addEventListener('change',()=>{if(root.querySelectorAll('input:checked').length>6)i.checked=false;});l.append(i,waEl('span','',s.name));root.append(l);}
 waOptions($('waGroundStream'),[['','No stream comparison'],...ids.map(s=>[s.id,s.name])],$('waGroundStream').value);
}
function waAgreementStats(x,y){if(x.length<2||x.length!==y.length)return null;const d=y.map((v,i)=>v-x[i]),bias=waMean(d),sd=Math.sqrt(d.reduce((s,v)=>s+(v-bias)**2,0)/(d.length-1)),rmse=Math.sqrt(waMean(d.map(v=>v*v)));return {bias,sd,rmse,mae:waMean(d.map(Math.abs)),lo:bias-1.96*sd,hi:bias+1.96*sd,d};}
async function waAgreement(root,id,h,check){
 if(SITES[id]?.kind!=='creek'){waNotice(root,'Choose a stream station with both HOBO and calibrated ultrasonic observations.',true);return;}
 const data=await waFetch(id,h);if(!check())return;waSampleNote(root,h,data);
 const xs=waSeries(id,'hoboStage',data,h),ys=waSeries(id,'ultrasonicStage',data,h);let count=0;
 for(const x of xs)for(const y of ys){if(x.epoch!==y.epoch||x.points[0]?.sourceNode!==y.points[0]?.sourceNode)continue;const p=waPairs(waBins(x.points,3600000),waBins(y.points,3600000)),a=waAgreementStats(p.x,p.y);if(!a)continue;count++;root.append(waEl('h3','',x.label+' vs '+y.source));
 waCards(root,[['Paired hourly bins',p.x.length],['Mean bias (ft)',waFmt(a.bias,3)],['RMSE (ft)',waFmt(a.rmse,3)],['MAE (ft)',waFmt(a.mae,3)],['SD difference (ft)',waFmt(a.sd,3)]]);
 const means=p.x.map((v,i)=>(v+p.y[i])/2),min=Math.min(...means),max=Math.max(...means);
 const line=(label,v,color)=>({label,color,points:[{x:min,y:v},{x:max,y:v}],drawLine:true});
 waPlot(root,[{label:'Paired differences',points:means.map((v,i)=>({x:v,y:a.d[i]}))},line('Mean bias',a.bias,'#087d74'),line('Lower 95% descriptive limit',a.lo,'#a35b21'),line('Upper 95% descriptive limit',a.hi,'#a35b21')],{xLabel:'Mean stage (ft)',yLabel:'Ultrasonic − HOBO (ft)',scatter:true});
 waNotice(root,'Descriptive limits of agreement: '+waFmt(a.lo,3)+' to '+waFmt(a.hi,3)+' ft (bias ± 1.96 sample SD). These are not confidence intervals; repeated hourly samples may be autocorrelated. Verify shared datum before treating bias as sensor error.');
 const times=p.t.map(t=>t*3600000);waPlot(root,[{label:'Paired stage difference',points:times.map((t,i)=>({x:t,y:a.d[i]}))}],{xLabel:'Mountain Time',yLabel:'Difference (ft)',time:true,gap:3});
 }
 if(!count)waNotice(root,'Fewer than two paired hourly bins from the same installation. No agreement statistics calculated.',true);
}
function waDurationCurve(points,gap=3){const weights=[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],hours=(b.x-a.x)/3600000;if(hours>0&&hours<=gap&&a.y>=0&&b.y>=0)weights.push({q:(a.y+b.y)/2,h:hours});}weights.sort((a,b)=>b.q-a.q);const hours=weights.reduce((s,p)=>s+p.h,0);let cumulative=0;const curve=weights.map(p=>{const x=100*cumulative/hours;cumulative+=p.h;return {x,y:p.q,end:100*cumulative/hours};});const quantile=p=>curve.find(v=>v.end>=p)?.y??null;return {hours,curve,quantile,intervals:weights.length};}
async function waDuration(root,h,check){
 const ids=Array.from($('waDurationStations').querySelectorAll('input:checked')).map(x=>Number(x.value)).filter(id=>waStations().some(s=>s.id===id)&&waEligible(id,'flow')).slice(0,6);
 if(!ids.length){waNotice(root,'Select at least one discharge station.',true);return;}
 const results=await Promise.all(ids.map(async id=>{try{return {id,data:await waFetch(id,h)};}catch(e){return {id,error:String(e.message||e)};}}));if(!check())return;const series=[],rows=[];
 for(const [i,r] of results.entries()){const name=waStations().find(s=>s.id===r.id)?.name;if(r.error){rows.push([name,'Unavailable','—','—','—','—','—']);continue;}if(r.data.gauge_errors?.length)waNotice(root,name+': partial external history.',true);const ss=waSeries(r.id,'flow',r.data,h);if(!ss.length)rows.push([name,'No rated flow','—','—','—','—','—']);
 for(const s of ss){const d=waDurationCurve(s.points);rows.push([s.label,d.intervals,waFmt(d.hours,1),waFmt(100*d.hours/h,1)+'%',waFmt(d.quantile(10)),waFmt(d.quantile(50)),waFmt(d.quantile(90))]);if(d.hours){const points=d.curve.flatMap(p=>[{x:p.x,y:p.y},{x:p.end,y:p.y}]);series.push({label:s.label,color:compareColors[i],points});}}
 }waTable(root,['Station / instrument','Intervals','Covered hours','Window coverage','Q10 cfs','Q50 cfs','Q90 cfs'],rows);if(series.length)waPlot(root,series,{xLabel:'Exceedance (%)',yLabel:'Interval-average discharge (cfs)',axis:{start:0,end:100}});waNotice(root,'Q10 is the discharge equaled or exceeded during approximately 10% of covered interval time. Q90 represents lower flows. Gaps and station cutovers reduce coverage; compare common periods and similar coverage.');
}
function waLimbPairs(flowPoints,responsePoints,threshold){
 const A=waBins(flowPoints,3600000),B=waBins(responsePoints,3600000),pairs=[];
 const events=waEvents([...A].map(([k,y])=>({x:k*3600000,y})).sort((a,b)=>a.x-b.x),threshold,1.5);
 for(const e of events){const p=[];for(const [k,q] of A){const t=k*3600000;if(t>=e.first.x&&t<=e.last.x&&B.has(k))p.push({t,x:q,y:B.get(k),limb:t<=e.peak.x?'rising':'falling'});}p.sort((a,b)=>a.t-b.t);pairs.push({event:e,points:p});}return pairs;
}
async function waHysteresis(root,id,h,check){
 const ym=$('waHysteresisY').value,manual=$('waHysteresisThreshold').value.trim();
 if(!waEligible(id,'flow')||!waEligible(id,ym)){waNotice(root,'Choose a creek with rated discharge and the requested water-quality variable.',true);return;}
 const data=await waFetch(id,h);if(!check())return;waSampleNote(root,h,data);
 const xs=waSeries(id,'flow',data,h),ys=waSeries(id,ym,data,h);let loops=0;
 for(const x of xs)for(const y of ys){if(x.epoch!==y.epoch)continue;const vals=x.points.map(p=>p.y),med=waMedian(vals),mad=waMedian(vals.map(v=>Math.abs(v-med))),threshold=manual===''?med+Math.max(.1,3*mad,Math.abs(med)*.25):Number(manual);if(!Number.isFinite(threshold)||threshold<0)continue;
 const found=waLimbPairs(x.points,y.points,threshold);root.append(waEl('h3','',x.label+' vs '+y.source));waNotice(root,'Threshold '+waFmt(threshold)+' cfs; hourly-bin event candidates '+found.length+'.');
 const rows=[];for(const v of found){const rise=v.points.filter(p=>p.limb==='rising'),fall=v.points.filter(p=>p.limb==='falling');rows.push([waDateFmt(v.event.first.x),waFmt(v.event.peak.y),rise.length,fall.length,waFmt(waMedian(rise.map(p=>p.y))),waFmt(waMedian(fall.map(p=>p.y))),v.event.clipped?'Incomplete boundary/gap':'Observed threshold exit']);if(rise.length&&fall.length)loops++;}
 waTable(root,['Event start','Peak cfs','Rising pairs','Falling pairs','Rising median','Falling median','Quality'],rows);
 for(const v of found.filter(v=>v.points.some(p=>p.limb==='rising')&&v.points.some(p=>p.limb==='falling')).sort((a,b)=>b.event.peak.y-a.event.peak.y).slice(0,8)){root.append(waEl('h4','','Event '+waDateFmt(v.event.first.x)+' · peak '+waFmt(v.event.peak.y)+' cfs'));const rise=v.points.filter(p=>p.limb==='rising'),fall=v.points.filter(p=>p.limb==='falling');waPlot(root,[{label:'Rising / peak',color:'#24599a',points:rise},{label:'Falling',color:'#a35b21',points:fall}],{xLabel:'Discharge (cfs)',yLabel:waMetrics[ym].label+' ('+waMetrics[ym].unit+')',scatter:true});waNotice(root,'Points retain phase labels; no loop direction or hysteresis index inferred from sparse or incomplete paired observations.');}
 }if(!loops)waNotice(root,'No event contains observations on both limbs. Sparse pH readings may prevent a defensible hysteresis comparison.',true);
}
function waGroundSeries(data,h){
 const {start,end}=waBounds(h),map=new Map();for(const r of data.readings||[]){if(Number(r.node_num)!==2004386937||!['rugged_troll','mx2001'].includes(r.telemetry_type))continue;const x=Date.parse(r.observed_at),y=mathesonElevation(r);if(!Number.isFinite(x)||x<start||x>end||!Number.isFinite(y))continue;const key=r.telemetry_type+'|'+(r.metrics?.logger_mac||'');if(!map.has(key))map.set(key,{label:r.telemetry_type==='rugged_troll'?'Matheson U18 · Rugged TROLL 100':'Matheson U18 · HOBO MX2001',points:new Map()});map.get(key).points.set(x,{x,y});}return [...map.values()].map(s=>({...s,points:[...s.points.values()].sort((a,b)=>a.x-b.x)}));
}
function waDailyChanges(points){const groups=new Map();for(const p of points){const d=waDay(p.x);if(!groups.has(d))groups.set(d,[]);groups.get(d).push(p.y);}const a=[...groups].sort((a,b)=>a[0].localeCompare(b[0])).map(([day,v])=>({day,v:waMedian(v),n:v.length}));return a.map((p,i)=>({...p,delta:i&&Date.parse(p.day)-Date.parse(a[i-1].day)===86400000?p.v-a[i-1].v:null}));}
async function waGround(root,h,check){
 const id=2004386937,sid=Number($('waGroundStream').value),threshold=Number($('waGroundRise').value);
 if(!waStations().some(s=>s.id===id)){waNotice(root,'No accessible groundwater station.',true);return;}
 if(!Number.isFinite(threshold)||threshold<0){waNotice(root,'Enter a nonnegative daily rise threshold.',true);return;}
 const d=await waFetch(id,h);let stream=null;if(sid&&waStations().some(s=>s.id===sid)&&waEligible(sid,'flow')){try{stream=await waFetch(sid,h);}catch(e){if(check())waNotice(root,'Stream comparison unavailable: '+String(e.message||e),true);}}if(!check())return;waSampleNote(root,h,d);const ss=waGroundSeries(d,h);
 if(!ss.length){waNotice(root,'No calibrated groundwater elevation in this window.',true);return;}waPlot(root,ss,{xLabel:'Mountain Time',yLabel:'Water-surface elevation (ft)',time:true,gap:4});waNotice(root,'Elevation = established top-of-casing elevation − depth to water. No elevation is assigned before a documented sensor-depth installation. No change is calculated across the logger handoff.');
 for(const s of ss){root.append(waEl('h3','',s.label));const daily=waDailyChanges(s.points),changes=daily.filter(p=>p.delta!==null),rises=changes.filter(p=>p.delta>=threshold&&p.delta>0),falls=changes.filter(p=>p.delta<0),v=s.points.map(p=>p.y);waCards(root,[['Samples',v.length],['Min elevation ft',waFmt(Math.min(...v),2)],['Max elevation ft',waFmt(Math.max(...v),2)],['Net observed change ft',waFmt(v.at(-1)-v[0],3)],['Daily rise candidates',rises.length],['Median falling rate ft/day',waFmt(waMedian(falls.map(p=>p.delta)),3)]]);
 waTable(root,['Mountain date','Samples','Median elevation ft','Change ft/day','Interpretation'],daily.map(p=>[p.day,p.n,waFmt(p.v,3),waFmt(p.delta,3),p.delta===null?'No adjacent observed day':p.delta>=threshold&&p.delta>0?'Rise candidate':p.delta<0?'Decline':'Stable / below rise threshold']));
 if(stream)for(const q of waSeries(sid,'flow',stream,h)){const step=86400000,A=waBins(q.points,step),B=waBins(s.points,step),p=waPairs(A,B),fit=waRegression(p.x,p.y);waNotice(root,q.label+' vs well elevation: '+p.x.length+' paired UTC-day medians · Pearson r '+waFmt(fit?.r,3)+'.');const lags=[];for(let lag=-14;lag<=14;lag++){const z=waPairs(A,B,lag),r=waRegression(z.x,z.y);if(z.x.length>=8&&r)lags.push({x:lag,y:r.r,n:z.x.length});}if(lags.length)waPlot(root,[{label:'Daily median correlation',points:lags}],{xLabel:'Lag (days; positive = stream leads well)',yLabel:'Pearson r'});}
 }if(stream?.gauge_errors?.length)waNotice(root,'Stream source has missing external series; paired statistics are partial.',true);
}
function waScreen(values,lo,hi){const valid=values.filter(Number.isFinite);return {n:valid.length,below:lo===null?null:valid.filter(v=>v<lo).length,above:hi===null?null:valid.filter(v=>v>hi).length,median:waMedian(valid),min:valid.length?Math.min(...valid):null,max:valid.length?Math.max(...valid):null};}
async function waFieldCatalog(){
 if(waExtra.field)return waExtra.field;
 const response=await fetch('/api/water-quality',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error('Water-quality archive HTTP '+response.status);const data=await response.json();if(!Array.isArray(data.sites)||!Array.isArray(data.parameters)||!Array.isArray(data.samples))throw Error('Invalid field archive response');waExtra.field=data;return data;
}
async function waQualityOptions(){
 const token=++waExtra.fieldToken,field=$('waQualitySource').value==='field',site=$('waQualitySite'),metric=$('waQualityMetric');site.disabled=!field;
 if(!field){waOptions(metric,[['ph','pH'],['waterTemp','Water temperature · °F'],['groundTemp','Groundwater temperature · °F']],metric.value);return;}
 try{const d=await waFieldCatalog();if(token!==waExtra.fieldToken||!waState.open)return;waOptions(site,d.sites.map(s=>[s.site_id,s.site_name]),site.value);const codes=new Set(d.samples.filter(s=>String(s.site_id)===site.value).flatMap(s=>Object.keys(s.measurements||{})));waOptions(metric,d.parameters.filter(p=>codes.has(p.parameter_code)).map(p=>[p.parameter_code,p.parameter_name+(p.unit?' · '+p.unit:' · unit unspecified')]),metric.value||'ph');}catch(e){if(token===waExtra.fieldToken)waOptions(site,[['','Field archive unavailable']],null);}
}
async function waQuality(root,id,h,check){
 const field=$('waQualitySource').value==='field',metric=$('waQualityMetric').value,lo=n($('waQualityLow').value),hi=n($('waQualityHigh').value);
 if(lo!==null&&hi!==null&&lo>hi){waNotice(root,'Lower value must not exceed upper value.',true);return;}
 let groups=[],unit='',label='',excluded=0;
 if(field){const d=await waFieldCatalog();if(!check())return;const site=d.sites.find(s=>String(s.site_id)===$('waQualitySite').value),p=d.parameters.find(p=>p.parameter_code===metric);if(!site||!p){waNotice(root,'Select a field site and parameter.',true);return;}unit=p.unit||'unit unspecified';label=p.parameter_name;if(!p.unit&&(lo!==null||hi!==null)){waNotice(root,'Threshold screening is disabled for parameters with unspecified units.',true);return;}
 const b=waBounds(h),all=$('waQualityPeriod').value==='all',points=[];for(const s of d.samples){const x=Date.parse(s.sampled_at);if(String(s.site_id)!==String(site.site_id)||!Number.isFinite(x)||(!all&&(x<b.start||x>b.end))||!Object.hasOwn(s.measurements||{},metric))continue;const raw=s.measurements[metric],v=typeof raw==='number'?raw:typeof raw==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim())?Number(raw):NaN;if(!Number.isFinite(v)){excluded++;continue;}points.push({x,y:v,source:s.source_document||''});}points.sort((a,b)=>a.x-b.x);groups=[{label:site.site_name+' · discrete field samples',points}];waNotice(root,'Field archive: '+(all?'all available sampling dates':'selected shared time range')+'. Sample records, including legitimate replicates, remain separate. Source catalog is the existing public water-quality dataset.');}
 else{if(!waEligible(id,metric)){waNotice(root,'Choose a station with the selected continuous water-quality variable.',true);return;}const d=await waFetch(id,h);if(!check())return;waSampleNote(root,h,d);groups=waSeries(id,metric,d,h);unit=waMetrics[metric].unit;label=waMetrics[metric].label;}
 if(excluded)waNotice(root,excluded+' censored or nonnumeric values excluded from numeric statistics; not treated as zero.',true);
 for(const s of groups){root.append(waEl('h3','',s.label));const stats=waScreen(s.points.map(p=>p.y),lo,hi);waNotice(root,stats.n?'Observed range: '+waDateFmt(s.points[0].x)+' to '+waDateFmt(s.points.at(-1).x)+' · screening limits '+(lo===null?'none':waFmt(lo)+' '+unit)+' / '+(hi===null?'none':waFmt(hi)+' '+unit)+'.':'No observed dates.');waCards(root,[['Numeric observations',stats.n],['Median',waFmt(stats.median)+' '+unit],['Minimum',waFmt(stats.min)],['Maximum',waFmt(stats.max)],['Below lower',stats.below??'Not set'],['Above upper',stats.above??'Not set']]);
 if(!stats.n){waNotice(root,'No numeric observations in this selection.',true);continue;}if(field&&metric==='e_coli_mpn_100ml'){const vals=s.points.map(p=>p.y);if(vals.every(v=>v>0)){const gm=Math.exp(waMean(vals.map(Math.log)));waNotice(root,'Descriptive geometric mean: '+waFmt(gm,1)+' '+unit+' across '+vals.length+' positive numeric samples. Not a regulatory averaging-period determination; censored samples were excluded.');}else waNotice(root,'Geometric mean not calculated because one or more numeric samples are nonpositive; no substitution assumed.',true);}const span=[s.points[0].x,s.points.at(-1).x],series=[s];for(const [threshold,description] of [[lo,'Lower screening value'],[hi,'Upper screening value']])if(threshold!==null)series.push({label:description,color:'#a35b21',drawLine:true,gap:Infinity,points:span.map(x=>({x,y:threshold}))});waPlot(root,series,{xLabel:'Mountain Time',yLabel:label+' ('+unit+')',time:true,scatter:field,gap:3});const flagged=s.points.filter(p=>lo!==null&&p.y<lo||hi!==null&&p.y>hi);waNotice(root,'Screening count is sample-based, not duration-based. No designated-use or regulatory assessment is inferred.');if(flagged.length)waTable(root,['Observation time','Value '+unit,'Screening result'],flagged.slice(0,200).map(p=>[waDateFmt(p.x),waFmt(p.y),lo!==null&&p.y<lo?'Below lower':'Above upper']));if(flagged.length>200)waNotice(root,'Showing first 200 flagged observations; counts include all '+flagged.length+'.');}
 if(!groups.length)waNotice(root,'No qualifying series.',true);
}
function waReportSnapshot(root,title,author){
 const body=root.cloneNode(true);body.querySelectorAll('button,input,select,textarea,script,iframe,object,embed').forEach(x=>x.remove());const doc=document.implementation.createHTMLDocument(title);doc.documentElement.lang='en';const style=doc.createElement('style');style.textContent='body{max-width:1100px;margin:38px auto;padding:0 24px;font:14px/1.5 Arial,sans-serif;color:#20313d}h1{color:#285e78;font-size:30px}h2,h3{color:#285e78}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border-bottom:1px solid #d6dde2;text-align:left;padding:7px;vertical-align:top}th{background:#edf2f5}svg{width:100%;height:auto}.wa-stat-grid{display:flex;flex-wrap:wrap;gap:8px}.wa-stat{border:1px solid #d6dde2;padding:10px;min-width:110px}.wa-stat small,.wa-stat strong{display:block}.wa-stat strong{font-size:18px}.castle-legend{display:flex;gap:10px;flex-wrap:wrap}.castle-swatch{display:inline-block;width:15px;height:4px;margin-right:5px}.wa-warning{background:#fff5e8;padding:8px}.wa-table{overflow-wrap:anywhere}.wa-plot{break-inside:avoid}.wa-heat{overflow:auto}.wa-heat table{font-size:9px}.wa-heat td{width:18px;height:12px;padding:0}.wa-month{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;max-width:650px}.wa-day{border:1px solid #ddd;padding:4px}.wa-day b{display:block}.muted{color:#536774}@media print{body{margin:0;max-width:none}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}tr{break-inside:avoid}}';doc.head.append(style);doc.body.append(doc.createElement('h1'));doc.body.firstChild.textContent=title;if(author){const p=doc.createElement('p');p.textContent='Prepared by: '+author;doc.body.append(p);}doc.body.append(doc.importNode(body,true));return '<!doctype html>\n'+doc.documentElement.outerHTML;
}
async function waReport(root,id,m,h,check){
 const title=$('waReportTitle').value.trim()||'Southeastern Utah Watersheds · Scientific monitoring report',author=$('waReportAuthor').value.trim();
 const data=await waFetch(id,h);if(!check())return;const s=waSeries(id,m,data,h),b=waBounds(h),name=waStations().find(x=>x.id===id)?.name||'Station';
 root.append(waEl('h3','',title));if(author)waNotice(root,'Prepared by: '+author);waNotice(root,'Generated '+waDateFmt(Date.now())+' · '+name+' · '+waMetrics[m].label+' · '+waDateFmt(b.start)+' to '+waDateFmt(b.end));waNotice(root,'Access scope: '+(ownerUnlocked?'Authenticated owner view; report may contain private observations.':'Public view.')+' · Source: Southeastern Utah Watersheds authorized telemetry / state gauge feeds.');
 waSampleNote(root,h,data);root.append(waEl('h3','','Methods and limitations'));waNotice(root,waMetrics[m].method+' Statistics describe returned observations; missing values are not imputed. Instrument and rating series remain separate. This is an automated descriptive report, not an independently reviewed scientific conclusion.');
 if(s.length){waTable(root,['Instrument / source','Samples','First observation','Last observation','Median','Min','Max'],s.map(v=>{const y=v.points.map(p=>p.y);return [v.label,y.length,waDateFmt(v.points[0].x),waDateFmt(v.points.at(-1).x),waFmt(waMedian(y)),waFmt(Math.min(...y)),waFmt(Math.max(...y))];}));waPlot(root,s,{xLabel:'Mountain Time',yLabel:waMetrics[m].label+' ('+waMetrics[m].unit+')',time:true,gap:waMetrics[m].gap});}else waNotice(root,'No qualifying observations in the selected window. No statistics or conclusions generated.',true);
 const instrumentation=SITES[id];if(instrumentation){root.append(waEl('h3','','Instrumentation inventory'));waNotice(root,[instrumentation.board,instrumentation.instruments,instrumentation.installed].filter(Boolean).join(' · '));}
 if($('waReportInclude').checked){for(const panel of document.querySelectorAll('[data-wa-tool]')){const tool=panel.dataset.waTool;if(tool==='report'||tool==='replay')continue;const prior=$('wa-'+tool);if(!prior?.dataset.completed||!prior.children.length)continue;const section=waEl('section');section.append(waEl('h3','',panel.querySelector('summary strong')?.textContent||tool));waNotice(section,prior.dataset.completed);const clone=prior.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));section.append(clone);root.append(section);}}
 const html=waReportSnapshot(root,title,author),actions=waEl('div','wa-replay-controls'),download=waEl('button','','Download report (HTML)'),print=waEl('button','','Open printable report / PDF');download.type=print.type='button';const blob=()=>new Blob([html],{type:'text/html;charset=utf-8'});download.onclick=()=>{const u=URL.createObjectURL(blob()),a=document.createElement('a');a.href=u;a.download='watershed-report-'+waDay(Date.now())+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};print.onclick=()=>{const u=URL.createObjectURL(blob()),w=window.open(u,'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(u),60000);};actions.append(download,print);root.append(actions);waNotice(root,'For PDF, open the printable report and use the browser’s Print / Save as PDF. Files remain on your device; no report is uploaded or stored.');
}
$('waQualitySource').addEventListener('change',()=>{waState.token++;$('wa-quality').replaceChildren();delete $('wa-quality').dataset.completed;waQualityOptions();});
$('waQualitySite').addEventListener('change',()=>{waState.token++;$('wa-quality').replaceChildren();delete $('wa-quality').dataset.completed;waQualityOptions();});
for(const [tool,ids] of Object.entries({hysteresis:['waHysteresisY','waHysteresisThreshold'],groundwater:['waGroundStream','waGroundRise'],quality:['waQualityMetric','waQualityPeriod','waQualityLow','waQualityHigh'],report:['waReportTitle','waReportAuthor','waReportInclude']}))for(const id of ids)$(id).addEventListener('change',()=>{waState.token++;$('wa-'+tool).replaceChildren();delete $('wa-'+tool).dataset.completed;document.querySelector('[data-wa-run="'+tool+'"]').disabled=false;});
$('waDurationStations').addEventListener('change',()=>{waState.token++;$('wa-duration').replaceChildren();delete $('wa-duration').dataset.completed;document.querySelector('[data-wa-run="duration"]').disabled=false;});

load();
})();
