// Dedicated one-way hourly export. No public HTTP endpoint.
const N={1949224949:"Pack Creek",1683604927:"Mill Creek",1695962694:"South Cottonwood Creek",2004386937:"Matheson"};
const SCI=["absolute_pressure_psi","atmospheric_pressure_psi","gauge_pressure_psi","barometric_altimeter_inhg","barometric_match","barometric_method","barometric_site_elevation_ft","barometric_station","water_level_basis","sensor_depth_below_casing_ft","field_observation","temperature_raw","logger_model"];
const FROM="2026-12-02T08:00:00Z",TO="2026-12-02T21:00:00Z";
const MIN=2000000000000;
const cols={observations:"source_id,station,observed_at,received_at,instrument,stage_ft,temperature_c,temperature_f,discharge_cfs,rating_curve_version,rating_extrapolated,distance_mm,distance_valid,stage_calibrated,groundwater_level_ft,scientific_measurements",rating_curves:"station,version,coefficient_a,exponent_b,stage_offset_ft,valid_stage_min_ft,valid_stage_max_ft,provisional,active,equation_type,effective_date",rating_points:"station,curve_version,stage_ft,discharge_cfs,observed_discharge_cfs,point_quality,measurement_date,measurement_time_local,included"};
const num=v=>v===null||v===undefined||v===""||typeof v==="boolean"||!Number.isFinite(Number(v))?null:Number(v);
const bool=v=>v===true||v===1||v==="true"?true:v===false||v===0||v==="false"?false:null;
const parse=v=>typeof v==="string"?JSON.parse(v):v;
const d1=async(e,q,...p)=>(await e.SOURCE.prepare(q).bind(...p).all()).results;
async function pg(e,q,p=[]){
 if(!e.NEON_URL)throw Error("NEON_URL secret is not configured");
 const u=new URL(e.NEON_URL);
 if(u.username!=="cf_paul_sync"||u.hostname!=="ep-delicate-wave-au5gn6mp.c-10.us-east-1.aws.neon.tech"||u.pathname!=="/moab_watersheds")throw Error("Unexpected destination role/database");
 const r=await fetch("https://"+u.hostname+"/sql",{method:"POST",headers:{"Content-Type":"application/json","Neon-Connection-String":e.NEON_URL,"Neon-Raw-Text-Output":"true","Neon-Array-Mode":"false"},body:JSON.stringify({query:q,params:p.map(v=>v===null?null:String(v))})});
 const j=await r.json();if(!r.ok||!Array.isArray(j.rows))throw Error("Neon query failed: "+r.status+" "+String(j.code||""));return j.rows;
}
export function sanitize(r,curves){
 const id=Number(r.node_num),t=r.telemetry_type,m=parse(r.metrics),when=Date.parse(r.observed_at);
 const stream=(id===1949224949||id===1683604927)&&t==="mx2001",ultra=id===1695962694&&t==="water_distance",math=id===2004386937&&["mx2001","environment","rugged_troll"].includes(t);
 if(!Number.isSafeInteger(Number(r.source_id))||Number(r.source_id)<MIN||!Number.isFinite(when)||!Number.isFinite(Date.parse(r.received_at))||!(stream||ultra||math)||id===1683604927&&when>=Date.parse(FROM)&&when<=Date.parse(TO))throw Error("Rejected non-approved observation");
 const row={source_id:Number(r.source_id),station:N[id],observed_at:r.observed_at,received_at:r.received_at,instrument:{mx2001:"MX2001",water_distance:"Ultrasonic",environment:"Environment",rugged_troll:"Rugged Troll"}[t]};
 if(math||stream){row.temperature_c=num(m.temperature_c??m.temperature??r.temperature_c);row.temperature_f=num(m.temperature_f)??(row.temperature_c===null?null:row.temperature_c*9/5+32)}
 if(math){row.groundwater_level_ft=num(m.water_level_ft);row.scientific_measurements={};for(const k of SCI){const v=m[k];if(v!==null&&["string","number","boolean"].includes(typeof v))row.scientific_measurements[k]=v}return row}
 if(stream)row.stage_ft=num(m.water_level_ft);
 else{row.distance_valid=bool(m.distance_valid);row.stage_calibrated=bool(m.stage_calibrated);row.distance_mm=row.distance_valid===false?null:num(m.distance_mm);row.stage_ft=row.distance_valid===false||row.stage_calibrated===false?null:num(m.water_level_ft)??(num(m.stage_mm)===null?null:num(m.stage_mm)/304.8)}
 const c=curves.find(x=>x.station===row.station);if(!c)throw Error("Missing approved rating");row.rating_curve_version=c.version;const h=row.stage_ft;
 if(h!==null){row.rating_extrapolated=(c.valid_stage_min_ft!==null&&h<c.valid_stage_min_ft)||(c.valid_stage_max_ft!==null&&h>c.valid_stage_max_ft);row.discharge_cfs=h<0?null:c.coefficient_a*Math.pow(Math.max(0,h-c.stage_offset_ft),c.exponent_b);if(row.discharge_cfs!==null&&!Number.isFinite(row.discharge_cfs))throw Error("Invalid CFS")}
 return row;
}
async function ratings(e){
 const ids="1949224949,1683604927,1695962694";
 const raw=await d1(e,"SELECT node_num,rating_curve FROM creek_stations WHERE node_num IN ("+ids+")");
 const curves=raw.map(r=>{const c=parse(r.rating_curve),t=c.equation_type||c.method||"power_offset";return {station:N[r.node_num],version:num(c.curve_version),coefficient_a:num(c.coefficient_a),exponent_b:num(c.exponent_b),stage_offset_ft:num(c.stage_offset_ft)??0,valid_stage_min_ft:num(c.valid_stage_min_ft),valid_stage_max_ft:num(c.valid_stage_max_ft),provisional:c.provisional===true||t.includes("provisional"),active:c.active===true,equation_type:t,effective_date:c.effective_date||null}});
 if(curves.length!==3||curves.some(c=>!c.active||!Number.isInteger(c.version)||!(c.coefficient_a>0)||!(c.exponent_b>0)))throw Error("Invalid rating configuration");
 const a=await d1(e,"SELECT node_num,curve_version,stage_ft,observed_discharge_cfs,final_discharge_cfs,point_type,measurement_date,measurement_time_local FROM archived_rating_points WHERE node_num IN ("+ids+") AND included=1");
 const m=await d1(e,"SELECT node_num,stage_ft,discharge_cfs,observed_discharge_cfs,point_quality,measurement_date,measurement_time_local,rating_curve_version,rating_version FROM creek_rating_measurements WHERE node_num IN ("+ids+") AND included_in_rating=1");
 const l=await d1(e,"SELECT node_num,stage_ft,observed_discharge_cfs,estimated_discharge_cfs,measurement_quality,measurement_time FROM creek_rating_points WHERE node_num IN ("+ids+")");
 const points=[];
 for(const c of curves){
  const id=Number(Object.keys(N).find(k=>N[k]===c.station)),ar=a.filter(r=>Number(r.node_num)===id&&Number(r.curve_version)===c.version),me=m.filter(r=>Number(r.node_num)===id&&Number(r.rating_curve_version??r.rating_version)===c.version);
  const use=ar.length?ar.map(r=>({stage_ft:r.stage_ft,discharge_cfs:r.final_discharge_cfs,observed_discharge_cfs:r.observed_discharge_cfs,point_quality:r.point_type,measurement_date:r.measurement_date,measurement_time_local:r.measurement_time_local})):me.length?me:id===1695962694&&c.version===2?l.filter(r=>Number(r.node_num)===id).map(r=>({stage_ft:r.stage_ft,discharge_cfs:r.observed_discharge_cfs??r.estimated_discharge_cfs,observed_discharge_cfs:r.observed_discharge_cfs,point_quality:r.measurement_quality,measurement_date:r.measurement_time?.slice(0,10)||null})):null;
  if(!use?.length)throw Error("Missing version-specific rating points: "+c.station);
  const p=new Map();for(const r of use){if(num(r.stage_ft)===null)throw Error("Invalid rating point");p.set(r.stage_ft,{station:c.station,curve_version:c.version,stage_ft:num(r.stage_ft),discharge_cfs:num(r.discharge_cfs),observed_discharge_cfs:num(r.observed_discharge_cfs),point_quality:r.point_quality??null,measurement_date:r.measurement_date??null,measurement_time_local:r.measurement_time_local??null,included:true})}points.push(...p.values())
 }
 return {curves,points};
}
function upsert(tbl,keys,src){const c=cols[tbl],a=c.split(",").filter(x=>!keys.includes(x));return "INSERT INTO paul_share."+tbl+" AS old ("+c+") SELECT "+c+" FROM "+src+" ON CONFLICT("+keys.join(",")+") DO UPDATE SET "+a.map(x=>x+"=EXCLUDED."+x).join(",")+",updated_at=clock_timestamp() WHERE ("+a.map(x=>"old."+x).join(",")+") IS DISTINCT FROM ("+a.map(x=>"EXCLUDED."+x).join(",")+") RETURNING 1"}
export async function sync(e){
 const s=await pg(e,"SELECT last_source_id FROM paul_share.sync_status WHERE singleton=true");
 let cursor=Number(s[0]?.last_source_id??MIN-1);
 if(!Number.isSafeInteger(cursor)||cursor<MIN-1)throw Error("Invalid export cursor");
 const {curves,points}=await ratings(e);let total=0;
 for(let i=0;i<5;i++){
  const raw=await d1(e,"SELECT source_id,node_num,observed_at,received_at,telemetry_type,temperature_c,metrics FROM creek_observations WHERE source_id>? AND source_id>=2000000000000 AND ((node_num IN (1949224949,1683604927) AND telemetry_type='mx2001') OR (node_num=1695962694 AND telemetry_type='water_distance') OR (node_num=2004386937 AND telemetry_type IN ('mx2001','environment','rugged_troll'))) AND NOT(node_num=1683604927 AND julianday(observed_at) BETWEEN julianday(?) AND julianday(?)) ORDER BY source_id LIMIT 500",cursor,FROM,TO);
  const rows=raw.map(r=>sanitize(r,curves)),next=rows.at(-1)?.source_id??cursor;
  const q="WITH c AS (SELECT * FROM jsonb_populate_recordset(NULL::paul_share.rating_curves,$1::jsonb)),p AS (SELECT * FROM jsonb_populate_recordset(NULL::paul_share.rating_points,$2::jsonb)),o AS (SELECT * FROM jsonb_populate_recordset(NULL::paul_share.observations,$3::jsonb)),retired AS (UPDATE paul_share.rating_curves AS old SET active=false,updated_at=clock_timestamp() WHERE old.active AND EXISTS(SELECT 1 FROM c WHERE c.station=old.station AND c.version<>old.version) RETURNING 1),wc AS ("+upsert("rating_curves",["station","version"],"c")+"),wp AS ("+upsert("rating_points",["station","curve_version","stage_ft"],"p")+"),wo AS (INSERT INTO paul_share.observations ("+cols.observations+") SELECT "+cols.observations+" FROM o ON CONFLICT(source_id) DO NOTHING RETURNING 1),s AS (INSERT INTO paul_share.sync_status(singleton,last_success_at,inserted_or_updated,last_source_id) VALUES(true,clock_timestamp(),(SELECT count(*) FROM wo),$4::bigint) ON CONFLICT(singleton) DO UPDATE SET last_success_at=EXCLUDED.last_success_at,inserted_or_updated=EXCLUDED.inserted_or_updated,last_source_id=GREATEST(paul_share.sync_status.last_source_id,EXCLUDED.last_source_id) RETURNING last_source_id) SELECT (SELECT count(*) FROM wo) AS inserted,(SELECT last_source_id FROM s) AS cursor";
  const result=await pg(e,q,[JSON.stringify(curves),JSON.stringify(points),JSON.stringify(rows),next]);total+=Number(result[0].inserted);cursor=Number(result[0].cursor);if(raw.length<500)break;
 }
 return {inserted:total,cursor};
}
export default {fetch(){return new Response("Not found",{status:404})},async scheduled(event,env){const result=await sync(env);console.log(JSON.stringify({event:"paul_share_sync",...result}))}};