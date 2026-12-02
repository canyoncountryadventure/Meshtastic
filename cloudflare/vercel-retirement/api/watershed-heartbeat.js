export default function handler(_request,response){
 response.setHeader('Cache-Control','no-store');
 return response.status(410).json({ok:false,retired:true,service:'cces-watersheds',health:'https://cces-watersheds.raspy-lake-a7f4.workers.dev/health'});
}
