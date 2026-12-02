import {test} from 'node:test';
import assert from 'node:assert/strict';
import {watershedDashboard} from './watershed-dashboard.js';
import {database} from '../watersheds/test-db.mjs';
import {appFetch} from '../watersheds/app.js';

const request=(path,options)=>new Request('https://watersheds.canyoncountryecological.com/watershed-app'+path,options);
test('embedded station history uses the existing owner session internally and preserves private access boundaries',async()=>{
 const {env}=database();
 const proxyEnv={WATERSHED_OWNER_PASSWORD:env.OWNER_PASSWORD,WATERSHEDS:{fetch:r=>appFetch(r,env)}};
 assert.equal((await watershedDashboard(request('/api/watershed-readings?node=2740603892'),proxyEnv,{role:'admin'})).status,200);
 for(const actor of [null,{role:'client'}])assert.equal((await watershedDashboard(request('/api/watershed-readings?node=2740603892'),proxyEnv,actor)).status,403);
 assert.equal((await watershedDashboard(request('/api/ingest'),proxyEnv,{role:'admin'})).status,404);
 const post={method:'POST',headers:{'Content-Type':'application/json',Origin:'https://hostile.test'},body:'{}'};
 assert.equal((await watershedDashboard(request('/api/qaqc',post),proxyEnv,{role:'admin'})).status,403);
 const response=await watershedDashboard(request('/api/system-admin-auth'),proxyEnv,{role:'admin'});
 assert.equal(response.status,200);assert.equal(response.headers.has('set-cookie'),false);
});
test('embedded HTML keeps charts, CSV and navigation under the branded domain and hides duplicate page chrome',async()=>{
 let forwarded;
 const env={WATERSHED_OWNER_PASSWORD:'test-owner',WATERSHEDS:{async fetch(r){forwarded=r;return new Response('<html><head><link href="/watershed.css"><script src="/watershed-sensors.js"></script><script src="/visitor-count.js?v=1"></script><script src="https://cdn.example.test/leaflet.js"></script></head><body><a href="/admin">Admin</a></body></html>',{headers:{'content-type':'text/html','set-cookie':'do-not-expose=1','x-frame-options':'DENY'}});}}};
 const response=await watershedDashboard(request('/?node=1683604927'),env,{role:'admin'}),html=await response.text();
 assert.match(html,/href="\/watershed-app\/watershed.css"/);assert.match(html,/href="\/watershed-app\/admin"/);
 assert.match(html,/https:\/\/cdn.example.test\/leaflet.js/);assert.doesNotMatch(html,/src="[^"]*visitor-count/);
 assert.match(html,/ResizeObserver/);assert.match(html,/stationSelect/);
 assert.equal(new URL(forwarded.url).searchParams.get('node'),'1683604927');
 assert.equal(response.headers.get('x-frame-options'),'SAMEORIGIN');assert.equal(response.headers.has('set-cookie'),false);
 assert.equal(response.headers.get('cache-control'),'private, no-store');
});
test('embedded scripts request the native APIs through the authenticated branded route',async()=>{
 const source="fetch('/api/readings');fetch(\"/api/pack-creek-ph\");fetch(`/api/qaqc`);fetch('https://cdn.example.test/x');";
 const env={WATERSHED_OWNER_PASSWORD:'test-owner',WATERSHEDS:{fetch:async()=>new Response(source,{headers:{'content-type':'application/javascript'}})}};
 const text=await (await watershedDashboard(request('/app.js'),env,{role:'admin'})).text();
 assert.match(text,/fetch\('\/watershed-app\/api\/readings'\)/);
 assert.match(text,/fetch\("\/watershed-app\/api\/pack-creek-ph"\)/);
 assert.match(text,/fetch\(`\/watershed-app\/api\/qaqc`\)/);
 assert.match(text,/https:\/\/cdn.example.test\/x/);
});
