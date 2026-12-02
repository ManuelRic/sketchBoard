import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('new notifications promote to the top layer and replace the old dismissal timer',()=>{
 const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8'),timers=new Map(),events=[];let open=false,index=0;
 const toast={textContent:'',matches:()=>open,showPopover(){open=true;events.push('show')},hidePopover(){open=false;events.push('hide')},classList:{add(){},remove(){}}},context={$:()=>toast,clearTimeout:id=>timers.delete(id),setTimeout:fn=>{timers.set(++index,fn);return index}};
 vm.createContext(context);vm.runInContext(source.split('\n').find(line=>line.startsWith('function notify(')),context);
 context.notify('First message');context.notify('Second message');assert.equal(toast.textContent,'Second message');assert.deepEqual(events,['show','hide','show']);assert.equal(timers.size,1);assert.equal(open,true);
 timers.values().next().value();assert.equal(open,false);
});
