import test from 'node:test';
import assert from 'node:assert/strict';
import {layerEntries} from '../dist/layer-tree.js';
test('consecutive strokes collapse into drawing groups without changing stacking order',()=>{
 const objects=[{id:'a',layer:'one',type:'pen'},{id:'b',layer:'one',type:'pen'},{id:'text',layer:'one',type:'text'},{id:'c',layer:'one',type:'pen'},{id:'other',layer:'two',type:'pen'}];
 const entries=layerEntries(objects,'one');assert.deepEqual(entries.map(entry=>entry.kind),['drawings','object','drawings']);assert.deepEqual(entries.flatMap(entry=>entry.objects||[entry.object]).map(o=>o.id),['c','text','b','a']);assert.equal(objects[0].id,'a');
 objects.push({id:'new',layer:'one',type:'pen'});assert.equal(layerEntries(objects,'one')[0].id,entries[0].id);
});

