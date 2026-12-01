// Only public Pack Creek pH; no credentials, logger MACs, or private station data.
const origin='https://cces-mesh-remote.raspy-lake-a7f4.workers.dev/public/pack-creek-ph';
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({ok:false,error:'GET required'});}
 const hours=Number(req.query?.hours??12);
 if(!Number.isInteger(hours)||hours<1||hours>8760)return res.status(400).json({ok:false,error:'Invalid hours'});
 try{
  const upstream=await fetch(origin+'?hours='+hours,{signal:AbortSignal.timeout(8000),redirect:'error'});
  if(!upstream.ok)throw Error('upstream');
  const d=await upstream.json();
  if(d.ok!==true||!Array.isArray(d.readings)||d.readings.length>20000)throw Error('invalid');
  const safe=r=>r&&typeof r.ph==='number'&&Number.isFinite(r.ph)&&r.ph>=0&&r.ph<=14&&typeof r.received_at==='string'&&Number.isFinite(Date.parse(r.received_at))?{ph:r.ph,received_at:new Date(r.received_at).toISOString()}:null;
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control','public, max-age=60');
  return res.status(200).json({ok:true,latest:safe(d.latest),readings:d.readings.map(safe).filter(Boolean),truncated:d.truncated===true});
 }catch{return res.status(503).json({ok:false,error:'pH feed unavailable'});}
}
