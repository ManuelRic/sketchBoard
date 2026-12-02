import {canvasSettings} from './canvas.js';
import {settings as drawingSettings} from './drawing.js';
import {shapeSettings} from './shapes.js';

const fail=()=>{throw new Error('This is not a valid SketchBoard file.');};
const number=(n,min=-1000000,max=1000000)=>{if(!Number.isFinite(n)||n<min||n>max)fail();return n;};
const id=value=>{if(typeof value!=='string'||!/^[-\w]{1,128}$/.test(value))fail();return value;};
const text=(value,max=100000)=>{if(typeof value!=='string'||value.length>max)fail();return value;};
const color=value=>/^#[\da-f]{6}$/i.test(value||'')?value:'#292536';
const route=value=>['straight','curve','elbow','smart','smartCurve'].includes(value)?value:'smart';
const image=value=>{if(typeof value!=='string'||!/^data:image\/(png|jpeg|webp|gif|avif|svg\+xml);base64,[A-Za-z0-9+/=\r\n]+$/.test(value))fail();return value;};
function point(p){if(!p||typeof p!=='object')fail();const result={x:number(p.x),y:number(p.y)};if(p.time!==undefined)result.time=number(p.time,0,1e15);if(p.pressure!==undefined)result.pressure=p.pressure===null?null:number(p.pressure,0,1);return result;}

export function parseBoardFile(source){
  let file;try{file=JSON.parse(source);}catch{fail();}
  if(file?.format!=='sketchboard'||file.version!==1)fail();
  const raw=file.board;if(!raw||!Array.isArray(raw.layers)||!raw.layers.length||raw.layers.length>100||!Array.isArray(raw.objects)||raw.objects.length>5000)fail();
  const layerIds=new Set(),objectIds=new Set();let pointCount=0;
  const layers=raw.layers.map(layer=>{const key=id(layer.id);if(layerIds.has(key))fail();layerIds.add(key);return {id:key,name:text(layer.name,100),visible:layer.visible!==false,locked:!!layer.locked};});
  const objects=raw.objects.map(o=>{
    if(!o||!['text','image','shape','pen','arrow'].includes(o.type)||!layerIds.has(o.layer))fail();
    const key=id(o.id);if(objectIds.has(key))fail();objectIds.add(key);
    const result={id:key,layer:o.layer,type:o.type,color:color(o.color)};
    if(o.type==='arrow'){
      const endpoint=p=>({...point(p),...(p.objectId?{objectId:id(p.objectId)}:{})});
      Object.assign(result,{start:endpoint(o.start),end:endpoint(o.end),stroke:number(o.stroke,1,30),route:route(o.route),heads:['none','end','both'].includes(o.heads)?o.heads:'end'});
      if(o.controlPoints!==undefined){if(!Array.isArray(o.controlPoints)||o.controlPoints.length>1000)fail();result.controlPoints=o.controlPoints.map(point);}
    }else{
      Object.assign(result,{x:number(o.x),y:number(o.y),w:number(o.w,.001),h:number(o.h,.001),flipX:!!o.flipX,flipY:!!o.flipY});
      if(o.type==='text')Object.assign(result,{text:text(o.text),fontSize:number(o.fontSize,12,160),bold:!!o.bold});
      if(o.type==='image')Object.assign(result,{src:image(o.src),name:text(o.name||'Image',1000)});
      if(o.type==='pen'||o.type==='shape'){
        Object.assign(result,o.type==='pen'?drawingSettings(o):shapeSettings(o));
        if(o.type==='pen'||result.shape==='custom'){
          if(!Array.isArray(o.points)||!o.points.length||(pointCount+=o.points.length)>200000)fail();
          Object.assign(result,{baseW:number(o.baseW,.001),baseH:number(o.baseH,.001),points:o.points.map(point)});
        }
        if(o.templateId)result.templateId=id(o.templateId);
      }
      if(o.label!==undefined)Object.assign(result,{label:text(o.label),labelFontSize:number(o.labelFontSize??28,12,160),labelBold:!!o.labelBold,labelColor:color(o.labelColor)});
    }
    return result;
  });
  const byId=new Map(objects.map(o=>[o.id,o]));
  for(const o of objects)if(o.type==='arrow')for(const p of [o.start,o.end])if(p.objectId&&(!byId.has(p.objectId)||byId.get(p.objectId).type==='arrow'))fail();
  const b=raw.bounds;if(!b)fail();
  const board={title:text(file.title||'Untitled board',100),bounds:{x:number(b.x),y:number(b.y),w:number(b.w,.001,4000000),h:number(b.h,.001,4000000)},canvas:canvasSettings(raw.canvas||{}),arrowRoute:route(raw.arrowRoute),layers,objects,activeLayer:layerIds.has(raw.activeLayer)?raw.activeLayer:layers[0].id};
  const view=file.view?{x:number(file.view.x),y:number(file.view.y),z:number(file.view.z,.08,4)}:null;
  return {board,view};
}

export async function serializeBoardFile(board,title,view,embedImage){
  const snapshot=JSON.parse(JSON.stringify(board));
  for(const object of snapshot.objects)if(object.type==='image'&&!object.src.startsWith('data:'))object.src=await embedImage(object.src);
  const payload={format:'sketchboard',version:1,title,board:snapshot,view};
  const source=JSON.stringify(payload);parseBoardFile(source);return source;
}
export function boardFilename(title){return (String(title).trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').replace(/[. ]+$/g,'').slice(0,100)||'Untitled board')+'.sketchboard';}
export function classifyFileDrop(files){
 const items=Array.from(files),boards=items.filter(file=>/\.(sketchboard|json)$/i.test(file.name||''));
 if(boards.length){if(items.length!==1)throw new Error('Drop one board file at a time.');return {kind:'board',file:boards[0]};}
 if(!items.length)return {kind:'none'};
 const images=items.filter(file=>file.type?.startsWith('image/'));
 if(images.length!==items.length)throw new Error('Drop a .sketchboard file or image files.');
 return {kind:'images',files:images};
}
