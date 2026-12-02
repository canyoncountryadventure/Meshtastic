import {all,first} from './app-common.js';
import {storeNativePackets} from './native.js';
export async function saveBackup(env,rows){
 if(!env.BACKUP)throw new Error('Emergency backup is not configured');
 const saved=[];
 for(const row of rows){
  const key='pending:'+row.packet_id;
  const previous=await env.BACKUP.get(key);
  if(!previous)await env.BACKUP.put(key,JSON.stringify({schema:1,row}));
  saved.push({packet_id:row.packet_id,node_num:row.node_num,destination:'cloudflare_d1'});
 }
 return saved;
}
export async function replayBackups(env,limit=25){
 if(!env.BACKUP||env.INGEST_ENABLED!=='true')return {replayed:0};
 const listed=await env.BACKUP.list({prefix:'pending:',limit});let replayed=0;
 for(const key of listed.keys){
  const saved=await env.BACKUP.get(key.name,{type:'json'});if(!saved)continue;
  if(saved.schema!==1||!saved.row?.packet_id||key.name!=='pending:'+saved.row.packet_id)throw new Error('Invalid emergency backup envelope');
  await storeNativePackets(env.DB,[saved.row]);
  const row=await first(env.DB,'SELECT node_num,telemetry_type FROM creek_observations WHERE packet_id=? OR (packet_id=? AND node_num=? AND telemetry_type=? AND julianday(observed_at)=julianday(?))',saved.row.packet_id,saved.row.legacy_packet_id||null,saved.row.node_num,saved.row.telemetry_type,saved.row.observed_at);
  const deleted=row?null:await first(env.DB,"SELECT original_source_id FROM telemetry_deleted_observations WHERE json_extract(observation,'$.packet_id')=? OR (json_extract(observation,'$.packet_id')=? AND (json_extract(observation,'$.observed_at') IS NULL OR julianday(json_extract(observation,'$.observed_at'))=julianday(?)))",saved.row.packet_id,saved.row.legacy_packet_id||null,saved.row.observed_at);
  if(row?.node_num===saved.row.node_num&&row?.telemetry_type===saved.row.telemetry_type||deleted){await env.BACKUP.delete(key.name);replayed++;}
 }
 return {replayed,more:!listed.list_complete};
}
