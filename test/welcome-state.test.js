import test from 'node:test';
import assert from 'node:assert/strict';
import {createWelcomeState} from '../dist/welcome-state.js';

const memoryStorage=()=>{const values=new Map();return {getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};};
test('welcome appears initially but never returns after creating and undoing or deleting all objects',()=>{
 const storage=memoryStorage(),welcome=createWelcomeState(storage);assert.equal(welcome.shouldShow(0),true);assert.equal(welcome.shouldShow(1),false);assert.equal(welcome.shouldShow(0),false);assert.equal(welcome.shouldShow(0,'select',false),false);assert.equal(createWelcomeState(storage).shouldShow(0),false);
});
test('choosing a welcome action dismisses onboarding permanently',()=>{
 const storage=memoryStorage(),welcome=createWelcomeState(storage);welcome.dismiss();assert.equal(welcome.shouldShow(0),false);assert.equal(createWelcomeState(storage).shouldShow(0),false);
});
test('changing tools alone does not count as creating, and unavailable storage cannot break the app',()=>{
 const welcome=createWelcomeState({getItem(){throw Error('Storage disabled')},setItem(){throw Error('Storage disabled')}});assert.equal(welcome.shouldShow(0,'pen'),false);assert.equal(welcome.shouldShow(0,'select',true),false);assert.equal(welcome.shouldShow(0),true);assert.equal(welcome.shouldShow(1),false);assert.equal(welcome.shouldShow(0),false);
});
