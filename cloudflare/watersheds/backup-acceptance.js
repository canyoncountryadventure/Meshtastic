import {appFetch} from './app.js';
import {normalizePackets} from './native.js';
import {replayBackups} from './app-backup.js';

// Only the dedicated isolated D1 and KV are bound by the acceptance deployment.
export async function backupAcceptance(env,action){
 if(env.ISOLATED_BACKUP_ACCEPTANCE!=='true'||env.APP_MODE!=='staging'||env.ALERTS_ENABLED!=='false'||env.TEST_DATABASE_ID!=='7f48067f-accd-4d7e-8b6c-3e165d453862')throw Error('Isolated backup acceptance required');
 const checks=[];const check=(condition,name)=>{if(!condition)throw Error(name);checks.push(name);};
 const fail={prepare(){throw Error('Simulated D1 outage');},batch(){throw Error('Simulated D1 outage');}};
 const pending=[];const call=async(body,override={})=>{const r=await appFetch(new Request('https://backup-acceptance.test/api/ingest',{method:'POST',headers:{'Content-Type':'application/json','x-ingest-key':env.INGEST_KEY},body:JSON.stringify(body)}),{...env,...override},{waitUntil(p){pending.push(p);}});return {status:r.status,data:await r.json()};};
 let state=await env.DB.prepare("SELECT value FROM app_state WHERE key='backup_acceptance_v2'").first();
 if(action==='save'){
  if(state)return {ok:true,already_started:true,state:JSON.parse(state.value)};
  const packet={from:1949224949,type:'mx2001',packet_id:Math.floor(Date.now()/1000),timestamp:Math.floor(Date.now()/1000),payload:{water_level_ft:0,temperature_c:0},radio:{rssi:-91,snr:0,hops_away:0}};
  const {rows}=await normalizePackets(packet),row=rows[0];
  const result=await call(packet,{DB:fail});
  check(result.status===201&&result.data.backed_up===1&&result.data.stored===0,'D1 outage acknowledged only after real KV save');
  check(!(await env.DB.prepare('SELECT source_id FROM creek_observations WHERE packet_id=?').bind(row.packet_id).first()),'No D1 observation written during simulated outage');
  const refused=await call({...packet,packet_id:packet.packet_id+1},{DB:fail,BACKUP:{async get(){return null;},async put(){throw Error('Simulated KV outage');}}});
  check(refused.status===503,'D1 plus KV failure refuses acknowledgement');
  await env.DB.prepare("INSERT INTO app_state(key,value) VALUES('backup_acceptance_v2',?)").bind(JSON.stringify({packet,row,checks,phase:'saved'})).run();
  return {ok:true,phase:'saved',checks};
 }
 if(!state)throw Error('Run save first');state=JSON.parse(state.value);
 if(action==='replay'){
  if(state.phase==='complete')return {ok:true,already_verified:true,checks:state.checks};
  const saved=await env.BACKUP.get('pending:'+state.row.packet_id,{type:'json'});
  if(!saved)return {ok:false,waiting_for_kv_visibility:true};
  check(saved.row.raw===state.row.raw&&saved.row.metrics===state.row.metrics,'Real KV preserves complete raw packet and zero-valued metrics');
  const retry=await call(state.packet,{DB:fail});check(retry.status===201&&retry.data.backed_up===1,'Duplicate outage upload is acknowledged safely');
  let blocked=false;try{await replayBackups({...env,DB:fail});}catch{blocked=true;}
  check(blocked&&Boolean(await env.BACKUP.get('pending:'+state.row.packet_id)),'Failed replay retains durable KV packet');
  const replay=await replayBackups(env);check(replay.replayed===1,'Recovery replays the real KV packet into isolated D1');
  const row=await env.DB.prepare('SELECT * FROM creek_observations WHERE packet_id=?').bind(state.row.packet_id).first();
  check(Boolean(row)&&row.raw===state.row.raw&&JSON.parse(row.metrics).water_level_ft===0&&row.temperature_c===0,'D1 recovery preserves packet identity, raw JSON and zero values');
  const repeated=await call(state.packet);check(repeated.status===201&&repeated.data.stored===0,'Retry after recovery does not duplicate observation');
  check((await env.DB.prepare('SELECT COUNT(*) AS n FROM creek_observations WHERE packet_id=?').bind(state.row.packet_id).first()).n===1,'Exactly one recovered observation exists');
  check(!await env.BACKUP.get('pending:'+state.row.packet_id),'KV item removed only after confirmed D1 recovery');
  const deliveries=await env.DB.prepare("SELECT COUNT(*) AS n FROM alert_deliveries WHERE created_at>=?").bind(state.row.received_at).first();check(deliveries.n===0,'No email delivery created by isolated acceptance');
  await Promise.all(pending);state.phase='complete';state.checks.push(...checks);
  await env.DB.prepare("UPDATE app_state SET value=? WHERE key='backup_acceptance_v2'").bind(JSON.stringify(state)).run();
  return {ok:true,phase:'complete',checks:state.checks};
 }
 throw Error('Unknown action');
}
