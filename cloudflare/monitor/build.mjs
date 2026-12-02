import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
const root=resolve(new URL('../../',import.meta.url).pathname),base=resolve(root,'cloudflare/monitor'),dist=resolve(base,'dist');
await mkdir(dist,{recursive:true});
const sources=new Map();
const name=path=>'mod_'+relative(root,path).replaceAll('/','_').replaceAll('.','_')+'.mjs';
async function visit(path){
 if(sources.has(path))return;
 if(!path.startsWith(root+'/'))throw Error('Module outside repository');
 sources.set(path,'');
 let code=await readFile(path,'utf8');
 for(const match of code.matchAll(/^import\s+.+?\s+from\s*['"]([^'"]+)['"]/gm)){
  if(!match[1].startsWith('.'))throw Error('Unexpected external dependency');
  await visit(resolve(dirname(path),match[1]));
 }
 code=code.replace(/^import\s+(.+?)\s+from\s*(['"])([^'"]+)\2/gm,(_m,what,q,dep)=>'import '+what+' from '+q+'./'+name(resolve(dirname(path),dep))+q);
 sources.set(path,code);
}
await visit(resolve(base,'worker.js'));
const manifest={main_module:name(resolve(base,'worker.js')),modules:[]};
for(const [path,code] of sources){const file=name(path);await writeFile(resolve(dist,file),code);manifest.modules.push({name:file,bytes:Buffer.byteLength(code)});}
await writeFile(resolve(dist,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({modules:manifest.modules.length,total_bytes:manifest.modules.reduce((n,m)=>n+m.bytes,0)}));
