import {WorkerEntrypoint as FishlakeMailEntrypoint} from 'cloudflare:workers';
import {sendEmail as sendFishlakeMail} from './app-alerts.js';
import assets from './app-assets.js';
import {authorized,boundedJson} from './http.js';
import {normalizePackets,storeNativePackets,PacketError,control} from './native.js';
import {json,ApiError,all,first,run,sameOrigin,now} from './app-common.js';
import {owner,hash,OWNER_COOKIE} from './app-auth.js';
import {admin} from './app-admin.js';
import {publicSubscriptions} from './app-public.js';
import {stateGaugeOnDemand,readData,waterQuality,phHistory,ratingCatalog,privateStation,publicAirStation,privateStationLabels} from './app-data.js';
import {processAlerts} from './app-alerts.js';
import {saveBackup,replayBackups} from './app-backup.js';
import {adapt} from './app-adapter.js';
import qaqc from './app-qaqc.js';
import {runNativeAcceptance} from './native-acceptance.js';

async function ingest(request,env,ctx){
 if(env.INGEST_ENABLED!=='true')throw new ApiError('Writer cutover has not been enabled',503);
 if(new URL(request.url).searchParams.get('control')==='cc01')return control(request,env);
 if(request.method!=='POST')throw new ApiError('POST required',405);
 const token=(request.headers.get('authorization')||'').startsWith('Bearer ')?request.headers.get('authorization').slice(7):'';
 const authRequest=request.headers.has('x-ingest-key')?request:new Request(request.url,{headers:{'x-ingest-key':token}});
 if(!await authorized(authRequest,env.INGEST_KEY,'x-ingest-key'))throw new ApiError('Unauthorized',401);
 const {rows,paused}=await normalizePackets(await boundedJson(request));
 if(!rows.length)return json({ok:true,stored:0,paused:paused.length,paused_nodes:paused});
 let readings;
 try{readings=await storeNativePackets(env.DB,rows);}catch(error){
  if(error instanceof PacketError)throw error;
  if(/Station not registered or disabled|constraint|malformed JSON/i.test(error.message))throw new ApiError('Station storage rejected this batch; no readings acknowledged',503);
  const saved=await saveBackup(env,rows);
  return json({ok:true,stored:0,backed_up:saved.length,backup:{active:true,records:saved},paused:paused.length,storage:'cloudflare_kv_emergency'},201);
 }
 if(env.ALERTS_ENABLED==='true')ctx.waitUntil(processAlerts(env).catch(error=>console.error(JSON.stringify({event:'watershed_alert_processing_failed',kind:error.name}))));
 return json({ok:true,stored:readings.length,backed_up:0,alerts:{processing:readings.length?'queued':'no new readings'},paused:paused.length,...(paused.length?{paused_nodes:paused}:{}),...(readings.length===1?{reading:readings[0]}:readings.length>1?{readings}:{}),storage:'cloudflare_d1'},201);
}
async function visitors(request,env){
 // Retain the exported historical count; new visitors use a signed, opaque cookie.
 const raw=(request.headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('watershed_visitor='))?.slice('watershed_visitor='.length);
 const fingerprint=raw&&/^[a-f0-9-]{36}$/.test(raw)?raw:crypto.randomUUID();
 const key=await hash((env.VISITOR_SALT||env.OWNER_PASSWORD)+':visitor:'+fingerprint);
 await run(env.DB,'INSERT INTO app_visitors(visitor_hash,first_seen_at,last_seen_day) VALUES(?,?,?) ON CONFLICT(visitor_hash) DO NOTHING',key,now(),new Date().toISOString().slice(0,10));
 const count=await first(env.DB,'SELECT COUNT(*) AS n FROM app_visitors'),base=await first(env.DB,"SELECT value FROM app_state WHERE key='visitor_baseline'");
 return json({visitors:Number(base?.value||0)+count.n},200,{'Set-Cookie':`watershed_visitor=${fingerprint}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000`});
}
export async function appFetch(request,env,ctx={waitUntil(){}}){
 const url=new URL(request.url),path=url.pathname;
 try{
  if(path==='/api/ingest')return await ingest(request,env,ctx);
  if(path==='/health'||path==='/api/health'){
   await first(env.DB,'SELECT 1 AS ready');
   const state=await first(env.DB,"SELECT value FROM app_state WHERE key='scheduler_health'");let saved={};
   try{if(state)saved=JSON.parse(state.value)||{};}catch{}
   const age=(Date.now()-Date.parse(saved.at))/1000;
   const scheduler={ok:saved.ok===true,at:saved.at||null,fresh:Number.isFinite(age)&&age>=-60&&age<=300,age_seconds:Number.isFinite(age)?Math.round(age):null,max_age_seconds:300};
   const mode=env.APP_MODE||'preview',ingest_enabled=env.INGEST_ENABLED==='true',alerts_enabled=env.ALERTS_ENABLED==='true',backup_configured=Boolean(env.BACKUP);
   const ok=mode!=='production'||(ingest_enabled&&alerts_enabled&&backup_configured&&scheduler.ok&&scheduler.fresh);
   return json({ok,database:true,service:'cces-watersheds',storage:'cloudflare_d1',mode,ingest_enabled,alerts_enabled,backup_configured,scheduler},ok?200:503);
  }
  if(path.startsWith('/api/')){
   if(!['GET','POST'].includes(request.method))throw new ApiError('GET or POST required',405);
   if(request.method==='POST'&&!sameOrigin(request))throw new ApiError('Origin rejected',403);
   const body=request.method==='POST'?await boundedJson(request):{};
   if(!body||typeof body!=='object'||Array.isArray(body))throw new ApiError('Expected a JSON object');
   if(env.ADMIN_WRITE_ENABLED==='false'&&request.method==='POST'&&
    !(['/api/system-admin-auth','/api/watershed-alerts','/api/alerts'].includes(path)&&['login','logout','battery_history','battery_history_hours'].includes(body.action))&&
    !(path==='/api/qaqc'&&body.action==='compare'))throw new ApiError('Changes are disabled until the writer transition is complete',503);
   if(path==='/api/system-admin-auth'||path==='/api/watershed-alerts'||path==='/api/alerts')return await admin(request,env,body);
   if(path==='/api/private-stations'){
    if(request.method!=='GET')throw new ApiError('Owner sign-in is managed in System Administration',405);
    const authenticated=await owner(request,env);
    return json(authenticated?{ok:true,authenticated,stations:await privateStationLabels(env.DB)}:{ok:true,authenticated});
   }
   if(path==='/api/watershed-public')return await publicSubscriptions(request,env,body);
   if(path==='/api/qaqc')return await adapt(qaqc,request,env,body);
   if(request.method!=='GET')throw new ApiError('GET required',405);
   const includePrivate=await owner(request,env);
   if(path==='/api/watershed-readings'||path==='/api/readings'){
    const n=url.searchParams.get('node'),node=n===null?null:Number(n);
    if(node!==null&&(!Number.isSafeInteger(node)||node<1||(node>4294967295&&![4294967296,4294967297,4294967400].includes(node))))throw new ApiError('Invalid station');
    if(node!==null&&privateStation(node)&&!publicAirStation(node)&&!includePrivate)throw new ApiError('Private station login required',403);
    const value=Number(url.searchParams.get('hours')||168),hours=[6,12,24,72,168,336,720,1440,2160,8760,1000000].includes(value)?value:path==='/api/readings'?Math.max(1,Math.min(8760,Math.trunc(value)||24)):168;
    let analyticsRange=null;
    if(url.searchParams.has('analytics_start')||url.searchParams.has('analytics_end')){
     const a=url.searchParams.get('analytics_start'),b=url.searchParams.get('analytics_end'),start=Date.parse(a),end=Date.parse(b);
     if(node===null||!Number.isFinite(start)||!Number.isFinite(end)||end<start||end-start>733*86400000||end>Date.now()+60000)throw new ApiError('Choose a valid station-specific analytics date range up to two years',400);
     analyticsRange={start:new Date(start).toISOString(),end:new Date(end).toISOString()};
    }
    const data=[4294967296,4294967297].includes(node)?await stateGaugeOnDemand(url.searchParams.has('gauge')?url:new URL(url.href+'&gauge=latest')):await readData(env.DB,hours,includePrivate,node,env.DYP_TELEMETRY,analyticsRange);
    if(path==='/api/readings'){
     const catalog=await ratingCatalog(env.DB,node,includePrivate),limit=Math.max(1,Math.min(10000,Number(url.searchParams.get('limit')||5000)));
     return json({ok:true,hours,node,bucket_minutes:Number(url.searchParams.get('bucket_minutes')||1),readings:data.readings.slice(0,limit),rating_curves:catalog.curves,rating_curve_points:catalog.points});
    }
    return json({ok:true,hours,...data});
   }
   if(path==='/api/water-quality')return json({ok:true,...await waterQuality(env.DB)});
   if(path==='/api/pack-creek-ph'&&privateStation(Number(url.searchParams.get('node')||1949224949))&&!includePrivate)throw new ApiError('Private station login required',403);
   if(path==='/api/pack-creek-ph')return json({ok:true,...await phHistory(env.DB,Number(url.searchParams.get('node')||1949224949),Number(url.searchParams.get('hours')||12))});
   if(path==='/api/rating-curves')return json({ok:true,...await ratingCatalog(env.DB,url.searchParams.has('node')?Number(url.searchParams.get('node')):null,includePrivate)});
   if(path==='/api/visitor-count')return await visitors(request,env);
   throw new ApiError('Not found',404);
  }
  if(request.method!=='GET'&&request.method!=='HEAD')throw new ApiError('GET required',405);
  const alias={'/':'/index.html','/watershed':'/index.html','/admin':'/notifications.html','/notifications':'/notifications.html','/mesh':'/mesh.html','/alerts':'/notifications.html'};
  const asset=assets[alias[path]||path];if(!asset)throw new ApiError('Not found',404);
  let content=asset.base64?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;
  if(env.APP_MODE==='preview'&&asset.type.includes('text/html'))content=content.replace(/(<body[^>]*>)/i,'$1<aside role="status" style="padding:12px 20px;background:#fff3cd;color:#533f03;text-align:center">Migration preview: copied records. Live uploads and alerts still use the existing service. Settings changes are disabled.</aside>');
  return new Response(request.method==='HEAD'?null:content,{headers:{'Content-Type':asset.type,'Cache-Control':asset.type.includes('html')?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY'}});
 }catch(error){
  if(error instanceof ApiError||error instanceof PacketError)return json({ok:false,error:error.message},error.status);
  if(error instanceof SyntaxError)return json({ok:false,error:'Malformed JSON'},400);
  if(error instanceof RangeError)return json({ok:false,error:'Request too large'},413);
  console.error(JSON.stringify({event:'watershed_app_error',path,kind:error.name}));
  return json({ok:false,error:'Service unavailable; stored measurements remain unchanged'},503);
 }
}
export default {
 async fetch(request,env,ctx){
  if(new URL(request.url).pathname==='/health'&&env.APP_MODE==='staging'&&env.RUN_APP_ACCEPTANCE==='true')
   ctx.waitUntil(runNativeAcceptance(env,appFetch,'app-writer-v3').catch(error=>console.error(JSON.stringify({event:'app_acceptance_failed',kind:error.name}))));
  return appFetch(request,env,ctx);
 },
 async scheduled(_controller,env){
  if(env.INGEST_ENABLED!=='true')return;
  try{
   const backup=await replayBackups(env),alerts=env.ALERTS_ENABLED==='true'?await processAlerts(env,true):{disabled:true};
   await run(env.DB,"INSERT INTO app_state(key,value) VALUES('scheduler_health',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",JSON.stringify({ok:true,at:now(),backup,alerts}));
  }catch(error){
   await run(env.DB,"INSERT INTO app_state(key,value) VALUES('scheduler_health',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",JSON.stringify({ok:false,at:now(),kind:error.name})).catch(()=>{});
   throw error;
  }
 }
};

export class FishlakeMailer extends FishlakeMailEntrypoint {
  status(){return {sender:'stations@alerts.canyoncountryecological.com',domain_verified:this.env.FISHLAKE_SENDER_VERIFIED==='true',ready:this.env.ALERTS_ENABLED==='true'&&this.env.FISHLAKE_SENDER_VERIFIED==='true'&&Boolean(this.env.EMAIL_PROVIDER_KEY)};}
  async send({to,subject,text,key}){
    if(!this.status().ready)throw Error('Email provider unavailable');
    if(typeof to!=='string'||to.length>254||!/^\S+@\S+\.\S+$/.test(to)||typeof subject!=='string'||!/^(ALERT: |RESTORED: |TEST: )Fishlake \/ /.test(subject)||subject.length>240||/[\r\n]/.test(subject)||typeof text!=='string'||text.length>4000||typeof key!=='string'||!/^fishlake-[a-zA-Z0-9-]{10,100}$/.test(key))throw Error('Invalid Fishlake message');
    const id=await sendFishlakeMail({...this.env,EMAIL_SENDER:'CCES Fishlake <stations@alerts.canyoncountryecological.com>'},to,subject,text,key);
    return {ok:!!id,id};
  }
}
