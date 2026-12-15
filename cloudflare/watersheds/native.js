import {authorized,boundedJson} from './http.js';
import {KNOWN_STATIONS,PAUSED_INGEST_NODES,MAX_BATCH_SIZE,parseJson,normalizeBodies,nodeNumber,observedIso,telemetryType,temperatureC,radioObject,validate} from '../../lib/ingest-packet.js';
import {runNativeAcceptance} from './native-acceptance.js';

const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export class PacketError extends Error {
 constructor(message,status=400){super(message);this.status=status;}
}
function canonicalJson(value){
 if(Array.isArray(value))return '['+value.map(canonicalJson).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalJson(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
function directBleLegacyId(body){
 const id=body?.packet_id??body?.packetId??body?.id??body?.packet?.id;
 const seconds=Number(body.timestamp),timed=(Number.isFinite(seconds)&&seconds>0&&Number.isFinite(new Date(seconds*1000).getTime()))||(typeof body.observed_at==='string'&&Number.isFinite(Date.parse(body.observed_at)));
 if(body.payload?.source!=='heltec_ble'||id===undefined||id===null||String(id)===''||!timed)return null;
 return `mesh:${body?.from??body?.node_num??body?.sender??'unknown'}:${id}`;
}
export async function packetIdentity(body){
 if(body.type==='mx2501')return 'mx2501:'+nodeNumber(body)+':'+body.packet_id;
 const id=body?.packet_id??body?.packetId??body?.id??body?.packet?.id;
 if(id!==undefined&&id!==null&&String(id)!==''){
  const base=`mesh:${body?.from??body?.node_num??body?.sender??'unknown'}:${id}`;
  // Direct BLE sequence IDs restart after gateway boots; observation time is
  // stable across retries and distinguishes measurements after a restart.
  return directBleLegacyId(body)?base+':ble:'+observedIso(body):base;
 }
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJson(body)));
 return 'sha256:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function normalizePackets(input){
 const bodies=normalizeBodies(input);
 if(!bodies.length)throw new PacketError('Empty request');
 if(bodies.length>MAX_BATCH_SIZE)throw new PacketError(`Maximum ${MAX_BATCH_SIZE} readings`,413);
 const active=[],paused=[];
 // Validate the entire request before any storage is attempted.
 for(const raw of bodies){
  const body=parseJson(raw),node=nodeNumber(body);
  if(PAUSED_INGEST_NODES.has(node)&&!(node===1252758033&&body.type==='device')){paused.push({node_num:node});continue;}
  try{validate(body);}catch(error){throw new PacketError(error.message);}
  active.push(body);
 }
 const received=new Date().toISOString();
 const rows=await Promise.all(active.map(async body=>({
  node_num:nodeNumber(body)===1222051909?1252758033:nodeNumber(body)===1252758033?4294967400:nodeNumber(body),station_name:nodeNumber(body)===1252758033?'SPRK':KNOWN_STATIONS.get(nodeNumber(body)),
  packet_id:await packetIdentity(body),observed_at:observedIso(body),received_at:received,
  ...(directBleLegacyId(body)?{legacy_packet_id:directBleLegacyId(body)} : {}),
  telemetry_type:telemetryType(body),temperature_c:nodeNumber(body)===1252758033?null:temperatureC(body),
  metrics:JSON.stringify(nodeNumber(body)===1252758033?Object.fromEntries(Object.entries(body.payload).filter(([key])=>['battery_level','battery_percent','battery_pct','voltage','battery_voltage'].includes(key))):body.payload),radio:JSON.stringify(radioObject(body)),raw:JSON.stringify(body)
 })));
 return {rows,paused};
}
export async function storeNativePackets(db,rows){
 if(!rows.length)return [];
 const serialized=JSON.stringify(rows);
 if(new TextEncoder().encode(serialized).byteLength>1048576)throw new PacketError('Normalized packet batch too large',413);
 // Materialize the starting ID so per-row triggers cannot move it mid-insert.
 // One JSON parameter supports a full 64-packet request within D1 query/bind limits.
 const sql=`WITH starting AS MATERIALIZED (SELECT next_id AS first_id FROM native_ingest_sequence WHERE id=1)
 INSERT INTO creek_observations(source_id,node_num,station_name,observed_at,received_at,telemetry_type,temperature_c,metrics,radio,raw,packet_id)
 SELECT starting.first_id+CAST(j.key AS INTEGER),json_extract(j.value,'$.node_num'),json_extract(j.value,'$.station_name'),
  json_extract(j.value,'$.observed_at'),json_extract(j.value,'$.received_at'),json_extract(j.value,'$.telemetry_type'),
  json_extract(j.value,'$.temperature_c'),json_extract(j.value,'$.metrics'),json_extract(j.value,'$.radio'),
  json_extract(j.value,'$.raw'),json_extract(j.value,'$.packet_id')
 FROM json_each(?) j CROSS JOIN starting
 WHERE NOT EXISTS(SELECT 1 FROM telemetry_deleted_observations d WHERE json_extract(d.observation,'$.packet_id')=json_extract(j.value,'$.packet_id')
  OR (json_extract(d.observation,'$.packet_id')=json_extract(j.value,'$.legacy_packet_id') AND (json_extract(d.observation,'$.observed_at') IS NULL OR julianday(json_extract(d.observation,'$.observed_at'))=julianday(json_extract(j.value,'$.observed_at')))))
 AND NOT EXISTS(SELECT 1 FROM creek_observations o WHERE o.packet_id=json_extract(j.value,'$.legacy_packet_id') AND o.node_num=json_extract(j.value,'$.node_num') AND o.telemetry_type=json_extract(j.value,'$.telemetry_type') AND julianday(o.observed_at)=julianday(json_extract(j.value,'$.observed_at')))
 ON CONFLICT(packet_id) WHERE packet_id IS NOT NULL DO NOTHING
 RETURNING source_id AS id,node_num,station_name,observed_at,received_at,telemetry_type,temperature_c,metrics,radio`;
 const results=await db.batch([
  db.prepare(`INSERT INTO native_ingest_sequence(id,next_id) SELECT 1,COALESCE(MAX(source_id),0)+1 FROM creek_observations WHERE true
   ON CONFLICT(id) DO UPDATE SET next_id=MAX(next_id,excluded.next_id)`),
  db.prepare(sql).bind(serialized)
 ]);
 return results[1].results.map(r=>({...r,metrics:JSON.parse(r.metrics),radio:JSON.parse(r.radio),duplicate:false}));
}
export async function control(request,env){
 if(!['GET','POST'].includes(request.method))return reply({error:'GET or POST required'},405);
 // Match the existing control endpoint: only the explicit ingest header is accepted.
 if(!await authorized(request,env.INGEST_KEY,'x-ingest-key'))return reply({error:'Unauthorized'},401);
 if(request.method==='GET'){
  const row=await env.DB.prepare('SELECT version,water_enabled,hobo_enabled,authorized_admin_node FROM cc01_gateway_control WHERE id=1').first();
  if(!row)return reply({error:'Control not initialized'},503);
  return reply({...row,water_enabled:Boolean(row.water_enabled),hobo_enabled:Boolean(row.hobo_enabled)});
 }
 const body=await boundedJson(request);
 if(!body||typeof body!=='object'||Array.isArray(body))throw new PacketError('Invalid control request');
 if(body.type==='report'){
  if(typeof body.water_enabled!=='boolean'||typeof body.hobo_enabled!=='boolean'||!Number.isSafeInteger(Number(body.version))||Number(body.version)<0)
   throw new PacketError('Invalid report');
  const result=await env.DB.prepare('UPDATE cc01_gateway_control SET applied_water_enabled=?,applied_hobo_enabled=?,applied_version=?,applied_at=? WHERE id=1 RETURNING id')
   .bind(Number(body.water_enabled),Number(body.hobo_enabled),Number(body.version),new Date().toISOString()).all();
  if(!result.results.length)return reply({error:'Control not initialized'},503);
  return reply({ok:true});
 }
 if(body.type==='event'){
  if(!['water','hobo'].includes(body.sensor)||!['timeout','ble_unavailable','read_failed'].includes(body.status)||!Number.isSafeInteger(Number(body.packet_id))||Number(body.packet_id)<0||Number(body.packet_id)>4294967295)
   throw new PacketError('Invalid station event');
  await env.DB.prepare('INSERT INTO cc01_sensor_events(node_num,sensor,status,packet_id) VALUES(1695962694,?,?,?) ON CONFLICT DO NOTHING')
   .bind(body.sensor,body.status,Number(body.packet_id)).run();
  return reply({ok:true},201);
 }
 throw new PacketError('Unknown request');
}
export async function handleNative(request,env){
 const url=new URL(request.url);
 try{
  if(url.pathname==='/health'&&request.method==='GET'){
   await env.DB.prepare('SELECT 1').first();
   return reply({ok:true,service:'cces-watershed-native-staging',storage:'cloudflare_d1',mode:'isolated_native_test',production_ready:false,alerts:'queued; delivery disabled'});
  }
  if(url.pathname!=='/api/ingest')return reply({error:'Not found'},404);
  // Refuse accidental production use until the remaining migration gates are implemented.
  if(env.NATIVE_STAGING_ONLY!=='true')return reply({error:'Native writer is restricted to isolated staging'},503);
  if(url.searchParams.get('control')==='cc01')return await control(request,env);
  if(request.method!=='POST')return reply({ok:false,error:'POST required'},405);
  const token=(request.headers.get('authorization')||'').startsWith('Bearer ')?request.headers.get('authorization').slice(7):'';
  const bearerRequest=new Request(request.url,{headers:{'x-ingest-key':token}});
  const authRequest=request.headers.has('x-ingest-key')?request:bearerRequest;
  if(!await authorized(authRequest,env.INGEST_KEY,'x-ingest-key'))return reply({ok:false,error:'Unauthorized'},401);
  const {rows,paused}=await normalizePackets(await boundedJson(request));
  if(!rows.length)return reply({ok:true,stored:0,paused:paused.length,paused_nodes:paused});
  const readings=await storeNativePackets(env.DB,rows);
  return reply({ok:true,stored:readings.length,backed_up:0,
   alerts:{processing:'queued',delivery:'disabled_in_staging'},paused:paused.length,
   ...(paused.length?{paused_nodes:paused}:{}),
   ...(readings.length===1?{reading:readings[0]}:readings.length>1?{readings}:{}),
   storage:'cloudflare_d1',mode:'isolated_native_test'
  },201);
 }catch(error){
  if(error instanceof PacketError)return reply({ok:false,error:error.message},error.status);
  if(error instanceof SyntaxError)return reply({ok:false,error:'Malformed JSON'},400);
  if(error instanceof RangeError)return reply({ok:false,error:'Request too large'},413);
  // Never acknowledge a failed D1 transaction or disclose bindings/credentials.
  console.error(JSON.stringify({event:'native_ingest_failed',path:url.pathname,kind:error.name}));
  return reply({ok:false,error:'Storage unavailable; retry the same packet'},503);
 }
}
export default {
 async fetch(request,env,ctx){
  // Explicitly enabled only during isolated deployment acceptance. A health
  // request can start the one-time suite without waiting for cron propagation.
  if(new URL(request.url).pathname==='/health'&&request.method==='GET'&&env.NATIVE_STAGING_ONLY==='true'&&env.RUN_NATIVE_ACCEPTANCE==='true')
   ctx.waitUntil(runNativeAcceptance(env,handleNative).catch(error=>console.error(JSON.stringify({event:'native_acceptance_failed',kind:error.name}))));
  return handleNative(request,env);
 },
 async scheduled(_controller,env){
  if(env.NATIVE_STAGING_ONLY!=='true'||env.RUN_NATIVE_ACCEPTANCE!=='true')return;
  await runNativeAcceptance(env,handleNative);
 }
};
