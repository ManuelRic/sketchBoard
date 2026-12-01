import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultPanelStates,dismissPanelState,normalizePanelState,panelCanAutoReveal,revealPanelState,toolHasProperties} from '../dist/panels.js';
import {initPanelWorkspace} from '../dist/panels.js';

test('Close Properties hides the complete panel instead of docking it and releases dock space',()=>{
 const original=new Map(['localStorage','document','window'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const memory=new Map(),storage={getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)};
 const node=()=>({dataset:{},hidden:false,style:{setProperty(key,value){this[key]=value}},classList:{add(){},remove(){},toggle(){}},listeners:{},addEventListener(name,fn){this.listeners[name]=fn},querySelector:()=>null,setAttribute(){},getBoundingClientRect:()=>({width:1200,height:800,left:0,top:0,right:1200,bottom:800})});
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});Object.defineProperty(globalThis,'document',{configurable:true,value:{addEventListener(){}}});Object.defineProperty(globalThis,'window',{configurable:true,value:{addEventListener(){}}});
  const workspace=node(),panel=node(),handle=node(),toggle=node(),manager=initPanelWorkspace({workspace,panels:[{id:'properties',element:panel,handle,toggle}]});
  manager.reveal('properties');manager.setDock('properties','right');assert.equal(panel.hidden,false);assert.equal(workspace.style['--dock-right'],'310px');
  const closeTarget={closest(selector){if(selector==='[data-panel-dock]')return {dataset:panel.dataset};return selector==='[data-panel-close]'?{}:null;}};
  panel.listeners.click({target:closeTarget});assert.equal(panel.hidden,true);assert.equal(workspace.style['--dock-right'],'0px');assert.equal(manager.state('properties').dismissed,true);
  manager.autoReveal('properties');assert.equal(panel.hidden,true);manager.reveal('properties');assert.equal(panel.hidden,false);assert.equal(manager.state('properties').collapsed,false);
  panel.listeners.click({target:{closest:selector=>selector==='button[data-panel-dock]'?{dataset:{panelDock:'left'}}:null}});assert.equal(manager.state('properties').dock,'left');
 }finally{for(const [key,descriptor] of original){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});

test('workspace starts as a quiet canvas with optional independent panels',()=>{const states=defaultPanelStates(1400,900);assert.equal(states.layers.mode,'dock');assert.equal(states.layers.dock,'right');assert.equal(states.properties.mode,'float');assert.equal(states.layers.visible,false);assert.equal(states.properties.visible,false);assert.notEqual(states.layers,states.properties);});

test('compact workspaces keep optional panels sized without covering the whole canvas',()=>{const states=defaultPanelStates(600,700);assert.equal(states.layers.visible,false);assert.equal(states.properties.visible,false);assert.ok(states.layers.width<=600*.86);});

test('saved panel layouts are sanitized and clamped on restore',()=>{const fallback=defaultPanelStates(1000,700).properties,state=normalizePanelState({mode:'invalid',dock:'corner',width:9000,height:-5,x:9000,y:-20,visible:false,collapsed:1},fallback,{width:1000,height:700});assert.equal(state.mode,'dock');assert.equal(state.dock,'right');assert.equal(state.width,720);assert.equal(state.height,180);assert.equal(state.x,272);assert.equal(state.y,8);assert.equal(state.visible,false);assert.equal(state.collapsed,true);});

test('revealing properties expands the panel without losing its custom layout',()=>{const state={mode:'float',dock:'left',width:420,height:510,x:84,y:96,visible:false,collapsed:true,dismissed:true},revealed=revealPanelState(state);assert.deepEqual(revealed,{...state,visible:true,collapsed:false,dismissed:false});assert.equal(state.visible,false);});

test('a deliberate close prevents automatic reopening until the user reveals properties',()=>{const dismissed=dismissPanelState({visible:true,collapsed:false,dismissed:false,width:360});assert.equal(dismissed.visible,false);assert.equal(panelCanAutoReveal(dismissed),false);const revealed=revealPanelState(dismissed);assert.equal(panelCanAutoReveal(revealed),true);assert.equal(revealed.width,360);});

test('every toolbar tool can open its own properties',()=>{for(const tool of ['select','hand','text','image','arrow','pen','shape','bucket'])assert.equal(toolHasProperties(tool),true);assert.equal(toolHasProperties('unknown'),false);const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),launchers=[...html.matchAll(/data-open-tool-properties="([^"]+)"/g)].map(match=>match[1]).sort();assert.deepEqual(launchers,['arrow','bucket','hand','image','pen','select','shape','text']);assert.match(html,/data-panel-width/);});

test('object drag cursor only appears while Select is active',()=>{const css=readFileSync(new URL('../dist/styles.css',import.meta.url),'utf8');assert.match(css,/\.board-object,\.vector-object \.vector-hit\{cursor:inherit\}/);assert.match(css,/#viewport\[data-tool=select\] \.board-object:not\(\.locked\)[^{]*\{cursor:move\}/);});
