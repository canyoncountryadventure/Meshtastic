export async function adapt(handler,request,env,body){
 const url=new URL(request.url),headers=Object.fromEntries(request.headers),out=new Headers();
 let status=200,response;
 const req={method:request.method,url:request.url,headers:{...headers,host:url.host,'x-forwarded-host':url.host},query:Object.fromEntries(url.searchParams),body,_request:request};
 const res={setHeader(k,v){if(!k.toLowerCase().startsWith('vercel-'))out.set(k,v);return this;},status(value){status=value;return this;},json(value){out.set('Content-Type','application/json');out.set('X-Content-Type-Options','nosniff');response=new Response(JSON.stringify(value),{status,headers:out});return response;}};
 await handler(req,res,env);if(!response)throw new Error('API handler did not produce a response');return response;
}
