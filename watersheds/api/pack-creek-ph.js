// Pack Creek and Mill Creek MX2501 history, exclusively from Neon.
import { watershedSql } from '../lib/watershed-store.js';
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({ok:false,error:'GET required'});}
 const hours=Number(req.query?.hours??12),node=Number(req.query?.node??1949224949);
 if(![1949224949,1683604927].includes(node))return res.status(400).json({ok:false,error:'Invalid pH station'});
 if(!Number.isInteger(hours)||hours<1||hours>8760)return res.status(400).json({ok:false,error:'Invalid hours'});
 try{
  const sql=watershedSql();
  const [rows,latest]=await Promise.all([
   sql`SELECT observed_at AS received_at,(metrics->>'ph')::double precision AS ph FROM creek_observations WHERE node_num=${node} AND telemetry_type='mx2501' AND jsonb_typeof(metrics->'ph')='number' AND observed_at>=NOW()-make_interval(hours=>${hours}::int) ORDER BY observed_at DESC,source_id DESC LIMIT 20000`,
   sql`SELECT observed_at AS received_at,(metrics->>'ph')::double precision AS ph FROM creek_observations WHERE node_num=${node} AND telemetry_type='mx2501' AND jsonb_typeof(metrics->'ph')='number' ORDER BY observed_at DESC,source_id DESC LIMIT 1`
  ]);
  const safe=r=>r&&typeof r.ph==='number'&&Number.isFinite(r.ph)&&r.ph>=0&&r.ph<=14&&Number.isFinite(Date.parse(r.received_at))?{ph:r.ph,received_at:new Date(r.received_at).toISOString()}:null;
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control','public, max-age=60');
  return res.status(200).json({ok:true,latest:safe(latest[0]),readings:rows.map(safe).filter(Boolean).reverse(),truncated:rows.length===20000});
 }catch(error){console.error('Pack Creek pH Neon query failed',error.name);return res.status(503).json({ok:false,error:'pH feed unavailable'});}
}
