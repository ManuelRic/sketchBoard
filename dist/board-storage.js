// IndexedDB keeps boards (including embedded images) without localStorage's small quota.
export function openBoardStorage(factory=globalThis.indexedDB){
 return new Promise((resolve,reject)=>{
  if(!factory){reject(new Error('Browser storage is unavailable.'));return;}
  const request=factory.open('sketchboard-boards',1);
  request.onupgradeneeded=()=>{request.result.createObjectStore('boards',{keyPath:'id'});request.result.createObjectStore('settings');};
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('Close other SketchBoard tabs to enable saving.'));
  request.onsuccess=()=>{
   const db=request.result;
   const transaction=(stores,mode,run)=>new Promise((done,fail)=>{
    const tx=db.transaction(stores,mode);let value;
    try{run(tx,result=>{value=result;});}catch(error){tx.abort();fail(error);return;}
    tx.oncomplete=()=>done(value);tx.onerror=tx.onabort=()=>fail(tx.error||new Error('The board could not be saved.'));
   });
   resolve({
    save:record=>transaction(['boards','settings'],'readwrite',tx=>{tx.objectStore('boards').put(record);tx.objectStore('settings').put(record.id,'current');}),
    current:()=>transaction(['boards','settings'],'readonly',(tx,set)=>{const current=tx.objectStore('settings').get('current');current.onsuccess=()=>{if(!current.result)return;const board=tx.objectStore('boards').get(current.result);board.onsuccess=()=>set(board.result);};}),
    get:id=>transaction(['boards'],'readonly',(tx,set)=>{const r=tx.objectStore('boards').get(id);r.onsuccess=()=>set(r.result);}),
    list:()=>transaction(['boards'],'readonly',(tx,set)=>{const r=tx.objectStore('boards').getAll();r.onsuccess=()=>set(r.result.map(({id,title,updatedAt})=>({id,title,updatedAt})).sort((a,b)=>b.updatedAt-a.updatedAt));})
   });
  };
 });
}

// Serialize writes so an older asynchronous image conversion can never win a race.
export function createAutosaver({snapshot,write,onState=()=>{},delay=350}){
 let saved=null,timer=null,running=null;
 const fingerprint=value=>JSON.stringify(value);
 const dirty=()=>fingerprint(snapshot())!==saved;
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>{timer=null;flush().catch(()=>{});},delay);}
 function flush(){
  clearTimeout(timer);timer=null;
  if(running)return running;
  running=(async()=>{
   try{while(true){const value=snapshot(),key=fingerprint(value);if(key===saved)break;onState('saving');await write(value);saved=key;}onState('saved');}
   catch(error){onState('error',error);throw error;}
  })().finally(()=>{running=null;});
  return running;
 }
 return {schedule,flush,dirty,baseline(value){saved=fingerprint(value);}};
}

