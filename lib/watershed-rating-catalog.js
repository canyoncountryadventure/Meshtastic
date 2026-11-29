// Watershed calibration catalog: read-only. Never run legacy runtime migrations.
export function stationCurves(stations){
 return stations.filter(s=>s.rating_curve?.active===true).map(s=>({...s.rating_curve,node_num:s.node_num,station_name:s.station_name}));
}
export async function readWatershedRatingCatalog(sql,node=null,loadMillPoints=async()=>[]){
 const stations=await sql`SELECT node_num,station_name,rating_curve FROM creek_stations
  WHERE enabled AND rating_curve IS NOT NULL AND (${node}::bigint IS NULL OR node_num=${node}::bigint)`;
 const curves=stationCurves(stations), byNode=new Map(curves.map(c=>[Number(c.node_num),c]));
 const raw=await sql`SELECT node_num,stage_ft,discharge_cfs,observed_discharge_cfs,measurement_date,measurement_time_local,point_quality,included_in_rating,COALESCE(rating_curve_version,rating_version) AS curve_version,notes,entry_key
  FROM creek_rating_measurements WHERE included_in_rating IS TRUE AND (${node}::bigint IS NULL OR node_num=${node}::bigint)
  ORDER BY (rating_curve_version IS NOT NULL) DESC,point_id`;
 const points=new Map();
 for(const r of raw){
  const c=byNode.get(Number(r.node_num));if(!c||Number(r.curve_version)!==Number(c.curve_version))continue;
  const k=r.node_num+':'+r.stage_ft;if(points.has(k))continue;
  points.set(k,{node_num:r.node_num,curve_version:c.curve_version,measurement_date:r.measurement_date,measurement_time_local:r.measurement_time_local,stage_ft:r.stage_ft,observed_discharge_cfs:r.observed_discharge_cfs,final_discharge_cfs:r.discharge_cfs,point_type:r.point_quality,included:true,notes:r.notes});
 }
 // Cottonwood's observed field points live in its original calibration table.
 if(byNode.has(1695962694)){
  const rows=await sql`SELECT node_num,stage_ft,observed_discharge_cfs,measurement_time,measurement_quality,notes FROM creek_rating_points WHERE node_num=1695962694 AND observed_discharge_cfs IS NOT NULL ORDER BY measurement_time`;
  const c=byNode.get(1695962694);
  for(const r of rows){const k=r.node_num+':'+r.stage_ft;if(points.has(k))continue;const date=new Date(r.measurement_time);points.set(k,{node_num:r.node_num,curve_version:c.curve_version,measurement_date:date.toISOString().slice(0,10),measurement_time_local:new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',hour:'2-digit',minute:'2-digit',hour12:false,timeZoneName:'short'}).format(date),stage_ft:r.stage_ft,observed_discharge_cfs:r.observed_discharge_cfs,final_discharge_cfs:r.observed_discharge_cfs,point_type:r.measurement_quality,included:true,notes:r.notes})}
 }
 // Mill v2's three exact accepted points still reside in the central legacy rating archive.
 // The equation itself is always read from the watershed station; never activate a legacy curve.
 let warning;
 if(byNode.has(1683604927)){
  try{const mill=(await loadMillPoints()).filter(p=>Number(p.node_num)===1683604927&&Number(p.curve_version)===Number(byNode.get(1683604927).curve_version));if(!mill.length)throw Error('No matching archived points');for(const p of mill)points.set(p.node_num+':'+p.stage_ft,p)}
  catch{warning='Mill Creek archived calibration points unavailable; current discharge curve retained.'}
 }
 return {curves,points:[...points.values()].sort((a,b)=>Number(a.node_num)-Number(b.node_num)||Number(a.stage_ft)-Number(b.stage_ft)),warning};
}
