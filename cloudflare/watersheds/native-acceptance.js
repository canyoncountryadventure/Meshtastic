// Runs only in the dedicated native-writer acceptance database. Sends no emails.
export const NATIVE_ACCEPTANCE_VERSION='native-writer-v2';
export async function runNativeAcceptance(env,handle){
 const previous=await env.DB.prepare('SELECT ok FROM native_acceptance_runs WHERE version=?').bind(NATIVE_ACCEPTANCE_VERSION).first();
 if(previous?.ok===1)return {ok:true,already_verified:true};
 const checks=[];
 const check=(condition,name)=>{if(!condition)throw new Error(name);checks.push(name);};
 const post=async(body,key=env.INGEST_KEY,path='/api/ingest')=>{
  const response=await handle(new Request('https://native-staging.test'+path,{method:'POST',headers:{'Content-Type':'application/json','x-ingest-key':key||''},body:JSON.stringify(body)}),env);
  return {status:response.status,body:await response.json()};
 };
 const packet=(id,type='device',payload={battery_percent:90,voltage:3.7})=>({type,from:1949224949,packet_id:id,timestamp:1796184000,payload,radio:{rssi:-87,snr:4.5,hops_away:2}});
 let ok=false,error;
 try{
  // Reset only this isolated acceptance database, never the replica or production.
  await env.DB.batch([
   env.DB.prepare('DELETE FROM creek_observations'),env.DB.prepare('DELETE FROM native_ingest_alert_queue'),
   env.DB.prepare('DELETE FROM telemetry_deleted_observations'),env.DB.prepare('DELETE FROM cc01_sensor_events')
  ]);
  let r=await post(packet(4000000001),'incorrect-key');
  check(r.status===401,'unauthorized writes rejected');
  r=await post([packet(4000000001),{...packet(4000000002),from:123}]);
  check(r.status===400&&(await env.DB.prepare('SELECT COUNT(*) AS n FROM creek_observations').first()).n===0,'invalid mixed batch writes nothing');
  await env.DB.prepare("INSERT INTO creek_observations(source_id,node_num,observed_at,received_at,telemetry_type,packet_id) VALUES(1000000000000,1949224949,'1970-01-01T00:00:11Z','2026-12-01T00:00:00Z','device','acceptance:imported-history')").run();
  const raw=packet(4000000003,'mx2001',{water_level_ft:0,temperature_c:0,logger_mac:'D6:72:72:0F:FD:05'});
  r=await post(raw);
  check(r.status===201&&r.body.stored===1&&r.body.reading.temperature_c===0,'direct D1 insert preserves zero temperature');
  check(r.body.reading.id>1000000000000,'new IDs follow the imported historical ID range');
  const saved=await env.DB.prepare('SELECT * FROM creek_observations WHERE packet_id=?').bind('mesh:1949224949:4000000003').first();
  check(JSON.stringify(JSON.parse(saved.raw))===JSON.stringify(raw)&&JSON.parse(saved.metrics).water_level_ft===0&&JSON.parse(saved.radio).hops_away===2,'raw payload, zero stage and radio route preserved');
  r=await post(raw);
  check(r.status===201&&r.body.stored===0,'replayed packet is acknowledged without a duplicate');
  const batch=Array.from({length:64},(_,i)=>packet(4000000100+i));
  r=await post(batch);
  check(r.status===201&&r.body.stored===64,'full 64-packet transaction accepted');
  r=await post([...batch,batch[0]]);
  check(r.status===413,'oversized packet batch rejected');
  const ph=packet(4000000003,'mx2501',{protocol:1,logger_model:'MX2501',logger_mac:'D6:72:72:0F:FD:05',sequence:1,ph:7.6,temperature_c:0,electrode_mv:-25});
  r=await post(ph);
  check(r.status===201&&r.body.stored===1,'pH has an independent packet identity');
  const phRow=await env.DB.prepare('SELECT source_id FROM creek_observations WHERE packet_id=?').bind('mx2501:1949224949:4000000003').first();
  check(!(await env.DB.prepare('SELECT reading_id FROM native_ingest_alert_queue WHERE reading_id=?').bind(phRow.source_id).first()),'pH does not enter the MX2001 temperature alert queue');
  const before=(await env.DB.prepare('SELECT COUNT(*) AS n FROM creek_observations').first()).n;
  r=await post({...ph,payload:{...ph.payload,logger_mac:'F3:D3:B4:A2:51:EB'}});
  check(r.status===400&&(await env.DB.prepare('SELECT COUNT(*) AS n FROM creek_observations').first()).n===before,'wrong Pack Creek pH logger rejected');
  r=await post({from:3388602087});
  check(r.status===200&&r.body.paused===1&&r.body.stored===0,'retired station acknowledged without storage');
  const event={type:'event',sensor:'hobo',status:'timeout',packet_id:4000000200};
  await post(event,env.INGEST_KEY,'/api/ingest?control=cc01');
  r=await post(event,env.INGEST_KEY,'/api/ingest?control=cc01');
  check(r.status===201&&(await env.DB.prepare('SELECT COUNT(*) AS n FROM cc01_sensor_events WHERE packet_id=4000000200').first()).n===1,'control events deduplicated');
  r=await post({type:'report',version:1,water_enabled:true,hobo_enabled:false},env.INGEST_KEY,'/api/ingest?control=cc01');
  check(r.status===200&&(await env.DB.prepare('SELECT applied_hobo_enabled FROM cc01_gateway_control WHERE id=1').first()).applied_hobo_enabled===0,'control report stored as booleans');
  // A real D1 trigger fails the second item. Verify the first item and its alert
  // work item roll back with it, rather than relying on mocked transactions.
  await env.DB.prepare('UPDATE creek_stations SET enabled=0 WHERE node_num=1683604927').run();
  r=await post([packet(4000000301),{...packet(4000000302),from:1683604927}]);
  await env.DB.prepare('UPDATE creek_stations SET enabled=1 WHERE node_num=1683604927').run();
  check(r.status===503&&!(await env.DB.prepare('SELECT source_id FROM creek_observations WHERE packet_id=?').bind('mesh:1949224949:4000000301').first()),'failed D1 batch rolls back all readings and returns retry status');
  const removed=packet(4000000400);
  r=await post(removed);
  const removedId=r.body.reading.id;
  await env.DB.batch([
   env.DB.prepare('INSERT INTO telemetry_deleted_observations(original_source_id,removal_reason,observation) VALUES(?,?,?)').bind(removedId,'isolated acceptance deletion',JSON.stringify({packet_id:'mesh:1949224949:4000000400'})),
   env.DB.prepare('DELETE FROM creek_observations WHERE source_id=?').bind(removedId)
  ]);
  r=await post(removed);
  check(r.status===201&&r.body.stored===0,'deleted packet replay cannot resurrect archived data');
  r=await post(packet(4000000401));
  check(r.body.reading.id>removedId,'observation IDs are not reused after deletion');
  const concurrent=await Promise.all([post(packet(4000000500)),post(packet(4000000500))]);
  check(concurrent.every(r=>r.status===201)&&concurrent.reduce((n,r)=>n+r.body.stored,0)===1,'concurrent retries store one observation');
  const unqueued=(await env.DB.prepare("SELECT COUNT(*) AS n FROM creek_observations o WHERE o.telemetry_type!='mx2501' AND NOT EXISTS(SELECT 1 FROM native_ingest_alert_queue q WHERE q.reading_id=o.source_id)").first()).n;
  check(unqueued===0,'durable alert work exists for every eligible committed reading');
  ok=true;
 }catch(e){error=e.message;}
 const details={checks,...(error?{error}:{}),external_requests:0,email_delivery:'disabled',production_traffic:'unchanged'};
 await env.DB.prepare('INSERT INTO native_acceptance_runs(version,ok,details,completed_at) VALUES(?,?,?,?) ON CONFLICT(version) DO UPDATE SET ok=excluded.ok,details=excluded.details,completed_at=excluded.completed_at')
  .bind(NATIVE_ACCEPTANCE_VERSION,Number(ok),JSON.stringify(details),new Date().toISOString()).run();
 if(!ok)throw new Error('Native acceptance failed: '+error);
 return {ok,checks:checks.length};
}
