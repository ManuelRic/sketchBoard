// Only the presentation is grouped; individual strokes retain their order and editability.
export function layerEntries(objects,layerId){
 const ordered=objects.filter(object=>object.layer===layerId).slice().reverse(),entries=[];
 for(const object of ordered){
  if(object.type==='pen'){
   let group=entries.at(-1);
   if(group?.kind!=='drawings'){group={kind:'drawings',id:object.id,objects:[]};entries.push(group);}
   group.objects.push(object);
   group.id=object.id;
  }else entries.push({kind:'object',object});
 }
 return entries;
}

