import {currentStationReading} from '../../lib/private-station-policy.js';
import {all,parse} from '../watersheds/app-common.js';
import {phHistory} from '../watersheds/app-data.js';

const types=['environment','device','mx2001','mx2501','water_distance','soil','rock_test','rugged_troll'];
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});

export async function watershedSummary(env,actor){
 if(actor?.role!=='admin')return json({error:'Forbidden'},403);
 if(!env.WATERSHED_DB)return json({error:'Watershed feed unavailable'},503);
 try{
  const stations=await all(env.WATERSHED_DB,'SELECT node_num,station_name,waterbody,station_type FROM creek_stations WHERE enabled=1 ORDER BY station_name');
  const rows=await all(env.WATERSHED_DB,`WITH types(type) AS(SELECT value FROM json_each(?))
   SELECT o.node_num,o.telemetry_type,o.observed_at,o.received_at,o.temperature_c,o.metrics
   FROM creek_stations s CROSS JOIN types t JOIN creek_observations o ON o.source_id=(
    SELECT x.source_id FROM creek_observations x WHERE x.node_num=s.node_num AND x.telemetry_type=t.type ORDER BY x.observed_at DESC,x.source_id DESC LIMIT 1)
   WHERE s.enabled=1 ORDER BY o.node_num,o.telemetry_type`,JSON.stringify(types));
  return json({stations:stations.map(s=>({...s,latest:rows.filter(r=>r.node_num===s.node_num&&currentStationReading(r)).map(({node_num,...r})=>({...r,metrics:parse(r.metrics)}))})),public_only:false,backup_active:false,storage:'cloudflare_d1'});
 }catch{return json({error:'Watershed feed unavailable'},503);}
}

export async function watershedPh(env,actor,hours){
 if(actor?.role!=='admin')return json({error:'Forbidden'},403);
 if(![12,24,168,720].includes(hours))return json({error:'Invalid hours'},400);
 if(!env.WATERSHED_DB)return json({error:'pH feed unavailable'},503);
 try{return json(await phHistory(env.WATERSHED_DB,1949224949,hours));}
 catch{return json({error:'pH feed unavailable'},503);}
}
