import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8');
function editing(object,field,value){
  const context={editor:{id:object.id,field,el:{value,style:{},scrollHeight:900,remove(){}}},find:()=>object,board:{},contain(){},removeObject(){context.removed=true},history:{record(){context.recorded=true}},render(){}};
  vm.createContext(context);
  for(const name of ['positionEditor','finishText'])vm.runInContext(source.split('\n').find(line=>line.startsWith(`function ${name}(`)),context);
  return context;
}
test('bounded text keeps the owner dimensions even when content overflows',()=>{
  const object={id:'shape',type:'shape',x:10,y:20,w:140,h:60,labelFontSize:24,labelColor:'#123456'};
  const context=editing(object,'label','Long label');context.positionEditor();
  assert.equal(context.editor.el.style.height,'60px');assert.equal(context.editor.el.style.width,'140px');assert.equal(context.editor.el.style.overflow,'auto');assert.equal(object.h,60);
});
test('clearing an object label preserves the object and records undo',()=>{
  const object={id:'image',type:'image',w:140,h:60,label:'Old'};
  const context=editing(object,'label','');context.finishText();
  assert.equal(object.label,'');assert.equal(context.removed,undefined);assert.equal(context.recorded,true);
});
test('independent text still grows to fit its contents and removes empty notes',()=>{
  const object={id:'text',type:'text',x:10,y:20,w:140,h:60,fontSize:24};
  const context=editing(object,'text','');context.positionEditor();assert.equal(object.h,900);context.finishText();assert.equal(context.removed,true);
});
test('a double click opens bounded editing without creating an overlay note',()=>{
  const object={id:'shape',type:'shape',layer:'layer'},listeners={},pending=new Map();let sequence=0;
  const context={tool:'text',pendingObjectText:null,viewport:{addEventListener(name,fn){listeners[name]=fn}},find:()=>object,editable:()=>true,board:{},point:()=>({x:20,y:30}),setTimeout(fn){pending.set(++sequence,fn);return sequence},clearTimeout(id){pending.delete(id)},newText(){context.created=true},editText(o){context.edited=o.id}};
  vm.createContext(context);
  for(const marker of ["viewport.addEventListener('click',e=>{if(tool", "viewport.addEventListener('dblclick',e=>{clearTimeout"]){vm.runInContext(source.split('\n').find(line=>line.startsWith(marker)),context);}
  const event={target:{closest(selector){return selector==='[data-id]'?{dataset:{id:object.id}}:null}},preventDefault(){}};
  listeners.click(event);listeners.click(event);listeners.dblclick(event);
  assert.equal(pending.size,0);assert.equal(context.created,undefined);assert.equal(context.edited,'shape');
  listeners.click(event);for(const fn of pending.values())fn();assert.equal(context.created,true);assert.equal(context.board.activeLayer,'layer');
});
