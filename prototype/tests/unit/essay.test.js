import test from 'node:test';
import assert from 'node:assert/strict';
import { start, act, who, plan, resolved, record } from '../../js/engine.js';
import { ESSAY, TRAIL } from '../../js/content.js';
const run = (s, ...as) => as.reduce((x, a) => act(x, a), s);
const block = (s, id) => s.evidence.find(b => b.id === id);
const claim = text => ({ do: 'claim', text });
const mine = 'Trade routes carried printers from town to town.';
const riding = () => run(start('essay', 'ride'), claim(mine));
const pushed = () => run(riding(), { do: 'next' });

test('ride: your claim is yellow, and the evidence arrives in blue', () => {
  const s = riding();
  assert.equal(who(s.claim), 'you'); assert.equal(s.step, 'check');
  assert.deepEqual(s.evidence.map(who), ['ai', 'ai', 'ai']);
  assert.deepEqual(s.evidence.map(b => b.sure), ['solid', 'dots', 'fog']);
});
test('an empty claim changes nothing', () => { const s = start('essay', 'ride'); assert.deepEqual(act(s, claim('   ')), s); });
test('the AI’s example, once you pick it, is from both of you', () => {
  const s = run(start('essay', 'ride'), { do: 'example' });
  assert.equal(who(s.claim), 'both'); assert.equal(s.claim.by, 'ai');
});
test('keeping a sourced line turns it green', () => assert.equal(who(block(run(riding(), { do: 'choose', id: 'venice', option: 'keep' }), 'venice')), 'both'));
test('keeping an estimate turns it green but leaves it dotted', () => {
  const b = block(run(riding(), { do: 'choose', id: 'books', option: 'keep' }), 'books');
  assert.equal(who(b), 'both'); assert.equal(b.sure, 'dots');
});
test('fog can never turn green as it stands', () => {
  const s = run(riding(), { do: 'choose', id: 'quote', option: 'keep' }, { do: 'yes', id: 'quote' });
  assert.equal(who(block(s, 'quote')), 'ai'); assert.equal(block(s, 'quote').sure, 'fog');
});
test('the AI’s honest rewording clears the fog and turns green', () => {
  const b = block(run(riding(), { do: 'choose', id: 'quote', option: 'fix' }), 'quote');
  assert.equal(who(b), 'both'); assert.equal(b.sure, 'solid'); assert.match(b.text, /Lamartine/);
});
test('your own rewording is yellow and marked not checked', () => {
  const b = block(run(riding(), { do: 'reword', id: 'quote', text: 'Gutenberg changed everything.' }), 'quote');
  assert.equal(who(b), 'you'); assert.equal(b.sure, 'own');
});
test('retyping the same words does not wash the fog off', () => {
  const s = riding(), q = block(s, 'quote').text;
  for (const t of [q, `  ${q.toUpperCase()} `, q.replace(/[“”’.]/g, '')]) assert.equal(block(act(s, { do: 'reword', id: 'quote', text: t }), 'quote').sure, 'fog');
});
test('a cut line can be put back exactly as it was', () => {
  const s = riding();
  assert.deepEqual(block(run(s, { do: 'choose', id: 'quote', option: 'cut' }, { do: 'restore', id: 'quote' }), 'quote'), block(s, 'quote'));
});
test('you may move on without checking anything, and nobody nags', () => { const s = pushed(); assert.equal(s.step, 'counter'); assert.ok(!s.say.join().match(/should|must|forgot/)); });
test('a claim about trade hears about the Church; one about the Church hears about merchants; anything else gets an honest reply', () => {
  assert.equal(pushed().counter.key, 'church');
  const k = t => run(start('essay', 'ride'), claim(t), { do: 'next' }).counter.key;
  assert.equal(k('The Church wanted Bibles.'), 'trade'); assert.equal(k('Paper got cheap.'), 'lasting'); assert.equal(k('Trade and the Church did it together.'), 'lasting');
});
test('adding the pushback to your claim turns it green and reads as a sentence', () => {
  const s = act(pushed(), { do: 'widen' });
  assert.equal(who(s.claim), 'both'); assert.equal(s.claim.text, `${mine} The Church helped too.`);
  assert.equal(run(start('essay', 'ride'), claim('trade helped it spread'), { do: 'next' }, { do: 'widen' }).claim.text, 'trade helped it spread. The Church helped too.');
});
test('adding it twice adds it once', () => assert.equal(run(pushed(), { do: 'widen' }, { do: 'widen' }).claim.text, `${mine} The Church helped too.`));
test('standing by your own claim keeps it yellow, because the AI did not agree', () => {
  const s = act(pushed(), { do: 'stand' });
  assert.equal(who(s.claim), 'you'); assert.ok(s.counter.done); assert.equal(s.say[0], ESSAY.counter.stood);
});
test('standing by the AI’s claim keeps it green', () => assert.equal(who(run(start('essay', 'ride'), { do: 'example' }, { do: 'next' }, { do: 'stand' }).claim), 'both'));
test('rewording the claim makes it yours alone', () => {
  const s = run(start('essay', 'ride'), { do: 'example' }, { do: 'next' }, { do: 'reclaim', text: 'My own view.' });
  assert.equal(who(s.claim), 'you'); assert.equal(s.claim.text, 'My own view.');
});
test('just tell me works at every step, in blue, and never comments on you', () => {
  let s = act(start('essay', 'ride'), { do: 'tell' });
  assert.equal(who(s.claim), 'ai');
  s = act(s, { do: 'tell' });
  assert.ok(s.evidence.every(b => who(b) === 'ai' && b.sure !== 'fog'));
  s = run(s, { do: 'next' }, { do: 'tell' });
  assert.equal(who(s.extra), 'ai'); assert.ok(s.counter.done);
  const c = act(start('essay', 'coach'), claim(mine)); assert.equal(c.step, 'judge');
  assert.equal(act(c, { do: 'tell' }).step, 'check');
});
test('just tell me never overwrites what you wrote', () => {
  const s = run(pushed(), { do: 'tell' }); assert.equal(s.claim.text, mine); assert.equal(who(s.claim), 'you');
  const r = run(riding(), { do: 'reword', id: 'quote', text: 'My line.' }, { do: 'choose', id: 'books', option: 'cut' }, { do: 'tell' });
  assert.equal(block(r, 'quote').text, 'My line.'); assert.ok(block(r, 'books').cut);
});
test('saying yes later to something the AI did turns it green', () => {
  const s = run(pushed(), { do: 'tell' }, { do: 'yes', id: 'extra' }); assert.equal(who(s.extra), 'both');
  assert.equal(who(run(start('essay', 'ride'), { do: 'tell' }, { do: 'yes', id: 'claim' }).claim), 'both');
});
test('carry me does the whole plan at once, all in blue, fog included', () => {
  const s = start('essay', 'carry');
  assert.equal(who(s.claim), 'ai'); assert.equal(s.evidence.length, 3); assert.ok(s.counter.done);
  assert.equal(act(s, { do: 'finish' }).step, 'done');
  assert.equal(act(s, { do: 'next' }).step, 'done');
});
test('coach me hides the marks until you have judged', () => {
  let s = run(start('essay', 'coach'), claim(mine));
  assert.equal(s.step, 'judge'); assert.equal(s.hidden, true);
  s = run(s, { do: 'judge', id: 'quote', value: 'doubt' }, { do: 'judge', id: 'venice', value: 'trust' }, { do: 'marks' });
  assert.equal(s.hidden, false); assert.equal(s.step, 'check');
  assert.match(block(s, 'quote').remark, /So do I/); assert.equal(block(s, 'books').remark, undefined);
});
test('coach me asks for your own objection before showing one', () => {
  let s = run(start('essay', 'coach'), claim(mine), { do: 'marks' }, { do: 'next' });
  assert.equal(s.counter.shown, false);
  const own = act(s, { do: 'object', text: 'War mattered more.' });
  assert.equal(own.counter.shown, true); assert.equal(who(own.objection), 'you'); assert.equal(own.objection.sure, 'own');
  assert.equal(own.say[0], ESSAY.counter.mineAfter);
  assert.equal(act(s, { do: 'object', text: '' }).say[0], ESSAY.counter.mine, 'nothing written, so nothing praised');
});
test('changing gear never changes your words', () => {
  const s = run(riding(), { do: 'reword', id: 'books', text: 'Lots of books.' }, { do: 'gear', gear: 'carry' });
  assert.equal(s.claim.text, mine); assert.equal(block(s, 'books').text, 'Lots of books.'); assert.equal(who(s.extra), 'ai'); assert.ok(s.counter.done);
});
test('carry me from the very first step fills in the claim', () => { const s = act(start('essay', 'ride'), { do: 'gear', gear: 'carry' }); assert.equal(who(s.claim), 'ai'); assert.equal(s.evidence.length, 3); });
test('leaving coach me shows the marks', () => assert.equal(run(start('essay', 'coach'), claim(mine), { do: 'gear', gear: 'ride' }).hidden, false));
test('any gear can be reached from any other at every step', () => {
  const steps = [[], [claim(mine)], [claim(mine), { do: 'marks' }, { do: 'next' }]];
  for (const a of ['carry', 'ride', 'coach']) for (const b of ['carry', 'ride', 'coach']) for (const st of steps) {
    const s = act(run(start('essay', a), ...st), { do: 'gear', gear: b });
    assert.equal(s.gear, b); assert.ok(['claim', 'judge', 'check', 'counter', 'done'].includes(s.step)); assert.ok(s.say.every(Boolean));
  }
});
test('the road records who did each stretch', () => {
  const s = run(riding(), { do: 'choose', id: 'venice', option: 'keep' }, { do: 'choose', id: 'quote', option: 'cut' });
  assert.deepEqual(s.road.map(r => r.who), ['you', 'ai', 'both', 'you']);
});
test('the closing record tells accepted lines from changed ones', () => {
  const s = run(riding(), { do: 'choose', id: 'venice', option: 'keep' }, { do: 'choose', id: 'books', option: 'fix' }, { do: 'choose', id: 'quote', option: 'cut' }, { do: 'next' }, { do: 'widen' });
  assert.deepEqual(record(s).map(r => r.how), [TRAIL.how.joined, TRAIL.how.kept, TRAIL.how.changed, TRAIL.how.cut]);
});
test('the copied plan leaves out what you cut and warns about what is not confirmed', () => {
  assert.doesNotMatch(plan(run(riding(), { do: 'choose', id: 'quote', option: 'cut' })), /inexhaustible/);
  assert.match(plan(start('essay', 'carry')), /inexhaustible streams.*\n.*Don’t rely on this line/);
  assert.match(plan(act(riding(), { do: 'reword', id: 'quote', text: 'My line.' })), /My line\..*\n.*Not checked/);
});
test('resolved means you said yes, reworded it or cut it', () => { const s = run(riding(), { do: 'choose', id: 'quote', option: 'cut' }); assert.equal(resolved(block(s, 'quote')), true); assert.equal(resolved(block(s, 'venice')), false); });
test('you can go back from the end and carry on', () => assert.equal(run(pushed(), { do: 'stand' }, { do: 'finish' }, { do: 'back' }).step, 'counter'));
test('acting never changes the state it was given', () => { const s = Object.freeze(riding()), before = JSON.stringify(s); act(s, { do: 'choose', id: 'venice', option: 'keep' }); assert.equal(JSON.stringify(s), before); });
test('unknown actions are ignored', () => { const s = riding(); assert.deepEqual(act(s, { do: 'nonsense' }), s); assert.deepEqual(act(s, { do: 'choose', id: 'zzz', option: 'keep' }), s); });
test('the AI has not said yes to fog, even in the record', () => assert.deepEqual(block(riding(), 'quote').yes, { you: false, ai: false }));
test('retyping a line you already kept leaves it green', () => {
  const s = run(riding(), { do: 'choose', id: 'venice', option: 'keep' });
  assert.equal(who(block(act(s, { do: 'reword', id: 'venice', text: block(s, 'venice').text }), 'venice')), 'both');
});
