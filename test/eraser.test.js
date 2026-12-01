import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createBoard,addObject,editable,removeObject,clone,History} from '../dist/model.js';

const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8');
function eraser(){
  const board=createBoard(),a=addObject(board,{type:'shape',x:0,y:0,w:30,h:30}),b=addObject(board,{type:'text',x:40,y:0,w:30,h:30,text:'B'}),history=new History();
  const context={board,history,tool:'eraser',space:false,gesture:null,clone,editable,removeObject,finishText(){},clearSelection(){},render(){},renderScene(){},onDown(){context.panned=true},onMove(){},onUp(){},viewport:{contains:()=>true,setPointerCapture(){},hasPointerCapture:()=>true,releasePointerCapture(){}}};
  context.find=id=>context.board.objects.find(o=>o.id===id);
  context.document={elementFromPoint(x){const id=x<40?a.id:b.id;return {closest(selector){return selector==='[data-id]'?{dataset:{id}}:null}}}};
  vm.createContext(context);
  for(const marker of ['function eraseAtScreen(', 'const pointerDownBeforeEraser=', 'onDown=function(e){if(tool', 'onMove=function(e){if(gesture', 'onUp=function(e,cancel=false){if(gesture'])vm.runInContext(source.split('\n').find(line=>line.startsWith(marker)),context);
  const event=x=>({button:0,pointerId:1,clientX:x,clientY:10,target:{closest:()=>null},preventDefault(){}});
  return {context,a,b,event};
}
test('one eraser sweep removes hit objects and can be undone and redone as one action',()=>{
  const {context:c,event}=eraser(),before=clone(c.board);c.onDown(event(10));c.onMove(event(60));c.onUp(event(60));
  assert.equal(c.board.objects.length,0);assert.equal(c.history.past.length,1);
  const restored=c.history.undo(c.board);assert.deepEqual(restored,before);assert.equal(c.history.redo(restored).objects.length,0);
});
test('eraser respects locked objects and cancels without recording history',()=>{
  const {context:c,event}=eraser();c.board.layers[0].locked=true;c.onDown(event(10));c.onUp(event(10));assert.equal(c.board.objects.length,2);assert.equal(c.history.past.length,0);
  c.board.layers[0].locked=false;const before=clone(c.board);c.onDown(event(10));assert.equal(c.board.objects.length,1);c.onUp(event(10),true);assert.deepEqual(c.board,before);assert.equal(c.history.past.length,0);
});
test('Space retains panning while the eraser is selected',()=>{
  const {context:c,event}=eraser();c.space=true;c.onDown(event(10));assert.equal(c.panned,true);assert.equal(c.board.objects.length,2);
});
