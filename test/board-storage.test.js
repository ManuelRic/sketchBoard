import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createAutosaver,openBoardStorage} from '../dist/board-storage.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};

test('autosave serializes writes and saves edits made during an in-flight image conversion',async()=>{
 let current={text:'first'};const gate=deferred(),writes=[],states=[];
 const saver=createAutosaver({snapshot:()=>structuredClone(current),write:async value=>{writes.push(value);if(writes.length===1)await gate.promise;},onState:state=>states.push(state)});
 const first=saver.flush();current.text='latest';const second=saver.flush();assert.equal(first,second);assert.equal(writes.length,1);gate.resolve();await first;
 assert.deepEqual(writes,[{text:'first'},{text:'latest'}]);assert.equal(saver.dirty(),false);assert.equal(states.at(-1),'saved');await saver.flush();assert.equal(writes.length,2);
});
test('failed saves remain dirty and can be retried without losing the previous snapshot',async()=>{
 let current={text:'saved'},fail=true;const writes=[],states=[];
 const saver=createAutosaver({snapshot:()=>structuredClone(current),write:async value=>{if(fail)throw Error('Storage full');writes.push(value);},onState:state=>states.push(state)});
 saver.baseline(current);current.text='new work';await assert.rejects(saver.flush(),/Storage full/);assert.equal(saver.dirty(),true);assert.equal(states.at(-1),'error');fail=false;await saver.flush();assert.equal(saver.dirty(),false);assert.deepEqual(writes,[{text:'new work'}]);
});
test('rapid updates debounce into a single save and restoring a baseline does not overwrite it',async()=>{
 let current={text:'restored'};const writes=[];const saver=createAutosaver({snapshot:()=>structuredClone(current),write:async value=>writes.push(value),delay:10});saver.baseline(current);await saver.flush();assert.equal(writes.length,0);
 for(let i=0;i<5;i++){current.text=String(i);saver.schedule();}await new Promise(resolve=>setTimeout(resolve,30));assert.deepEqual(writes,[{text:'4'}]);
});
test('unavailable browser storage fails explicitly',async()=>{await assert.rejects(openBoardStorage(null),/unavailable/);});
test('board controls cannot start a drawing gesture while the Draw tool is active',()=>{
 const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8'),context={tool:'pen',gesture:null,finishText(){throw Error('Control click reached the canvas');}};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function onDown('),source.indexOf('\nfunction onMove(')),context);
 context.onDown({button:0,target:{closest:selector=>selector.includes('.floating-top')?{}:null}});assert.equal(context.gesture,null);
});

