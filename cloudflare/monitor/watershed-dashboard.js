import {ownerCookie} from '../watersheds/app-auth.js';

const prefix='/watershed-app';
const nativeOrigin='https://cces-watersheds.raspy-lake-a7f4.workers.dev';
const failure=(message,status)=>Response.json({error:message},{status,headers:{'cache-control':'no-store'}});
const apiPaths=new Set(['readings','watershed-readings','water-quality','pack-creek-ph','rating-curves','private-stations','system-admin-auth','watershed-alerts','alerts','watershed-public','qaqc']);

export async function watershedDashboard(request,env,actor){
 if(actor?.role!=='admin')return failure('Forbidden',403);
 const url=new URL(request.url);
 if(url.pathname!==prefix&&!url.pathname.startsWith(prefix+'/'))return failure('Not found',404);
 if(!['GET','HEAD','POST'].includes(request.method))return failure('Method not allowed',405);
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return failure('Origin mismatch',403);
 if(!env.WATERSHEDS||!env.WATERSHED_OWNER_PASSWORD)return failure('Watershed dashboard unavailable',503);
 const path=url.pathname.slice(prefix.length)||'/';
 if(path.startsWith('/api/')&&!apiPaths.has(path.slice(5)))return failure('Not found',404);
 const headers=new Headers({'Cookie':(await ownerCookie({OWNER_PASSWORD:env.WATERSHED_OWNER_PASSWORD})).split(';')[0]});
 for(const key of ['accept','content-type'])if(request.headers.has(key))headers.set(key,request.headers.get(key));
 if(request.method==='POST')headers.set('Origin',nativeOrigin);
 const upstream=await env.WATERSHEDS.fetch(new Request(nativeOrigin+path+url.search,{method:request.method,headers,...(request.method==='POST'?{body:request.body}:{})}));
 const outputHeaders=new Headers(upstream.headers);
 outputHeaders.delete('set-cookie');outputHeaders.set('cache-control','private, no-store');
 outputHeaders.set('x-frame-options','SAMEORIGIN');
 outputHeaders.set('content-security-policy',"frame-ancestors 'self'; base-uri 'none'");
 const type=outputHeaders.get('content-type')||'';
 if(request.method==='HEAD'||!/(text\/html|javascript|text\/css)/.test(type))return new Response(upstream.body,{status:upstream.status,headers:outputHeaders});
 let text=await upstream.text();
 if(type.includes('text/html')){
  text=text.replace(/((?:src|href)=["'])\/(?!\/)/g,'$1'+prefix+'/');
  text=text.replace(/<script[^>]+src=["'][^"']*visitor-count\.js[^"']*["'][^>]*><\/script>/g,'');
  const embedded=`<style>.masthead,footer,#about,#logout{display:none!important}body{background:#f5f7f8}main{max-width:none}</style><script>document.addEventListener('DOMContentLoaded',()=>{const send=()=>parent.postMessage({type:'cces-watershed-height',height:document.documentElement.scrollHeight},location.origin);new ResizeObserver(send).observe(document.body);send();const node=new URLSearchParams(location.search).get('node'),select=document.getElementById('stationSelect');if(node&&select){const apply=()=>{if(document.getElementById('refresh')?.disabled)return false;if(Array.from(select.options).some(o=>o.value===node)){if(select.value!==node){select.value=node;select.dispatchEvent(new Event('change'))}return true}return false};if(!apply()){const observer=new MutationObserver(()=>{if(apply())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']})}}});</script>`;
  text=text.replace('</head>',embedded+'</head>');
 }else if(type.includes('javascript')){
  for(const quote of ["'",'"','`'])text=text.replaceAll(quote+'/api/',quote+prefix+'/api/');
 }
 outputHeaders.delete('content-length');outputHeaders.delete('etag');
 return new Response(text,{status:upstream.status,headers:outputHeaders});
}
