import {acceptAlarm,assignment,evaluateAlerts,deliverAlerts,audit} from './data.js';
// Fishlake-only authenticated alarm intake. Moab and watershed controls are never accessed.
const NODE=1222051909, SEEED=3257761772, GW="heltec-fishlake";
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"}});
const uint=n=>Number.isInteger(n)&&n>=0&&n<=4294967295;
const signed=n=>Number.isInteger(n)&&n>=-32768&&n<=32767;
const state=s=>["ALARM","NORMAL","UNKNOWN"].includes(s);
const reason=r=>["BOOT","CHANGE","HEARTBEAT","DM"].includes(r);
async function equal(a,b){
  if(!a||!b||a.length!==b.length)return false;
  let enc=new TextEncoder(),[x,y]=await Promise.all([crypto.subtle.digest("SHA-256",enc.encode(a)),crypto.subtle.digest("SHA-256",enc.encode(b))]);
  let diff=0;const A=new Uint8Array(x),B=new Uint8Array(y);for(let i=0;i<A.length;i++)diff|=A[i]^B[i];return diff===0;
}
async function sign(key,v,u,h){const enc=new TextEncoder();const k=await crypto.subtle.importKey("raw",enc.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(v+"\n"+u+"\n"+h)))).map(x=>x.toString(16).padStart(2,"0")).join("");}
export function validAlarm(d){return !!d&&d.gateway===GW&&[NODE,SEEED].includes(d.node)&&uint(d.packet_id)&&d.packet_id!==0&&state(d.state)&&reason(d.reason)&&[0,1].includes(d.raw)&&["seq","up_ms","changes","lost","gateway_dropped","received_utc","age_ms"].every(k=>uint(d[k]))&&signed(d.rssi)&&Number.isFinite(d.snr)&&Math.abs(d.snr)<=100;}
export default {async scheduled(_controller,env){await evaluateAlerts(env);await deliverAlerts(env);},async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname==="/healthz"&&req.method==="GET")return json({service:"cces-fishlake-sentinel",mode:"operations",status:"ready"});
  if(!env.FISHLAKE_GATEWAY_KEY||!/^fl_[A-Za-z0-9_-]{27}$/.test(env.FISHLAKE_GATEWAY_KEY))return json({error:"gateway credential not provisioned"},503);
  if(!await equal(req.headers.get("X-Ingest-Key"),env.FISHLAKE_GATEWAY_KEY))return json({error:"unauthorized"},401);
  try{
    if(u.pathname==="/v10/config"&&req.method==="GET"){
      const c=await env.DB.prepare("SELECT * FROM fishlake_sentinel_config WHERE gateway_id=?").bind(GW).first();
      if(!c)return json({error:"missing gateway config"},503);
      const ota={enabled:false};
      if(c.ota_enabled===1&&/^fishlake-sentinel-gateway-[A-Za-z0-9._-]{1,32}$/.test(c.ota_version||"")&&/^https:\/\/raw\.githubusercontent\.com\/canyoncountryadventure\/firmware\/[0-9a-f]{40}\/downloads\/Fishlake-Sentinel-Gateway-v1\/[A-Za-z0-9._-]+\.bin$/.test(c.ota_url||"")&&/^[0-9a-f]{64}$/.test(c.ota_sha256||"")&&!c.ota_url.includes("..")){
        Object.assign(ota,{enabled:true,version:c.ota_version,url:c.ota_url,sha256:c.ota_sha256,signature:await sign(env.FISHLAKE_GATEWAY_KEY,c.ota_version,c.ota_url,c.ota_sha256)});
      }
      const a=await assignment(env);
      const seeed=await env.DB.prepare("SELECT * FROM fishlake_poll_overrides WHERE node_num=?").bind(SEEED).first();
      const ids=req.headers.get("X-CCA-Gateway-Version")==="fishlake-v1-dual"?[NODE,SEEED]:[NODE];
      return json({gateway:GW,version:c.revision,force_poll_revision:a?.force_poll_requested_at&&Date.now()-Date.parse(a.force_poll_requested_at.replace(" ","T")+"Z")<600000?a.force_poll_revision:0,nodes:ids.map(id=>({id,destination:"cloudflare"})),auto_dm:ids.map(id=>({id,enabled:id===SEEED?!!seeed?.enabled:!!c.poll_enabled,interval_minutes:id===SEEED?(seeed?.interval_minutes||5):c.poll_minutes})),preventive_reboot_hours:c.reboot_hours,verbose_diagnostics:!!c.verbose,ota});
    }
    if(req.method!=="POST")return json({error:"not found"},404);
    const body=await req.text();if(body.length>8192)return json({error:"too large"},413);
    let d;try{d=JSON.parse(body)}catch{return json({error:"invalid json"},400);}
    if(u.pathname==="/v1/alarm"){
      if(!validAlarm(d))return json({error:"invalid alarm or source"},422);
      if(d.node===SEEED){
        await env.DB.prepare("INSERT OR IGNORE INTO fishlake_sentinel_seeed_test_packets(node_num,packet_id,node_uptime_ms,seq,state,reason,raw,received_at,gateway_rx_utc,age_ms,rssi,snr,changes,node_lost,gateway_dropped) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(d.node,d.packet_id,d.up_ms,d.seq,d.state,d.reason,d.raw,new Date().toISOString(),d.received_utc||null,d.age_ms,d.rssi,d.snr,d.changes,d.lost,d.gateway_dropped).run();
        return json({ok:true,test_only:true});
      }
      await acceptAlarm(env,d);
      await deliverAlerts(env);
      return json({ok:true,stored:true});
    }
    if(u.pathname==="/v10/health"){
      if(!d||d.firmware!=="FISHLAKE-GATEWAY-V1"||!uint(d.uptime_seconds)||!uint(d.config_version)||!uint(d.queue_depth)||!d.auto_dm_state||d.auto_dm_state.node!==NODE)return json({error:"invalid health"},422);
      await env.DB.prepare("INSERT INTO fishlake_sentinel_health(gateway_id,received_at,body) VALUES(?,?,?) ON CONFLICT(gateway_id) DO UPDATE SET received_at=excluded.received_at,body=excluded.body").bind(GW,new Date().toISOString(),body).run();
      // Turn off one-shot OTA only after an authenticated matching installed/verified boot report.
      // No change to Moab's approvals; test gateway has its own revision.
      if(typeof d.note==="string"){
        const m=d.note.match(/loader_ready=1,phase=[34],attempts=\d+,applied=(fishlake-sentinel-gateway-[A-Za-z0-9._-]{1,32}),fw_kv=1/);
        if(m){const before=await env.DB.prepare("SELECT ota_enabled,ota_version FROM fishlake_sentinel_config WHERE gateway_id=?").bind(GW).first();
        await env.DB.prepare("UPDATE fishlake_sentinel_config SET ota_enabled=0, revision=revision+1 WHERE gateway_id=? AND ota_enabled=1 AND ota_version=? AND revision<=?").bind(GW,m[1],d.config_version).run();
        if(before?.ota_enabled&&before.ota_version===m[1])await audit(env,"gateway","verified-boot",{version:m[1]});
        }
      }
      await evaluateAlerts(env);
      await deliverAlerts(env);
      return json({ok:true,trace_accepted:true});
    }
    return json({error:"not found"},404);
  }catch{return json({error:"database unavailable"},503);}
}};

