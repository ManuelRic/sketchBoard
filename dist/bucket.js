import {editable} from './model.js';

export function fillShape(board,id,color,opacity=100){
 const object=board.objects.find(item=>item.id===id);
 if(!object||object.type!=='shape'||!editable(board,object)||!/^#[\da-f]{6}$/i.test(color)||!Number.isFinite(opacity))return false;
 const fillOpacity=Math.max(0,Math.min(100,opacity));
 if(object.fill===color&&object.fillOpacity===fillOpacity)return false;
 object.fill=color;object.fillOpacity=fillOpacity;return true;
}
