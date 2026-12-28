import test from 'node:test';
import assert from 'node:assert/strict';
import { screen } from '../../js/view.js';
import { start, act, fixable } from '../../js/engine.js';
import { filmHtml } from '../../js/film.js';
import { WHO, SURE, TELL, START, FILM, ESSAY } from '../../js/content.js';
const run = (s, ...as) => as.reduce((x, a) => act(x, a), s);
const ui = o => ({ page: 'ride', gear: 'ride', open: null, editing: null, remembered: null, ...o });
const html = (s, o) => screen(s, ui(o));
const blocks = h => [...h.matchAll(/<article class="block[\s\S]*?<\/article>/g)].map(m => m[0]);
const every = [];
for (const g of ['carry', 'ride', 'coach']) {
  let s = start('essay', g); every.push(s);
  if (s.step === 'claim') every.push(s = act(s, { do: 'claim', text: 'Trade did it.' }));
  if (s.step === 'judge') every.push(s = act(s, { do: 'marks' }));
  every.push(act(s, { do: 'tell' }), s = act(s, { do: 'next' }), act(s, { do: 'object', text: 'No.' }), act(s, { do: 'finish' }));
  let c = start('chair', g); every.push(c);
  while (c.step !== 'write') every.push(c = act(c, { do: 'next' }));
  every.push(c = act(c, { do: 'type', text: 'Are you okay?' }), act(c, { do: 'next' }), act(c, { do: 'wait' }));
}
test('text you type is shown, never run', () => {
  const bad = '<img src=x onerror=alert(1)>"\'&';
  const s = run(start('essay', 'ride'), { do: 'claim', text: bad }, { do: 'reword', id: 'quote', text: bad }, { do: 'next' });
  const c = run(start('chair', 'ride'), { do: 'next' }, { do: 'ask', text: bad }, { do: 'next' }, { do: 'type', text: bad });
  for (const st of [s, act(s, { do: 'finish' }), c, act(c, { do: 'next' })]) for (const o of [{}, { editing: 'claim' }, { open: 'quote', editing: 'quote' }]) assert.doesNotMatch(html(st, o), /<img/);
});
test('every block says whose it is in words', () => { for (const s of every) for (const b of blocks(html(s))) assert.ok(Object.values(WHO).some(w => b.includes(`<b class="who">${w}</b>`)), b); });
test('every marked block says how sure in words', () => { for (const s of every) for (const b of blocks(html(s))) { const m = b.match(/data-sure="(\w+)"/); if (m && !/data-cut/.test(b)) assert.ok(b.includes(SURE[m[1]]) || s.ride === 'chair', b); } });
test('just tell me is on screen at every step of both rides, while there is anything left to do', () => { for (const s of every) if (!['done', 'leave'].includes(s.step) && !(s.counter?.done && (s.step === 'counter' || !fixable(s).length))) assert.ok(html(s).includes(TELL), `${s.ride} ${s.gear} ${s.step}`); });
test('no template leaves a hole', () => { for (const s of every) for (const o of [{}, { open: 'quote' }, { open: 'books', editing: 'books' }, { editing: 'claim' }]) assert.doesNotMatch(html(s, o), /undefined|\[object|NaN|null</); });
test('coach me does not leak the marks before you judge', () => { const h = html(run(start('essay', 'coach'), { do: 'claim', text: 'x' })); for (const w of [SURE.solid, SURE.dots, SURE.fog]) assert.ok(!h.includes(w)); assert.doesNotMatch(h, /data-sure/); });
test('the scroll journey explains the inks, the rule and that replies are prepared', () => { const h = filmHtml(); for (const t of [FILM.pour, START.rule, START.honest, ...ESSAY.evidence.map(e => e.text)]) assert.ok(h.includes(t), t); assert.equal((h.match(/<h1/g) || []).length, 1); assert.doesNotMatch(h, /undefined|NaN/); });
test('no em dashes on screen', () => { for (const h of [filmHtml(), ...every.map(s => html(s))]) assert.doesNotMatch(h, /\u2014/); });
test('the friend ride opens with kindness, not the deal', () => { const h = screen(null, ui({ page: 'gears', ride: 'chair' })); assert.match(h, /A week of silence hurts/); assert.doesNotMatch(h, /I will/); assert.match(screen(null, ui({ page: 'gears', ride: 'essay' })), /I will/); });
test('every control has a unique key, so keyboard focus can be kept', () => { for (const s of every) { const k = [...html(s, { open: 'quote' }).matchAll(/data-key="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(k).size, k.length, k.join()); } });
test('headings are visible, not only for screen readers', () => { for (const s of every) assert.doesNotMatch(html(s), /<h1 class="sr"/); });
test('every screen has exactly one main heading', () => { for (const s of every) assert.equal((html(s).match(/<h1/g) || []).length, 1, s.step); for (const p of ['gears']) assert.equal((screen(null, ui({ page: p, ride: 'essay' })).match(/<h1/g) || []).length, 1); });
