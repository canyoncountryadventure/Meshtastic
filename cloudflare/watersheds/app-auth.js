import {authorized} from './http.js';
import {ApiError,first} from './app-common.js';
const encoder=new TextEncoder();
export const OWNER_COOKIE='watershed_alerts_session';
export const PUBLIC_COOKIE='watershed_public_session';
export async function hash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');}
export async function signature(env,value){
 if(!env.OWNER_PASSWORD)throw new ApiError('Owner access is not configured',503);
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.OWNER_PASSWORD),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
}
function cookies(request){return Object.fromEntries((request.headers.get('cookie')||'').split(';').map(s=>s.trim().split('=')));}
export async function secureEqual(a,b){return authorized(new Request('https://auth.invalid',{headers:{'x-migration-key':String(a||'')}}),b);}
export async function owner(request,env){
 const token=cookies(request)[OWNER_COOKIE]||'',parts=token.split('.');
 if(!env.OWNER_PASSWORD||parts.length!==2||!/^\d{13}$/.test(parts[0])||!Number.isFinite(Number(parts[0]))||Number(parts[0])<=Date.now()||Number(parts[0])>Date.now()+8*3600000+60000||!/^[a-f0-9]{64}$/.test(parts[1]))return false;
 return secureEqual(parts[1],await signature(env,'watershed:'+parts[0]));
}
export async function ownerCookie(env){const exp=String(Date.now()+8*3600000);return `${OWNER_COOKIE}=${exp}.${await signature(env,'watershed:'+exp)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`;}
export const clearOwnerCookie=()=>`${OWNER_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
export function normalizeEmails(input){
 if(!Array.isArray(input)||input.length>20)throw new ApiError('Use up to 20 recipient addresses');
 const emails=[...new Set(input.map(e=>String(e).trim().toLowerCase()))];
 if(emails.some(e=>e.length>254||!/^\S+@[^\s@,<>]+\.[^\s@,<>]+$/.test(e)||/[\s,<>]/.test(e)))throw new ApiError('Enter valid email addresses');
 return emails;
}
export async function subscriber(request,env){
 const token=cookies(request)[PUBLIC_COOKIE]||'',parts=token.split('.');
 if(!env.OWNER_PASSWORD||parts.length!==3||!/^\d{13}$/.test(parts[0])||Number(parts[0])<=Date.now()||Number(parts[0])>Date.now()+30*86400000+60000||!/^[a-f0-9]{64}$/.test(parts[2]))return null;
 if(!await secureEqual(parts[2],await signature(env,'public-watershed-session:'+parts[0]+'.'+parts[1])))return null;
 try{const email=new TextDecoder().decode(Uint8Array.from(atob(parts[1].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)));return normalizeEmails([email])[0]===email?email:null;}catch{return null;}
}
export async function subscriberCookie(env,email){
 const encoded=btoa(String.fromCharCode(...encoder.encode(email))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
 const value=String(Date.now()+30*86400000)+'.'+encoded;
 return `${PUBLIC_COOKIE}=${value}.${await signature(env,'public-watershed-session:'+value)}; HttpOnly; Secure; SameSite=Lax; Path=/api/watershed-public; Max-Age=2592000`;
}
export const clearSubscriberCookie=()=>`${PUBLIC_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/api/watershed-public; Max-Age=0`;
export async function rateLimit(request,env,kind,max,seconds){
 const fingerprint=await hash(kind+':'+(request.headers.get('cf-connecting-ip')||'unknown'));
 const bucket=Math.floor(Date.now()/1000/seconds);
 const row=await first(env.DB,`INSERT INTO app_rate_limits(key,bucket,count) VALUES(?,?,1)
  ON CONFLICT(key) DO UPDATE SET bucket=excluded.bucket,count=CASE WHEN bucket=excluded.bucket THEN count+1 ELSE 1 END RETURNING count`,fingerprint,bucket);
 if(row.count>max)throw new ApiError('Too many attempts; try again later',429);
}
