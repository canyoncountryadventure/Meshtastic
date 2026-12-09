const ADMIN='https://monitor.canyoncountryecological.com/';
const UPSTREAM='https://cces-watersheds.raspy-lake-a7f4.workers.dev';
const PREFIX='/watershed-app';
const PUBLIC_IDS=new Set([1668198402,1949224949,1252758033,2004386937,2425602407,2740603892,647393146,4294967296]);
const PRIVATE_IDS=[1222051909,463824004,2650172798,4241345683,3044869407,3943979587,1683604927,1439303287,1695962694,1577197109];
const API=new Set(['/api/watershed-readings','/api/readings','/api/water-quality','/api/pack-creek-ph','/api/rating-curves']);
const ASSETS=new Set(['/watershed.css','/watershed-sensors-20261130-mx2001-flow-v6.js','/water-quality.js']);
const SHELL=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Southeastern Utah Watersheds</title><style>
:root{font:16px system-ui,sans-serif;color:#eaf2f1;background:#071519;--aqua:#6ee1c7;--line:#274047;--panel:#102329;--muted:#92aaa9}*{box-sizing:border-box}body{margin:0}.shell{max-width:1320px;margin:auto;padding:24px 30px 65px}header{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:15px 0 24px}.brand{font-size:15px;font-weight:800;letter-spacing:.11em}.brand b,.eyebrow{color:var(--aqua)}a{color:var(--aqua)}.login{border:1px solid var(--line);border-radius:8px;padding:10px 14px;text-decoration:none;font-size:14px;font-weight:700}nav{display:flex;gap:8px;border-bottom:1px solid var(--line);margin-bottom:28px}nav a{padding:12px 14px;text-decoration:none;color:var(--muted);font-weight:600;font-size:14px}nav a.active{color:var(--aqua);border-bottom:2px solid var(--aqua)}h1{font-size:clamp(32px,4vw,54px);letter-spacing:-.045em;margin:12px 0}h2{font-size:23px;margin:0 0 8px}p{color:var(--muted);line-height:1.6}.eyebrow{font-size:12px;text-transform:uppercase;letter-spacing:.14em;font-weight:800}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:25px;max-width:650px;margin:28px 0}.tag{color:var(--aqua);font-size:12px;text-transform:uppercase;letter-spacing:.08em}.cta{display:inline-block;background:var(--aqua);color:#06211c;padding:12px 16px;border-radius:8px;text-decoration:none;font-weight:800;margin-top:10px}.frame{width:100%;min-height:100vh;border:0;border-radius:6px;background:#fff;display:block}.muted{color:var(--muted);font-size:13px}[hidden]{display:none!important}@media(max-width:650px){.shell{padding:14px 14px 35px}header{gap:8px}.brand{font-size:12px}.login{padding:9px}.card{padding:18px}}
</style></head><body><div class="shell"><header><div class="brand"><b>SOUTHEASTERN UTAH</b> WATERSHEDS</div><a class="login" href="${ADMIN}">Sign in</a></header><nav aria-label="Public dashboard"><a id="overview-link" href="#overview">Overview</a><a id="watersheds-link" href="#watersheds">SE Utah Watersheds</a></nav><main id="overview"><p class="eyebrow">Public monitoring network</p><h1>Monitoring overview</h1><p>Real-time environmental observations from southeastern Utah.</p><article class="card"><span class="tag">Public project · Read only</span><h2>SE Utah Watersheds</h2><p>Stream stage, estimated discharge, water quality, temperature, battery status and historical measurements.</p><a class="cta" href="#watersheds">View watershed dashboard</a></article><p class="muted">Authorized clients and administrators can sign in to their private monitoring workspace.</p></main><section id="watersheds" hidden><p class="eyebrow">Public project</p><h1>SE Utah Watersheds</h1><p>Live and historical station measurements · Read-only public access</p><iframe class="frame" id="view" title="Public watershed monitoring"></iframe></section></div><script>
const o=document.getElementById('overview'),w=document.getElementById('watersheds'),f=document.getElementById('view');function route(){const show=location.hash==='#watersheds'||(!location.hash&&location.hostname.startsWith('watersheds.'));o.hidden=show;w.hidden=!show;document.getElementById('overview-link').classList.toggle('active',!show);document.getElementById('watersheds-link').classList.toggle('active',show);if(show&&!f.getAttribute('src'))f.src='/watershed-app/';}addEventListener('hashchange',route);addEventListener('message',e=>{if(e.origin===location.origin&&e.source===f.contentWindow&&e.data?.type==='cces-watershed-height'&&Number.isFinite(e.data.height)&&e.data.height>=300&&e.data.height<=100000)f.style.height=Math.ceil(e.data.height)+'px';});route();
</script></body></html>`;
const security={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const fail=(error,status)=>Response.json({ok:false,error},{status,headers:security});
function publicRows(data){if(!data||typeof data!=='object')return data;for(const k of ['stations','readings','latest','recent','rating_measurements','rating_curves','rating_curve_points','curves','points','sensor_events'])if(Array.isArray(data[k]))data[k]=data[k].filter(x=>PUBLIC_IDS.has(Number(x.node_num))&&(![1252758033,1683604927].includes(Number(x.node_num))||!x.observed_at||Date.parse(x.observed_at)>=Date.parse('2026-12-07T00:00:00Z'))&&(Number(x.node_num)!==647393146||k==='stations'||(['readings','latest','recent'].includes(k)&&Date.parse(x.observed_at)>=Date.parse('2026-12-07T16:13:14Z')))&&(Number(x.node_num)!==2740603892||k==='stations'||(['readings','latest','recent'].includes(k)&&x.telemetry_type==='air_quality'&&x.metrics?.source==='heltec_wired')));return data;}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 if(!['GET','HEAD'].includes(method))return fail('Public access is read only',405);
 if(path==='/admin'||path==='/login'||path==='/notifications')return Response.redirect(ADMIN,302);
 if(path==='/health')return Response.json({ok:true,mode:'public-read-only'},{headers:security});
 if(path==='/')return new Response(method==='HEAD'?null:SHELL,{headers:{...security,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self'; base-uri 'none'; frame-ancestors 'none'"}});
 if(path!==PREFIX&&!path.startsWith(PREFIX+'/'))return fail('Not found',404);
 let target=path.slice(PREFIX.length)||'/';
 if(target==='/api/private-stations')return Response.json({ok:true,authenticated:false},{headers:security});
 if(target.startsWith('/api/')){
  if(!API.has(target))return fail('Private endpoint',403);
  if(url.searchParams.has('node')&&!PUBLIC_IDS.has(Number(url.searchParams.get('node'))))return fail('Private or unknown station',403);
 }else if(!['/','/index.html','/watershed'].includes(target)&&!ASSETS.has(target))return fail('Not found',404);
 try{
  const res=await env.WATERSHEDS.fetch(new Request(UPSTREAM+target+url.search,{method:method==='HEAD'?'GET':method,headers:{'accept':request.headers.get('accept')||'*/*'}}));
  let h=new Headers(res.headers);for(const k of ['set-cookie','content-length','etag','location'])h.delete(k);
  for(const [k,v] of Object.entries(security))h.set(k,v);
  h.set('x-frame-options','SAMEORIGIN');h.set('content-security-policy',"frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
  if(method==='HEAD')return new Response(null,{status:res.status,headers:h});
  if(!res.ok)return fail('Public watershed data unavailable',res.status>=400&&res.status<=599?res.status:502);
  if(target.startsWith('/api/')){let data=await res.json();if(target!=='/api/water-quality'&&target!=='/api/pack-creek-ph')data=publicRows(data);return Response.json(data,{headers:security});}
  let s=await res.text();
  if((h.get('content-type')||'').includes('text/html')){
   s=s.replace(/((?:src|href)=["'])\/(?!\/)/g,'$1'+PREFIX+'/');
   s=s.replace(/<script[^>]+src=["'][^"']*visitor-count\.js[^"']*["'][^>]*><\/script>/g,'');
   s=s.replace(/<a\s+href=["'][^"']*\/admin["'][^>]*>[^<]*<\/a>/g,'');
   s=s.replace('</head>',`<style>.masthead,footer,#about,#logout{display:none!important}</style><script>document.addEventListener('DOMContentLoaded',()=>{const send=()=>parent.postMessage({type:'cces-watershed-height',height:document.documentElement.scrollHeight},location.origin);new ResizeObserver(send).observe(document.body);send();});</script></head>`);
  }else if(target.endsWith('.js')){
   for(const q of ["'",'"',"`"])s=s.replaceAll(q+'/api/',q+PREFIX+'/api/');
   if(target.includes('watershed-sensors-')){s=s.replace(/const SITES=\{[^\n]+/,(line)=>{for(const id of PRIVATE_IDS)line=line.replace(new RegExp('(?:'+id+':\\{[^}]*\\},?|,'+id+':\\{[^}]*\\})','g'),'');return line.replace(/,};/,'};');});s=s.replace(/const PS_STATIONS=\[[^\]]*\];/,'const PS_STATIONS=[];');}
  }
  return new Response(s,{status:res.status,headers:h});
 }catch{return fail('Public watershed service unavailable',503);}
}};
