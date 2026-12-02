import {watershedSummary,watershedPh} from './watershed-feed.js';
import {watershedDashboard} from './watershed-dashboard.js';

export async function verifyCutover(env){
 const checks=[];
 const check=(name,ok)=>{if(!ok)throw Error(name);checks.push(name);};
 const base='https://cces-watersheds.raspy-lake-a7f4.workers.dev';
 const call=(path,options={})=>env.PRODUCTION.fetch(new Request(base+path,options));
 const health=await (await call('/health')).json();
 check('native-production-health',health.ok&&health.mode==='production'&&health.ingest_enabled&&health.alerts_enabled&&health.backup_configured);
 check('recent-successful-scheduler',health.scheduler?.ok&&Date.now()-Date.parse(health.scheduler.at)<180000);
 for(const path of ['/','/admin','/api/water-quality','/api/rating-curves'])check('http-'+path,(await call(path)).status===200);
 const publicData=await (await call('/api/watershed-readings?hours=6')).json();
 const privateIds=new Set([2740603892,647393146,2650172798,4241345683,1252758033,3044869407,3943979587]);
 check('public-data-privacy',publicData.ok&&['stations','readings','latest','recent'].every(key=>Array.isArray(publicData[key])&&publicData[key].every(r=>!privateIds.has(r.node_num))));
 check('public-private-node-denied',(await call('/api/watershed-readings?node=2740603892')).status===403);
 const login=await call('/api/system-admin-auth',{method:'POST',headers:{'content-type':'application/json',Origin:base},body:JSON.stringify({action:'login',password:env.LIVE_OWNER_PASSWORD})});
 check('existing-owner-login',login.status===200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const admin=await (await call('/api/watershed-alerts',{headers:{Cookie:cookie}})).json();
 check('owner-alert-settings',admin.ok&&admin.email.configured&&Array.isArray(admin.rules)&&admin.rules.length>0);
 check('owner-private-node-access',(await call('/api/watershed-readings?node=2740603892',{headers:{Cookie:cookie}})).status===200);
 check('owner-cross-origin-mutation-denied',(await call('/api/watershed-alerts',{method:'POST',headers:{Cookie:cookie,'content-type':'application/json',Origin:'https://invalid.example'},body:JSON.stringify({action:'save_gateway_control'})})).status===403);
 check('ingest-auth-required',(await call('/api/ingest',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status===401);
 check('cc01-control-auth-required',(await call('/api/ingest?control=cc01')).status===401);
 const controls=await (await call('/api/ingest?control=cc01',{headers:{'x-ingest-key':env.LIVE_INGEST_KEY}})).json();
 check('cc01-control-compatible',Number.isInteger(controls.version)&&typeof controls.water_enabled==='boolean');
 const saved=await env.WATERSHED_DB.prepare("SELECT raw,packet_id FROM creek_observations WHERE received_at>='2026-12-02T07:00:00Z' AND telemetry_type='mx2001' ORDER BY source_id DESC LIMIT 1").first();
 check('native-field-packet-present',Boolean(saved?.packet_id));
 const replay=await call('/api/ingest',{method:'POST',headers:{'x-ingest-key':env.LIVE_INGEST_KEY,'content-type':'application/json'},body:saved.raw});
 const replayData=await replay.json();
 check('native-field-packet-idempotent-replay',replay.status===201&&replayData.stored===0&&replayData.storage==='cloudflare_d1');
 const identity=await env.WATERSHED_DB.prepare('SELECT COUNT(*) n FROM creek_observations WHERE packet_id=?').bind(saved.packet_id).first();
 check('replay-retains-single-observation',identity.n===1);
 const summary=await (await watershedSummary(env,{role:'admin'})).json();
 check('live-portal-summary-from-d1',summary.storage==='cloudflare_d1'&&summary.stations.some(s=>s.node_num===2740603892)&&summary.stations.some(s=>s.node_num===1949224949&&s.latest.some(r=>Date.now()-Date.parse(r.received_at)<7200000)));
 check('portal-private-data-denied',(await watershedSummary(env,{role:'client'})).status===403);
 const ph=await (await watershedPh(env,{role:'admin'},24)).json();
 check('live-portal-ph-from-native-d1',ph.latest?.ph>=0&&ph.latest.ph<=14&&Date.now()-Date.parse(ph.latest.received_at)<7200000);
 const embeddedEnv={...env,WATERSHEDS:env.PRODUCTION,WATERSHED_OWNER_PASSWORD:env.LIVE_OWNER_PASSWORD};
 const embedded=await watershedDashboard(new Request('https://watersheds.canyoncountryecological.com/watershed-app/?node=1683604927'),embeddedEnv,{role:'admin'});
 const html=await embedded.text();check('embedded-chart-html-on-branded-route',embedded.status===200&&html.includes('/watershed-app/watershed-sensors-')&&html.includes('cces-watershed-height'));
 const privateHistory=await watershedDashboard(new Request('https://watersheds.canyoncountryecological.com/watershed-app/api/watershed-readings?node=2740603892'),embeddedEnv,{role:'admin'});check('embedded-owner-private-history',privateHistory.status===200);
 check('embedded-client-denied',(await watershedDashboard(new Request('https://watersheds.canyoncountryecological.com/watershed-app/'),embeddedEnv,{role:'client'})).status===403);
 return {ok:true,checks:checks.length,names:checks,at:new Date().toISOString()};
}

export default {
 async fetch(request,env,ctx){if(new URL(request.url).pathname==='/health')ctx.waitUntil(runOnce(env));return new Response('Cutover verification results are retained in isolated acceptance storage.');},
 async scheduled(_controller,env){await runOnce(env);}
};
async function runOnce(env){
  const version='production-cutover-20261202-v2';
  if(await env.RECEIPTS.prepare('SELECT version FROM native_acceptance_runs WHERE version=?').bind(version).first())return;
  let result;
  try{result=await verifyCutover(env);}catch(error){result={ok:false,failed_check:error.message,at:new Date().toISOString()};}
  await env.RECEIPTS.prepare('INSERT INTO native_acceptance_runs(version,ok,details,completed_at) VALUES(?,?,?,?) ON CONFLICT(version) DO NOTHING').bind(version,Number(result.ok),JSON.stringify(result),result.at).run();
}
