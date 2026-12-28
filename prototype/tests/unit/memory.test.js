import test from 'node:test';
import assert from 'node:assert/strict';
import { memory } from '../../js/memory.js';
const box = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), size: () => m.size }; };
test('nothing is stored until you say yes', () => { const b = box(), m = memory(b); assert.equal(m.gear(), null); assert.equal(b.size(), 0); });
test('it keeps, changes and forgets one thing', () => { const b = box(), m = memory(b); m.remember('coach'); assert.equal(memory(b).gear(), 'coach'); m.remember('ride'); assert.equal(m.gear(), 'ride'); m.forget(); assert.equal(m.gear(), null); assert.equal(b.size(), 0); });
test('damaged or unknown values are treated as nothing', () => { const b = box(); b.setItem('tandem.gear', 'rocket'); assert.equal(memory(b).gear(), null); });
test('a browser that blocks storage does not break the app', () => { const bad = { getItem() { throw Error('no'); }, setItem() { throw Error('no'); }, removeItem() { throw Error('no'); } }; const m = memory(bad); assert.equal(m.gear(), null); assert.equal(m.remember('ride'), false); assert.doesNotThrow(() => m.forget()); assert.doesNotThrow(() => memory(undefined).gear()); });
