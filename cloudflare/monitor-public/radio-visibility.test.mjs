import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';
const visible=[1252758033,1683604927,1439303287,1668198402], privateIds=[4241345683];
const url='https://public.test/watershed-app/api/watershed-readings';
const items=[...visible,...privateIds].map(node_num=>({node_num}));
const env={WATERSHEDS:{fetch:async req=>{
 assert.equal(req.headers.get('cookie'),null);
 return new URL(req.url).pathname.endsWith('.js')
  ? new Response('const SITES={1252758033:{name:"Mill Creek"},1683604927:{name:"Castle Valley 1"},4241345683:{name:"Private"},1439303287:{name:"DYP 1"},1668198402:{name:"DYP 2"}};', {headers:{'content-type':'application/javascript'}})
  : Response.json({stations:items,readings:items,latest:items,recent:items});
}}};
test('public gateway admits both DYPs and denies private radios for all telemetry views',async()=>{
 for(const id of privateIds)assert.equal((await worker.fetch(new Request(url+'?node='+id),env)).status,403);
 for(const id of visible)assert.equal((await worker.fetch(new Request(url+'?node='+id),env)).status,200);
 const reply=await worker.fetch(new Request(url,{headers:{Cookie:'must-not-forward=1'}}),env);
 for(const list of Object.values(await reply.json()))assert.deepEqual(list.map(row=>row.node_num),visible);
 const js=await (await worker.fetch(new Request('https://public.test/watershed-app/watershed-sensors-20261130-mx2001-flow-v6.js'),env)).text();
 for(const id of privateIds)assert(!js.includes(String(id)));
});
