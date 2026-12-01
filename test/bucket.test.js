import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoard,addObject,clone,History} from '../dist/model.js';
import {shapeObject} from '../dist/shapes.js';
import {fillShape} from '../dist/bucket.js';
import {serializeBoardFile,parseBoardFile} from '../dist/board-files.js';

test('bucket fills preset and custom shapes without changing outlines or labels',()=>{
 for(const shape of ['rectangle','ellipse','triangle','diamond','star','custom']){
  const board=createBoard(),object=addObject(board,shapeObject({x:0,y:0},{x:120,y:80},{shape,color:'#123456',stroke:4,points:[{x:0,y:0},{x:1,y:0},{x:1,y:1}]}));object.label='Keep this label';const before=clone(object);
  assert.equal(fillShape(board,object.id,'#ff0000',65),true);assert.deepEqual(object,{...before,fill:'#ff0000',fillOpacity:65});assert.equal(fillShape(board,object.id,'#ff0000',65),false);
 }
});
test('bucket ignores hidden, locked and non-shape objects and invalid colors',()=>{
 const board=createBoard(),shape=addObject(board,shapeObject({x:0,y:0},{x:100,y:100})),text=addObject(board,{type:'text',x:0,y:0,w:40,h:30,text:'Hello',fontSize:24});
 for(const unavailable of ['locked','visible']){const layer=board.layers[0];layer[unavailable]=unavailable==='locked';const before=clone(board);assert.equal(fillShape(board,shape.id,'#ff0000'),false);assert.deepEqual(board,before);layer[unavailable]=unavailable!=='locked';}
 const before=clone(board);assert.equal(fillShape(board,text.id,'#ff0000'),false);assert.equal(fillShape(board,'missing','#ff0000'),false);assert.equal(fillShape(board,shape.id,'red;bad'),false);assert.equal(fillShape(board,shape.id,'#ff0000',NaN),false);assert.deepEqual(board,before);
});
test('bucket fill is undoable, redoable and preserved in saved boards',async()=>{
 const board=createBoard(),shape=addObject(board,shapeObject({x:0,y:0},{x:100,y:100})),before=clone(board),history=new History();fillShape(board,shape.id,'#3278e4',80);history.record(before,board);
 assert.deepEqual(history.undo(board),before);assert.deepEqual(history.redo(before),board);
 const saved=await serializeBoardFile(board,'Filled board',{x:0,y:0,z:1});const loaded=parseBoardFile(saved).board.objects[0];assert.equal(loaded.fill,'#3278e4');assert.equal(loaded.fillOpacity,80);
});
