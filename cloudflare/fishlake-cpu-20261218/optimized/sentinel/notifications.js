export function validTopic(topic){return typeof topic==='string'&&/^[A-Za-z0-9_-]{12,80}$/.test(topic)&&!['docs','settings','account','login','signup'].includes(topic);}
export async function publishNtfy(env,topic,title,message,priority='default'){
 if(!validTopic(topic))throw Error('Invalid ntfy topic');
 const headers={'Title':title,'Priority':priority,'Content-Type':'text/plain; charset=utf-8','Tags':'warning'};
 if(env.NTFY_TOKEN)headers.Authorization='Bearer '+env.NTFY_TOKEN;
 const response=await fetch('https://ntfy.sh/'+encodeURIComponent(topic),{method:'POST',headers,body:message,redirect:'error'});
 if(!response.ok){const e=Error('ntfy HTTP '+response.status);e.retryAfter=Number(response.headers.get('Retry-After'))||0;throw e;}
 const result=await response.json();return result.id||null;
}
export async function deliverNtfy(env,c){
 const db=env.FISHLAKE_DB,now=Date.now(),stamp=new Date(now).toISOString();
 if(!validTopic(c.ntfy_topic))return;
 const labels={'alarm':'High-water alarm','station-offline':'Station offline','gateway-offline':'Gateway offline','pump1-fault':'Pump 1 fault','pump2-fault':'Pump 2 fault','pump1-high-current':'Pump 1 high current','pump2-high-current':'Pump 2 high current','pump-telemetry-overdue':'Pump telemetry overdue'};
 const due=(await db.prepare('SELECT id FROM fishlake_ntfy_outbox WHERE topic=? AND sent_at IS NULL AND due_at<=? AND (claim_until IS NULL OR claim_until<=?) ORDER BY due_at,id LIMIT 4').bind(c.ntfy_topic,stamp,stamp).all()).results;
 for(const item of due){
  const claim=await db.prepare("UPDATE fishlake_ntfy_outbox SET attempts=attempts+1,claim_until=? WHERE id=? AND topic=? AND sent_at IS NULL AND due_at<=? AND (claim_until IS NULL OR claim_until<=?) AND EXISTS(SELECT 1 FROM fishlake_ntfy_settings WHERE id=1 AND enabled=1 AND topic=? AND topic=verified_topic) AND EXISTS(SELECT 1 FROM fishlake_operations WHERE gateway_id='heltec-fishlake' AND notifications_enabled=1) RETURNING *").bind(new Date(now+120000).toISOString(),item.id,c.ntfy_topic,stamp,stamp,c.ntfy_topic).first();
  if(!claim)continue;
  try{
   const restored=claim.phase==='restored',label=labels[claim.kind]||claim.kind;
   const provider=await publishNtfy(env,c.ntfy_topic,(restored?'RESTORED: ':'ALERT: ')+label,'Fishlake / '+c.station_name+' — '+label+(restored?' restored':' active')+'\nEvent: '+claim.created_at+'\nhttps://fishlake.canyoncountryecological.com/',claim.kind==='alarm'&&!restored?'urgent':'default');
   await db.prepare('UPDATE fishlake_ntfy_outbox SET sent_at=?,provider_id=?,error=NULL,claim_until=NULL WHERE id=?').bind(new Date().toISOString(),provider,claim.id).run();
   // Retain the existing dashboard delivery indicators without deleting email history.
   const alertId=claim.id.slice(0,claim.id.lastIndexOf(':')),table=claim.kind.startsWith('pump')?'fishlake_pump_alerts':'fishlake_alerts',field=restored?'recovery_sent_at':'sent_at';
   await db.prepare('UPDATE '+table+' SET '+field+'=COALESCE('+field+',?),delivery_error=NULL WHERE id=?').bind(new Date().toISOString(),alertId).run();
  }catch(e){
   const delay=Math.min(3600000,Math.max(300000,Number(e.retryAfter||0)*1000,300000*Math.pow(2,Math.min(4,claim.attempts-1))));
   await db.prepare('UPDATE fishlake_ntfy_outbox SET error=?,due_at=?,claim_until=NULL WHERE id=?').bind(String(e.message||'ntfy unavailable').slice(0,160),new Date(Date.now()+delay).toISOString(),claim.id).run();
  }
 }
}
