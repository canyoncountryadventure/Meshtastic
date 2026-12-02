import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
const root=resolve(new URL('../../',import.meta.url).pathname),entry=resolve(root,'cloudflare/watersheds/backup-acceptance.js'),dist=resolve(root,'cloudflare/watersheds/dist/backup-acceptance');
await mkdir(dist,{recursive:true});const sources=new Map();
const name=path=>'mod_'+relative(root,path).replaceAll('/','_').replaceAll('.','_')+'.mjs';
async function visit(path){if(sources.has(path))return;sources.set(path,'');let code=await readFile(path,'utf8');if(path.endsWith('/app-assets.js'))code='export default {};';else {for(const m of code.matchAll(/^import\s+.+?\s+from\s*['"]([^'"]+)['"]/gm)){if(!m[1].startsWith('.'))throw Error('Unexpected external module');await visit(resolve(dirname(path),m[1]));}code=code.replace(/^import\s+(.+?)\s+from\s*(['"])([^'"]+)\2/gm,(_m,what,q,dep)=>'import '+what+' from '+q+'./'+name(resolve(dirname(path),dep))+q);}sources.set(path,code);}
await visit(entry);const manifest={main_module:'acceptance-entry.mjs',modules:[]};
for(const [path,content]of sources){const module=name(path);await writeFile(resolve(dist,module),content);manifest.modules.push({name:module});}
const controller="import {backupAcceptance} from './"+name(entry)+"';\nimport {authorized} from './mod_cloudflare_watersheds_http_js.mjs';\nexport default {async fetch(request,env){if(!await authorized(request,env.INGEST_KEY,'x-acceptance-key'))return Response.json({ok:false},{status:401});try{return Response.json(await backupAcceptance(env,new URL(request.url).searchParams.get('action')));}catch(error){return Response.json({ok:false,error:error.message},{status:503});}}};\n";
await writeFile(resolve(dist,manifest.main_module),controller);manifest.modules.push({name:manifest.main_module});await writeFile(resolve(dist,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({modules:manifest.modules.length,isolated_only:true}));
