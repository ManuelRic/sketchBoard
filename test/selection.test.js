import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSelectionBox,pointInEllipse,pointInPolygon,selectByRegion,magicSelect} from '../dist/selection.js';
import {toggleSelection} from '../dist/selection.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Shift selection toggles individual items without duplicates or mutating the old group',()=>{
  const original=['a'];const group=toggleSelection(original,'b');assert.deepEqual(original,['a']);assert.deepEqual(group,['a','b']);assert.deepEqual(toggleSelection(group,'a'),['b']);assert.deepEqual(toggleSelection(['a','a'],'b'),['a','b']);assert.deepEqual(toggleSelection(['a'],'a'),[]);
});
test('canvas Shift-click adds and removes items while normal clicks replace selection',()=>{
  const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8'),objects=[{id:'a',layer:'one'},{id:'b',layer:'two'},{id:'c',layer:'one'}];let ids=['a'];
  const context={gesture:null,tool:'select',space:false,selectionMode:'point',curvePointArrow:null,selectedMany:[],board:{},finishText(){},point:()=>({x:0,y:0}),find:id=>objects.find(o=>o.id===id),selectionObjects:()=>ids.map(id=>objects.find(o=>o.id===id)),setSelection(next){ids=Array.from(next)},toggleSelection,render(){},selectOne(id){ids=[id]},editable:()=>false,clearSelection(){ids=[]}};
  vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function onDown('),source.indexOf('\nfunction onMove(')),context);
  const click=(id,shiftKey)=>context.onDown({button:0,shiftKey,target:{closest:selector=>selector==='[data-id]'&&id?{dataset:{id}}:null}});
  click('b',true);assert.deepEqual(ids,['a','b']);click('a',true);assert.deepEqual(ids,['b']);click('c',true);assert.deepEqual(ids,['b','c']);click(null,true);assert.deepEqual(ids,['b','c']);click('a',false);assert.deepEqual(ids,['a']);assert.equal(context.gesture,null);
});
test('Layers list Shift-click toggles membership across layers',()=>{
  const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8'),objects=[{id:'a',layer:'one'},{id:'b',layer:'two'}],listeners={};let ids=['a'];
  const context={$:()=>({addEventListener(name,fn){listeners[name]=fn}}),board:{layers:[{id:'one'},{id:'two'}]},finishText(){},selectionObjects:()=>ids.map(id=>objects.find(o=>o.id===id)),setSelection(next){ids=Array.from(next)},selectOne(id){ids=[id]},clearSelection(){ids=[]},toggleSelection,render(){}};
  vm.createContext(context);vm.runInContext(source.split('\n').find(line=>line.startsWith("$('layer-list').addEventListener('click',")),context);
  const click=(shiftKey)=>listeners.click({shiftKey,target:{closest(selector){return selector==='[data-layer]'?{dataset:{layer:'two'}}:selector==='[data-object]'?{dataset:{object:'b'}}:null}}});
  click(true);assert.deepEqual(ids,['a','b']);click(true);assert.deepEqual(ids,['a']);click(false);assert.deepEqual(ids,['b']);
});

const items=[
 {id:'inside',bounds:{x:20,y:20,w:20,h:20}},
 {id:'edge',bounds:{x:90,y:40,w:30,h:20}},
 {id:'outside',bounds:{x:140,y:140,w:20,h:20}}
];

test('selection boxes normalize drags in every direction',()=>{
 assert.deepEqual(normalizeSelectionBox({x:100,y:80},{x:20,y:10}),{x:20,y:10,w:80,h:70});
});

test('rectangle selection includes intersecting object bounds',()=>{
 assert.deepEqual(selectByRegion(items,'rectangle',{box:{x:0,y:0,w:100,h:100}}),['inside','edge']);
});

test('ellipse and freehand selection use their actual silhouettes',()=>{
 assert.equal(pointInEllipse({x:50,y:50},{x:0,y:0,w:100,h:100}),true);
 assert.equal(pointInEllipse({x:0,y:0},{x:0,y:0,w:100,h:100}),false);
 const polygon=[{x:0,y:0},{x:110,y:0},{x:55,y:110}];
 assert.equal(pointInPolygon({x:55,y:40},polygon),true);
 assert.deepEqual(selectByRegion(items,'freehand',{points:polygon}),['inside']);
});

test('magic selection matches type and visual style',()=>{
 const source={id:'a',type:'shape',shape:'rectangle',color:'#111111',fill:'#ffffff',fillOpacity:20};
 const objects=[source,{...source,id:'b'},{...source,id:'c',shape:'ellipse'},{id:'d',type:'text',color:'#111111',fontSize:28}];
 assert.deepEqual(magicSelect(objects,source),['a','b']);
});
