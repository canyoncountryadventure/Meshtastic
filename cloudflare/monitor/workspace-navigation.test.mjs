import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('./worker.js',import.meta.url),'utf8');
test('the complete monitor page script parses in a browser JavaScript engine',()=>{
 const inline=source.match(/<script>([\s\S]*?)<\/script>/);
 assert.ok(inline,'monitor page should contain a script');
 const rendered=inline[1].replace('${createWatershedView.toString()}','function () {}');
 assert.doesNotThrow(()=>new vm.Script(rendered));
});
const navigation=source.slice(source.indexOf('function brandedWorkspaceRoute(){'),source.indexOf('let dqRequest=0;'));
function page(role='admin',hash='#mesh'){
 const nodes=new Map(),calls={watersheds:0,legacy:0,home:0,navigations:[]};
 const element=selector=>{if(!nodes.has(selector))nodes.set(selector,{hidden:true,value:'',textContent:''});return nodes.get(selector);};
 const context={me:{role},initialized:true,activeClient:null,currentView:'home',cvMode:'stations',cvToken:0,cvSelected:null,state:{clients:[]},location:{hash,assign(url){calls.navigations.push(url)}},document:{body:{classList:{toggle(){}}}},$:element,
  history:{replaceState(_state,_title,value){context.location.hash=value;}},
  watershedView:{enter(){calls.watersheds++;}},loadWatersheds(){},loadHome(){calls.home++;},loadMesh(){calls.legacy++;},markWorkspaceNav(){},draw(){},refreshPumpSelect(){},pumpStations(){return []},closeStationDetail(){},loadPumpDiagnostics(){}};
 vm.createContext(context);vm.runInContext(navigation,context);
 return {context,nodes,calls,element,open:route=>context.showView(route)};
}
test('a saved legacy mesh link opens the real watershed dashboard on first render and rewrites the stale URL',()=>{
 const p=page();p.open(p.context.location.hash.slice(1));
 assert.equal(p.context.currentView,'watersheds');assert.equal(p.context.location.hash,'#watersheds');
 assert.equal(p.element('#watersheds-view').hidden,false);assert.equal(p.element('#mesh-view').hidden,true);
 assert.equal(p.calls.watersheds,1);assert.equal(p.calls.legacy,0);
});
test('the watershed navigation button and returning from another workspace never invoke the DYP-only screen',()=>{
 const p=page('admin','#watersheds');
 p.open('watersheds');p.open('home');p.open('watersheds');
 assert.equal(p.context.currentView,'watersheds');assert.equal(p.calls.home,1);
 assert.equal(p.calls.watersheds,2);assert.equal(p.calls.legacy,0);
 assert.equal(p.element('#mesh-view').hidden,true);
});
test('legacy-link normalization preserves administrator-only watershed access',()=>{
 const p=page('client');p.open('mesh');
 assert.equal(p.context.currentView,'home');assert.equal(p.context.location.hash,'#home');
 assert.equal(p.element('#watersheds-view').hidden,true);assert.equal(p.element('#mesh-view').hidden,true);
 assert.equal(p.calls.watersheds,0);assert.equal(p.calls.legacy,0);
});

test('notification management is located only in the owner Administrative workspace',()=>{
 const watershed=source.slice(source.indexOf('<section id="watersheds-view"'),source.indexOf('<section id="admin-view"'));
 const admin=source.slice(source.indexOf('<section id="admin-view"'),source.indexOf('<section id="setup-view"'));
 assert.doesNotMatch(watershed,/watershed-app\/notifications/);
 assert.match(watershed,/id="watersheds-refresh"/);
 assert.match(admin,/id="admin-notifications" href="\/watershed-app\/notifications"/);
 const client=page('client');client.open('admin');assert.equal(client.element('#admin-view').hidden,true);
});

test('retired Castle Valley is excluded from navigation, overview cards, and old workspace routes',()=>{
 const p=page('admin','#client/cv/alarms');
 p.context.state.clients=[{id:'cv',name:'Castle Valley'},{id:'fish',name:'Fishlake NF'}];
 assert.deepEqual(Array.from(p.context.visibleWorkspaces(),c=>c.id),['fish']);
 p.open('client/cv/alarms');assert.equal(p.context.currentView,'home');assert.equal(p.context.location.hash,'#home');
 p.open('client/cv/pumps');assert.equal(p.context.currentView,'home');
 p.context.location.hostname='castlevalley.canyoncountryecological.com';
 assert.equal(p.context.brandedWorkspaceRoute(),'home');
 p.context.location.hostname='fishlake.canyoncountryecological.com';
 // The route helper uses clientRoute in the browser; provide the same helper for this VM.
 p.context.clientRoute=(id,tab='alarms')=>'client/'+id+'/'+tab;
 assert.equal(p.context.brandedWorkspaceRoute(),'client/fish/alarms');
 assert.match(source,/for\(const c of visibleWorkspaces\(\)\)\{const b=el\('button'/);
 assert.match(source,/for\(const c of visibleWorkspaces\(\)\)\{/);
 assert.match(source,/visibleIds=new Set\(visibleWorkspaces\(\)/);
 assert.equal(p.context.state.clients.length,2);
});

test('Fishlake workspace and saved station links stay on the main monitor',()=>{
 const p=page('client','#client/fish/alarms');
 p.context.state.clients=[{id:'fish',name:'Fishlake NF'},{id:'other',name:'Other client'}];
 p.context.clientRoute=(id,tab='alarms')=>'client/'+id+'/'+tab;
 p.open('client/fish/alarms');
 assert.equal(p.context.currentView,'lift');
 assert.equal(p.context.activeClient,'fish');
 assert.equal(p.element('#lift-view').hidden,false);
 p.open('client/fish/pumps');
 assert.equal(p.context.currentView,'pumps');
 assert.deepEqual(p.calls.navigations,[]);
 assert.match(source,/st\.fishlake=\{state:latest\?\.state/);
 assert.match(source,/if\(station\.fishlake\)\{/);
 assert.doesNotMatch(source,/id="fishlake-operations-link"/);
});
