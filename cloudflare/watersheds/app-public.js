import {ApiError,json,all,first,run,decodeRule,now} from './app-common.js';
import {hash,subscriber,subscriberCookie,clearSubscriberCookie,normalizeEmails,rateLimit} from './app-auth.js';
import {STATIONS,PARAMETERS,validateRule,storedRule,displayRule} from './rules.js';
import {privateStation} from './app-data.js';
import {KNOWN_STATIONS} from '../../lib/ingest-packet.js';
import {sendEmail} from './app-alerts.js';
function token(){return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');}
const id=value=>{const n=Number(value);if(!Number.isSafeInteger(n)||n<1)throw new ApiError('Invalid rule ID');return n;};
export async function publicSubscriptions(request,env,body={}){
 const db=env.DB;
 if(!env.OWNER_PASSWORD)throw new ApiError('Public email access is not configured',503);
 if(request.method==='POST'&&body.action==='request_link'){
  if(env.ALERTS_ENABLED!=='true')throw new ApiError('Email delivery is disabled in this environment',503);
  const email=normalizeEmails([body.email])[0];await rateLimit(request,env,'email-link',10,3600);
  const volume=await first(db,"SELECT COUNT(*) AS n FROM watershed_public_email_access WHERE julianday(last_requested_at)>julianday('now','-1 hour')");
  if(volume.n>=60)return json({ok:true,message:'If eligible, check your email for a sign-in link.'});
  const secret=token(),saved=await first(db,`INSERT INTO watershed_public_email_access(email,token_hash,token_expires_at,last_requested_at) VALUES(?,?,?,?)
   ON CONFLICT(email) DO UPDATE SET token_hash=excluded.token_hash,token_expires_at=excluded.token_expires_at,last_requested_at=excluded.last_requested_at
   WHERE julianday(watershed_public_email_access.last_requested_at)<julianday('now','-10 minutes') RETURNING email`,email,await hash(secret),new Date(Date.now()+1200000).toISOString(),now());
  if(saved)await sendEmail(env,email,'Confirm your Moab Watersheds email alerts',`To set up or manage your own Moab Watersheds notifications, open this secure one-time link (valid for 20 minutes):\n\nhttps://seutwatersheds.pro/notifications#verify=${encodeURIComponent(secret)}\n\nIf you did not request this, ignore the message. Your email is not subscribed until you confirm.`);
  return json({ok:true,message:'If the request is eligible, check your email for a private sign-in link. Allow up to 10 minutes between requests.'});
 }
 if(request.method==='POST'&&body.action==='verify'){
  if(typeof body.token!=='string'||!/^[A-Za-z0-9_-]{40,100}$/.test(body.token))throw new ApiError('Invalid or expired link',401);
  const saved=await first(db,"UPDATE watershed_public_email_access SET token_hash=NULL,token_expires_at=NULL,verified_at=? WHERE token_hash=? AND julianday(token_expires_at)>julianday('now') RETURNING email",now(),await hash(body.token));
  if(!saved)throw new ApiError('Link expired or already used. Request another.',401);
  return json({ok:true},200,{'Set-Cookie':await subscriberCookie(env,saved.email)});
 }
 if(request.method==='POST'&&body.action==='logout')return json({ok:true},200,{'Set-Cookie':clearSubscriberCookie()});
 const email=await subscriber(request,env);if(!email)throw new ApiError('Verify your email address to manage your subscriptions',401);
 if(request.method==='GET'){
  const rules=await all(db,'SELECT * FROM alert_rules WHERE owner_email=? ORDER BY id DESC',email);
  return json({ok:true,email,rules:rules.map(r=>{const {recipients,...rule}=displayRule(decodeRule(r));return rule;}),stations:STATIONS.filter(([node])=>!privateStation(node)),parameters:PARAMETERS});
 }
 if(body.action==='save_rule'){
  if(privateStation(body.node_num))throw new ApiError('Private stations are not available for public subscriptions',403);
  let rule;try{rule=validateRule(storedRule(body));}catch(e){throw new ApiError(e.message);}
  rule.station_name=KNOWN_STATIONS.get(rule.node_num)||rule.station_name;
  const values=[rule.node_num,rule.station_name,rule.parameter,rule.direction,rule.threshold,rule.reset_value,Number(rule.enabled),JSON.stringify([email])];
  if(body.id){
   const saved=await first(db,'UPDATE alert_rules SET node_num=?,station_name=?,parameter=?,direction=?,threshold=?,reset_value=?,enabled=?,recipients=?,active=0,last_observed_at=?,revision=revision+1,updated_at=? WHERE id=? AND owner_email=? RETURNING id',...values,now(),now(),id(body.id),email);
   if(!saved)throw new ApiError('Rule not found',404);
  }else{
   const saved=await first(db,"INSERT INTO alert_rules(id,node_num,station_name,parameter,direction,threshold,reset_value,enabled,recipients,owner_email,last_observed_at) SELECT (SELECT next_id FROM app_sequences WHERE name='alert_rules'),?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM alert_rules WHERE owner_email=?)<8 RETURNING id",...values,email,now(),email);
   if(!saved)throw new ApiError('Use up to 8 subscriptions per email');
  }
  return json({ok:true});
 }
 if(body.action==='delete_rule'){
  const saved=await first(db,'DELETE FROM alert_rules WHERE id=? AND owner_email=? RETURNING id',id(body.id),email);
  if(!saved)throw new ApiError('Rule not found',404);return json({ok:true});
 }
 throw new ApiError('Unknown action');
}
