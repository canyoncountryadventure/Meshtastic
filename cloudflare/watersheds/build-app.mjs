import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,dirname,relative,extname} from 'node:path';
import {PRIVATE_STATION_IDS} from '../../lib/private-station-policy.js';
const root=resolve(new URL('../../',import.meta.url).pathname),base=resolve(root,'cloudflare/watersheds'),dist=resolve(base,'dist/app');
await mkdir(dist,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon'};
const assets={};
const watershedFiles=new Set(['index.html','notifications.html','watershed.css','watershed-alerts.css','qaqc.css','system-admin-auth-20261124.js','watershed-public.js','qaqc.js','qaqc-compare.js','qaqc-engine.js','qaqc-statistics.js','watershed-sensors-20261130-mx2001-flow-v6.js','water-quality.js','visitor-count.js']);
const meshFiles=new Set(['index.html','dashboard.css','dashboard.js','fishlake.js','network-sensors.js','combined-monitor.js']);
for(const [directory,prefix]of [[resolve(root,'watersheds'),''],[root,'']]){
 for(const file of await readdir(directory,{withFileTypes:true})){
  if(!file.isFile()||!types[extname(file.name)]||file.name==='package.json'||file.name==='package-lock.json'||file.name==='vercel.json')continue;
  if(!(directory===root?meshFiles:watershedFiles).has(file.name))continue;
  const key=directory===root&&file.name==='index.html'?'/mesh.html':'/'+file.name;
  if(directory===root&&assets[key])continue;
  const bytes=await readFile(resolve(directory,file.name)),type=types[extname(file.name)],textual=/text|javascript|json|svg/.test(type);
  let body=textual?bytes.toString('utf8'):bytes.toString('base64');
  if(textual)body=body.replaceAll('https://seutahwatersheds.vercel.app/','/').replace('<script defer src="/_vercel/insights/script.js"></script>','');
  if(directory!==root&&file.name==='index.html')body=body.replace(/<option value="2740603892">Moab<\/option>/g,'');
  if(file.name==='watershed-sensors-20261130-mx2001-flow-v6.js')body=body.replace(/const PS_STATIONS=\[[^\]]*\];/,'const PS_STATIONS='+JSON.stringify(PRIVATE_STATION_IDS)+';');
  assets[key]={body,type,...(!textual?{base64:true}:{})};
 }
}
const entry=resolve(base,'app.js'),sources=new Map();
async function visit(path){
 if(sources.has(path))return;sources.set(path,'');
 let code=await readFile(path,'utf8');
 if(path===resolve(base,'app-assets.js')){sources.set(path,'export default '+JSON.stringify(assets)+';\n');return;}
 const deps=[...code.matchAll(/^import\s+.+?\s+from\s*['"]([^'"]+)['"]/gm)].map(m=>m[1]);
 for(const dep of deps){if(!dep.startsWith('.'))throw Error('Unexpected external import: '+dep);await visit(resolve(dirname(path),dep));}
 code=code.replace(/^import\s+(.+?)\s+from\s*(['"])([^'"]+)\2/gm,(_m,what,q,dep)=>'import '+what+' from '+q+'./'+moduleName(resolve(dirname(path),dep))+q);
 sources.set(path,code);
}
function moduleName(path){if(!path.startsWith(root+'/'))throw Error('Module outside repository');return 'mod_'+relative(root,path).replaceAll('/','_').replaceAll('.','_')+'.mjs';}
await visit(entry);
const manifest={main_module:moduleName(entry),modules:[],assets:Object.keys(assets).length};
for(const [path,code]of sources){const name=moduleName(path);await writeFile(resolve(dist,name),code);manifest.modules.push({name,bytes:Buffer.byteLength(code)});}
await writeFile(resolve(dist,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({modules:manifest.modules.length,assets:manifest.assets,total_bytes:manifest.modules.reduce((n,m)=>n+m.bytes,0)}));
