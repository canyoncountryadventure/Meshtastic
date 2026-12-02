import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWatershedView} from './watershed-view.js';

function fixture(){
 const events={},attributes={},writes=[];let refreshes=0,reloads=0;
 const button={disabled:false,click(){refreshes++;}};
 const frame={style:{},contentDocument:{getElementById:id=>id==='refresh'?button:null},contentWindow:{location:{reload(){reloads++;}}},addEventListener(name,fn){events[name]=fn;},getAttribute:name=>attributes[name]??null,setAttribute(name,value){attributes[name]=value;writes.push([name,value]);}};
 const status={hidden:true,textContent:''},origin='https://monitor.canyoncountryecological.com';
 return {view:createWatershedView({frame,status,origin}),frame,status,events,button,writes,origin,get refreshes(){return refreshes;},get reloads(){return reloads;}};
}
test('first entry opens the watershed dashboard directly and repeated tab visits preserve the selected station and chart range',()=>{
 const f=fixture();f.view.enter();f.view.enter();
 assert.deepEqual(f.writes,[['src','/watershed-app/']]);assert.equal(f.status.hidden,false);
 f.events.load();f.view.enter();
 assert.equal(f.status.hidden,true);assert.equal(f.writes.length,1);assert.equal(f.reloads,0);
});
test('refresh uses the visible watershed chart controls without resetting the station selector',()=>{
 const f=fixture();f.view.enter();f.events.load();f.view.refresh();
 assert.equal(f.refreshes,1);assert.equal(f.writes.length,1);assert.equal(f.reloads,0);
 f.button.disabled=true;f.view.refresh();assert.equal(f.refreshes,1);
});
test('only the same-origin watershed frame can resize the page; loading failures remain visible',()=>{
 const f=fixture(),message={origin:f.origin,source:f.frame.contentWindow,data:{type:'cces-watershed-height',height:2450.5}};
 f.view.resize({...message,origin:'https://other.test'});assert.equal(f.frame.style.height,undefined);
 f.view.resize({...message,source:{}});assert.equal(f.frame.style.height,undefined);
 f.view.resize(message);assert.equal(f.frame.style.height,'2451px');
 f.view.resize({...message,data:{type:'cces-watershed-height',height:100001}});assert.equal(f.frame.style.height,'2451px');
 f.events.error();assert.equal(f.status.hidden,false);assert.match(f.status.textContent,/could not load/);
});
