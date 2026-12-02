import catalog from './catalog.json' with {type:'json'};
import {rateReadings} from '../../lib/watershed-rating.js';
import {PRIVATE_STATION_IDS} from '../../lib/private-station-policy.js';

const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}});
const quote=value=>'"'+value.replaceAll('"','""')+'"';
const privateNodes=new Set(PRIVATE_STATION_IDS);
const UPSTREAM='https://meshtastic-ecru.vercel.app';
const MAX_BYTES=1048576;

export async function authorized(request,expected,header='x-migration-key'){
 if(!expected)return false;
 const supplied=request.headers.get(header)||'';
 const hashes=await Promise.all([supplied,expected].map(s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
 const a=new Uint8Array(hashes[0]),b=new Uint8Array(hashes[1]);let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
 return supplied.length>0&&diff===0;
}
export async function boundedJson(request){
 if(Number(request.headers.get('content-length'))>MAX_BYTES)throw new RangeError('Request too large');
 const reader=request.body?.getReader();if(!reader)throw new Error('Missing body');
 const chunks=[];let size=0;
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();throw new RangeError('Request too large');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 return JSON.parse(new TextDecoder().decode(bytes));
}
export function normalizeValue(value,column){
 if(value===undefined||value===null)return null;
 if(column.data_type==='boolean'){if(value===true||value===1||value==='t'||value==='true')return 1;if(value===false||value===0||value==='f'||value==='false')return 0;throw new Error('Invalid boolean');}
 if(['json','jsonb'].includes(column.data_type))return typeof value==='string'?JSON.stringify(JSON.parse(value)):JSON.stringify(value);
 if(['bigint','integer','smallint'].includes(column.data_type)){const n=Number(value);if(!Number.isSafeInteger(n))throw new Error('Integer outside safe range');return n;}
 if(['numeric','real','double precision'].includes(column.data_type)){const n=Number(value);if(!Number.isFinite(n))throw new Error('Invalid number');return n;}
 if(column.data_type==='timestamp with time zone'){
  const exact=String(value).match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?(?:Z|\+00(?::?00)?)$/);
  if(exact)return exact[1]+'T'+exact[2]+'.'+(exact[3]||'').padEnd(6,'0')+'Z';
  const d=new Date(value);if(!Number.isFinite(d.getTime()))throw new Error('Invalid timestamp');return d.toISOString().replace(/(\.\d{3})Z$/,'$1000Z');
 }
 return String(value);
}
export function importStatement(table,row){
 const columns=catalog.groups[table],keys=catalog.pkeys[table];
 if(!columns||!keys?.length)throw new Error('Unsupported table');
 if(Object.keys(row).some(k=>!columns.some(c=>c.column_name===k)))throw new Error('Unknown column');
 const values=columns.map(c=>normalizeValue(row[c.column_name],c));
 const changed=columns.filter(c=>!keys.includes(c.column_name));
 return {sql:`INSERT INTO ${quote(table)} (${columns.map(c=>quote(c.column_name)).join(',')}) VALUES (${columns.map(()=>'?').join(',')}) ON CONFLICT (${keys.map(quote).join(',')}) ${changed.length?'DO UPDATE SET '+changed.map(c=>`${quote(c.column_name)}=excluded.${quote(c.column_name)}`).join(','):'DO NOTHING'}`,values};
}
async function importRows(db,table,rows){
 const columns=catalog.groups[table];if(!columns)throw new Error('Unsupported table');
 const perStatement=Math.max(1,Math.floor(100/columns.length));
 if(!Array.isArray(rows)||rows.length>Math.min(200,perStatement*40))throw new Error('Import batch too large');
 const statements=[];
 for(let i=0;i<rows.length;i+=perStatement){
  const group=rows.slice(i,i+perStatement).map(row=>importStatement(table,row));
  const [insert,conflict]=group[0].sql.split(' ON CONFLICT '),values=group.flatMap(s=>s.values);
  const prefix=insert.slice(0,insert.indexOf(' VALUES ')+8),placeholders='('+columns.map(()=>'?').join(',')+')';
  statements.push(db.prepare(prefix+group.map(()=>placeholders).join(',')+' ON CONFLICT '+conflict).bind(...values));
 }
 if(statements.length)await db.batch(statements);
 return rows.length;
}
async function health(db,key,value){await db.prepare('INSERT INTO migration_health(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at').bind(key,JSON.stringify(value),new Date().toISOString()).run();}
async function pg(env,query,params=[]){
 if(!env.NEON_SOURCE_DSN)throw new Error('Source connection missing');
 const host=new URL(env.NEON_SOURCE_DSN).hostname;
 if(!/^[a-z0-9.-]+\.neon\.tech$/.test(host))throw new Error('Unexpected source host');
 const response=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':env.NEON_SOURCE_DSN,'Neon-Raw-Text-Output':'false','Neon-Array-Mode':'false'},body:JSON.stringify({query,params}),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('Source database unavailable');
 const data=await response.json();if(!Array.isArray(data.rows))throw new Error('Unexpected source response');return data.rows;
}
export async function synchronize(env){
 const started=Date.now();
 // Only runs after the complete baseline is verified. New rows are copied by
 // monotonically increasing received IDs, independent of sensor timestamps.
 const ready=await env.DB.prepare("SELECT value FROM migration_health WHERE key='baseline_verified'").first();
 if(ready?.value!=='true')return {ok:true,status:'baseline_pending'};
 const current=await env.DB.prepare('SELECT COALESCE(MAX(source_id),0) AS id FROM creek_observations').first();
 const rows=await pg(env,'SELECT * FROM creek_observations WHERE source_id>$1 ORDER BY source_id LIMIT 200',[String(current.id)]);
 for(let i=0;i<rows.length;i+=50)await importRows(env.DB,'creek_observations',rows.slice(i,i+50));
 // Replicate current configuration and recent corrections. No alerts are
 // evaluated or sent by the replica, and source data is never changed.
 for(const table of ['creek_stations','cc01_gateway_control','cc01_sensor_events','creek_rating_measurements','creek_rating_points','qaqc_settings','qaqc_reviews']){
  const keys=catalog.pkeys[table].map(quote).join(',');
  const configRows=await pg(env,`SELECT * FROM ${quote(table)} ORDER BY ${keys} LIMIT 500`);
  for(let i=0;i<configRows.length;i+=50)await importRows(env.DB,table,configRows.slice(i,i+50));
 }
 const recent=await pg(env,"SELECT * FROM creek_observations WHERE received_at>NOW()-INTERVAL '2 hours' ORDER BY source_id DESC LIMIT 200");
 for(let i=0;i<recent.length;i+=50)await importRows(env.DB,'creek_observations',recent.slice(i,i+50));
 // Source-side deletions are explicit tombstones. Apply them only to this
 // replica; retain the deletion archive and the independently saved baseline.
 const deleted=await pg(env,'SELECT * FROM telemetry_deleted_observations ORDER BY original_source_id LIMIT 500');
 for(let i=0;i<deleted.length;i+=50){
  const chunk=deleted.slice(i,i+50);await importRows(env.DB,'telemetry_deleted_observations',chunk);
  await env.DB.batch(chunk.map(row=>env.DB.prepare('DELETE FROM creek_observations WHERE source_id=?').bind(Number(row.original_source_id))));
 }
 const result={ok:true,copied:rows.length,reconciled:recent.length,duration_ms:Date.now()-started,source_max:rows.at(-1)?.source_id||current.id};
 await health(env.DB,'sync',result);console.log(JSON.stringify({event:'watershed_shadow_sync',...result}));return result;
}
function decode(row){return {...row,metrics:JSON.parse(row.metrics||'{}'),radio:JSON.parse(row.radio||'{}')};}
async function readings(request,env){
 if(request.method!=='GET')return json({ok:false,error:'GET required'},405);
 const params=new URL(request.url).searchParams,node=params.get('node');
 if(node!==null&&privateNodes.has(Number(node)))return json({ok:false,error:'Private station login required'},403);
 const ready=await env.DB.prepare("SELECT value FROM migration_health WHERE key='baseline_verified'").first();
 if(ready?.value!=='true')return json({ok:false,error:'Migration verification in progress'},503);
 const requested=Number(params.get('hours')||168),hours=[6,12,24,72,168,336,720,1440,2160,8760].includes(requested)?requested:168;
 const rawStations=(await env.DB.prepare('SELECT node_num,station_name,waterbody,station_type,rating_curve FROM creek_stations WHERE enabled=1 ORDER BY station_name').all()).results.filter(s=>!privateNodes.has(Number(s.node_num)));
 const stations=rawStations.map(s=>({...s,rating_curve:s.rating_curve?JSON.parse(s.rating_curve):null}));
 const visible=stations.map(s=>Number(s.node_num));if(!visible.length)return json({ok:true,hours,stations:[],readings:[],recent:[],latest:[],sensor_events:[],cc01_polling:null,sample_interval_hours:null});
 const filter='o.node_num IN ('+visible.map(()=>'?').join(',')+')';
 const base=`SELECT o.source_id AS id,o.node_num,s.station_name,o.observed_at,o.received_at,o.telemetry_type,o.temperature_c,o.metrics,o.radio FROM creek_observations o JOIN creek_stations s USING(node_num) WHERE ${filter}`;
 const bucket=hours>=8760?86400:hours>=2160?21600:hours>=1440?7200:0;
 const historySql=bucket?`WITH ranked AS(SELECT o.*,ROW_NUMBER() OVER(PARTITION BY o.node_num,o.telemetry_type,CAST(unixepoch(o.observed_at)/? AS INTEGER) ORDER BY o.observed_at DESC,o.source_id DESC) AS rank FROM creek_observations o WHERE ${filter} AND julianday(o.observed_at)>=julianday('now')-?/24.0) SELECT o.source_id AS id,o.node_num,s.station_name,o.observed_at,o.received_at,o.telemetry_type,o.temperature_c,o.metrics,o.radio FROM ranked o JOIN creek_stations s USING(node_num) WHERE rank=1 ORDER BY observed_at DESC LIMIT 12000`:base+" AND julianday(o.observed_at)>=julianday('now')-?/24.0 ORDER BY o.observed_at DESC LIMIT 25000";
 const history=env.DB.prepare(historySql).bind(...(bucket?[bucket,...visible,hours]:[...visible,hours]));
 const latest=env.DB.prepare(`WITH ranked AS(SELECT o.*,ROW_NUMBER() OVER(PARTITION BY node_num,telemetry_type ORDER BY observed_at DESC,source_id DESC) AS rank FROM creek_observations o WHERE ${filter}) SELECT o.source_id AS id,o.node_num,s.station_name,o.observed_at,o.received_at,o.telemetry_type,o.temperature_c,o.metrics,o.radio FROM ranked o JOIN creek_stations s USING(node_num) WHERE rank=1`).bind(...visible);
 const recent=env.DB.prepare(base+" AND julianday(o.observed_at)>=julianday('now')-1 ORDER BY o.observed_at DESC LIMIT 1500").bind(...visible);
 const [h,l,r]=await env.DB.batch([history,latest,recent]);
 const curves=stations.filter(s=>s.rating_curve?.active===true).map(s=>({...s.rating_curve,node_num:s.node_num}));
 const rate=rows=>rateReadings(rows.map(decode).filter(x=>Number(x.node_num)!==1252758033||Date.parse(x.observed_at)>=Date.parse('2026-10-29T00:00:00Z')),curves);
 const events=(await env.DB.prepare('SELECT * FROM cc01_sensor_events WHERE node_num=1695962694 ORDER BY received_at DESC,id DESC LIMIT 100').all()).results;
 const seen=new Set(),sensor_events=events.filter(e=>{if(seen.has(e.sensor))return false;seen.add(e.sensor);return true;});
 const c=await env.DB.prepare('SELECT water_enabled,hobo_enabled,applied_water_enabled,applied_hobo_enabled,applied_at FROM cc01_gateway_control WHERE id=1').first();
 const cc01_polling=c?Object.fromEntries(Object.entries(c).map(([k,v])=>[k,k.endsWith('_enabled')&&v!==null?Boolean(v):v])):null;
 return json({ok:true,hours,stations:stations.map(s=>({...s,rating_curve:s.rating_curve?.active?s.rating_curve:null})),readings:rate(h.results),latest:rate(l.results),recent:rate(r.results),sensor_events,cc01_polling,sample_interval_hours:bucket?bucket/3600:null,storage:'cloudflare_d1',migration_mode:'shadow'});
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  try{
   if(url.pathname==='/health'&&request.method==='GET'){await env.DB.prepare('SELECT 1').first();return json({ok:true,service:'cces-watershed-ingest',mode:'shadow',production_primary:'vercel-neon',alerts:'existing production service'});}
   if(url.pathname.startsWith('/internal/')){
    if(!await authorized(request,env.MIGRATION_KEY))return json({ok:false,error:'Unauthorized'},401);
    if(url.pathname==='/internal/import'&&request.method==='POST'){const body=await boundedJson(request);const imported=await importRows(env.DB,body.table,body.rows);return json({ok:true,imported});}
    if(url.pathname==='/internal/export'&&request.method==='GET'){
     const table=url.searchParams.get('table'),columns=catalog.groups[table],keys=catalog.pkeys[table];if(!columns||!keys.length)return json({error:'Unsupported table'},400);
     const offset=Number(url.searchParams.get('offset')||0);if(!Number.isSafeInteger(offset)||offset<0)return json({error:'Invalid offset'},400);
     const result=await env.DB.prepare(`SELECT * FROM ${quote(table)} ORDER BY ${keys.map(quote).join(',')} LIMIT 200 OFFSET ?`).bind(offset).all();return json({ok:true,rows:result.results});
    }
    if(url.pathname==='/internal/status'&&request.method==='GET'){const counts={};for(const t of Object.keys(catalog.groups)){const r=await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${quote(t)}`).first();counts[t]=r.n;}return json({ok:true,counts,health:(await env.DB.prepare('SELECT * FROM migration_health').all()).results});}
    if(url.pathname==='/internal/verified'&&request.method==='POST'){await health(env.DB,'baseline_verified',true);return json({ok:true});}
    if(url.pathname==='/internal/sync'&&request.method==='POST')return json(await synchronize(env));
    return json({error:'Not found'},404);
   }
   if(url.pathname==='/api/watershed-readings')return await readings(request,env);
   if(url.pathname==='/api/ingest'){
    if(!['GET','POST'].includes(request.method))return json({error:'GET or POST required'},405);
    if(!await authorized(request,env.INGEST_KEY,'x-ingest-key')&&!await authorized(new Request(request.url,{headers:{'x-ingest-key':(request.headers.get('authorization')||'').replace(/^Bearer /,'')}}),env.INGEST_KEY))return json({error:'Unauthorized'},401);
    // Transitional bridge preserves the complete existing backup, control,
    // alert and deduplication behavior. Never redirects credentials.
    const headers=new Headers({'Accept':'application/json','x-ingest-key':env.INGEST_KEY});
    const body=request.method==='POST'?JSON.stringify(await boundedJson(request)):undefined;
    if(body)headers.set('Content-Type','application/json');
    const upstream=await fetch(UPSTREAM+'/api/ingest'+url.search,{method:request.method,headers,body,redirect:'manual',signal:AbortSignal.timeout(25000)});
    if(upstream.status>=300&&upstream.status<400)return json({error:'Unexpected upstream redirect'},502);
    if(upstream.ok)ctx.waitUntil(synchronize(env).catch(()=>console.error(JSON.stringify({event:'watershed_shadow_sync_failed'}))));
    return new Response(upstream.body,{status:upstream.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
   }
   return json({error:'Not found'},404);
  }catch(error){console.error(JSON.stringify({event:'watershed_worker_error',path:url.pathname,kind:error.name}));return json({ok:false,error:error instanceof RangeError?'Request too large':'Service unavailable'},error instanceof RangeError?413:503);}
 },
 async scheduled(_controller,env){try{await synchronize(env);}catch(error){await health(env.DB,'sync',{ok:false,kind:error.name});throw error;}}
};
