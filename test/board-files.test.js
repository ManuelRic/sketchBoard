import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoard,addObject,connect,History,clone} from '../dist/model.js';
import {drawingObject} from '../dist/drawing.js';
import {shapeObject} from '../dist/shapes.js';
import {parseBoardFile,serializeBoardFile,boardFilename} from '../dist/board-files.js';

const view={x:200,y:100,z:.8},image='data:image/png;base64,aGVsbG8=';
async function fixture(){
 const board=createBoard();board.title='My board';board.canvas.guide='grid';
 const shape=addObject(board,shapeObject({x:10,y:20},{x:200,y:120},{fill:'#ff0000'}));shape.label='Inside';shape.labelFontSize=24;shape.labelColor='#123456';
 const note=addObject(board,{type:'text',x:-100,y:80,w:240,h:46,text:'Hello\nworld',fontSize:28,bold:true,color:'#123456'});connect(board,shape.id,note.id,{route:'smartCurve',controlPoints:[{x:60,y:-80}]});
 addObject(board,drawingObject([{x:0,y:0,time:0,pressure:.2},{x:50,y:30,time:12,pressure:.8}],{brush:'brush'}));
 addObject(board,{type:'image',x:80,y:50,w:20,h:30,src:'blob:temporary',name:'Picture'});
 board.layers.push({id:'hidden',name:'Hidden work',visible:false,locked:true});
 return {board,source:await serializeBoardFile(board,board.title,view,async src=>{assert.equal(src,'blob:temporary');return image;})};
}
test('board files round-trip labels, layers, settings, drawings, connectors, view and embedded images',async()=>{
 const {board,source}=await fixture(),loaded=parseBoardFile(source);
 assert.equal(loaded.board.title,'My board');assert.deepEqual(loaded.view,view);assert.deepEqual(loaded.board.layers,board.layers);assert.deepEqual(loaded.board.canvas,board.canvas);assert.equal(loaded.board.objects.length,board.objects.length);
 assert.equal(loaded.board.objects[0].label,'Inside');assert.equal(loaded.board.objects[0].labelColor,'#123456');assert.equal(loaded.board.objects[1].text,'Hello\nworld');assert.deepEqual(loaded.board.objects[2].controlPoints,[{x:60,y:-80}]);assert.deepEqual(loaded.board.objects[3].points,board.objects[3].points);assert.equal(loaded.board.objects[4].src,image);assert.equal(board.objects[4].src,'blob:temporary');
 const savedAgain=await serializeBoardFile(loaded.board,loaded.board.title,loaded.view,()=>{throw Error('Image should already be embedded')});assert.deepEqual(parseBoardFile(savedAgain),loaded);
});
test('opening a board can be undone without losing current work',async()=>{
 const before=createBoard(),loaded=parseBoardFile((await fixture()).source).board,history=new History();history.record(before,loaded);assert.deepEqual(history.undo(loaded),before);assert.deepEqual(history.redo(before),loaded);
});
test('invalid board files and unsafe geometry are rejected before replacing the board',async()=>{
 const {source}=await fixture();for(const change of [f=>f.version=2,f=>f.board.objects[0].id='bad"id',f=>f.board.objects[0].x='0; color:red',f=>f.board.objects[0].w=-1,f=>f.board.objects[1].layer='missing',f=>f.board.objects[2].end.objectId='missing',f=>f.board.objects[4].src='https://example.com/image.png',f=>f.board.objects.push(clone(f.board.objects[0])),f=>f.board.layers=[]]){const data=JSON.parse(source);change(data);assert.throws(()=>parseBoardFile(JSON.stringify(data)));}
 for(const source of ['not json','null','{}','{"format":"sketchboard","version":1}'])assert.throws(()=>parseBoardFile(source));
});
test('save failures do not modify board images and filenames are safe',async()=>{
 const board=createBoard();addObject(board,{type:'image',x:0,y:0,w:20,h:20,src:'blob:missing'});const before=clone(board);await assert.rejects(serializeBoardFile(board,'Board',view,async()=>{throw Error('Missing image')}));assert.deepEqual(board,before);
 assert.equal(boardFilename('  My / board  '),'My - board.sketchboard');assert.equal(boardFilename(''),'Untitled board.sketchboard');
});
