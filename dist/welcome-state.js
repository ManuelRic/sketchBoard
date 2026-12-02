const key='sketchboard-started-creating-v1';

// Onboarding belongs to the user session, never to undoable board history.
export function createWelcomeState(storage){
 let dismissed=false;
 try{storage??=globalThis.localStorage;dismissed=storage?.getItem(key)==='true';}catch{}
 const dismiss=()=>{if(dismissed)return;dismissed=true;try{storage?.setItem(key,'true');}catch{}};
 return {dismiss,shouldShow(objectCount,tool='select',editing=false){if(objectCount>0)dismiss();return !dismissed&&tool==='select'&&!editing;}};
}
