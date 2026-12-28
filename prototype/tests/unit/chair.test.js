import test from 'node:test';
import assert from 'node:assert/strict';
import { start, act, messageWho } from '../../js/engine.js';
import { notes } from '../../js/language.js';
import { CHAIR } from '../../js/content.js';
const run = (s, ...as) => as.reduce((x, a) => act(x, a), s);
const type = text => ({ do: 'type', text });
const piece = (s, id) => s.pieces.find(p => p.id === id);
const writing = (g = 'ride') => run(start('chair', g), { do: 'sort', id: 'silence', value: 'saw' }, { do: 'sort', id: 'ignoring', value: 'guessed' }, { do: 'next' }, { do: 'ask', text: 'Are you okay?' }, { do: 'next' });
const N = CHAIR.write.notes;

test('what you both agree you saw turns green; a guess stays yellow fog', () => {
  const s = run(start('chair', 'ride'), { do: 'sort', id: 'silence', value: 'saw' }, { do: 'sort', id: 'ignoring', value: 'guessed' });
  assert.equal(piece(s, 'silence').who, 'both'); assert.equal(piece(s, 'ignoring').who, 'you'); assert.equal(piece(s, 'ignoring').sure, 'fog');
});
test('if you and the AI disagree, your line stays yellow and the AI says so', () => {
  const s = run(start('chair', 'ride'), { do: 'sort', id: 'ignoring', value: 'saw' });
  assert.equal(piece(s, 'ignoring').who, 'you'); assert.match(piece(s, 'ignoring').remark, /I’d call that a guess/);
});
test('the AI never says who is right', () => assert.match(start('chair', 'ride').say[0], /only heard one side/));
test('sorting can be changed or skipped', () => {
  const s = run(start('chair', 'ride'), { do: 'sort', id: 'silence', value: 'guessed' }, { do: 'sort', id: 'silence', value: 'saw' });
  assert.equal(piece(s, 'silence').who, 'both'); assert.equal(act(start('chair', 'ride'), { do: 'next' }).step, 'swap');
});
test('nobody can clear a guess about Riya', () => {
  const s = run(start('chair', 'ride'), { do: 'next' }), t = run(s, { do: 'poke', i: 0 }, { do: 'poke', i: 1 }, { do: 'poke', i: 1 }, { do: 'tell' });
  assert.equal(act(s, { do: 'poke', i: 0 }).say[0], CHAIR.swap.locked); assert.equal(act(s, { do: 'poke', i: 0 }).step, 'swap'); assert.ok(!('cleared' in t));
});
test('writing in your own words is yellow', () => assert.equal(messageWho(act(writing(), type('Are you okay?')).message), 'you'));
test('carry me goes straight to a blue draft, and changing it makes it both', () => {
  const s = start('chair', 'carry'); assert.equal(s.step, 'write'); assert.equal(messageWho(s.message), 'ai'); assert.match(s.message.text, /Are you okay\?$/);
  const t = act(s, type(s.message.text + ' Miss you.')); assert.equal(messageWho(t.message), 'both');
  assert.equal(messageWho(act(t, type(s.message.text)).message), 'ai', 'undoing your change makes it the AI’s again');
  assert.equal(messageWho(run(t, type(''), type('Hi.')).message), 'you', 'starting from empty makes it yours');
});
test('just tell me works at every step', () => {
  let s = act(start('chair', 'ride'), { do: 'tell' }); assert.equal(s.say[0], CHAIR.sort.told); assert.equal(piece(s, 'silence').who, 'both');
  s = run(s, { do: 'next' }, { do: 'tell' }); assert.equal(s.question, 'Are you okay?');
  s = run(s, { do: 'next' }, { do: 'tell' }); assert.equal(messageWho(s.message), 'ai');
});
test('just tell me does not overwrite a message you have started', () => { const s = run(writing(), type('Hey, I miss you'), { do: 'tell' }); assert.equal(s.message.text, 'Hey, I miss you'); assert.equal(messageWho(s.message), 'you'); });
test('a blank or non-question hope never ends up in the draft', () => {
  for (const q of ['', 'leave me alone']) { const s = run(start('chair', 'ride'), { do: 'next' }, { do: 'ask', text: q }, { do: 'next' }, { do: 'tell' }); assert.match(s.message.text, /Are you okay\?$/); }
});
test('notes: live when riding, only when asked in coach me', () => {
  assert.ok(act(writing(), type('You always ignore me')).notes.length);
  const c = act(writing('coach'), type('You always ignore me')); assert.equal(c.notes.length, 0);
  assert.ok(act(c, { do: 'read' }).notes.length);
});
test('asking for a read of an empty box gets a useful answer', () => assert.equal(act(writing('coach'), { do: 'read' }).say[0], CHAIR.write.empty));
test('notes never block you: any message can be finished', () => { assert.equal(run(writing(), type('You always ignore me'), { do: 'next' }).step, 'leave'); assert.equal(run(writing(), type('You always ignore me'), { do: 'next' }).gear, 'alone'); });
test('an empty message cannot be sent, but you can wait', () => { assert.equal(act(writing(), { do: 'next' }).step, 'write'); const w = act(writing(), { do: 'wait' }); assert.equal(w.step, 'leave'); assert.ok(w.waited); });
test('you can go back to the message, in the gear you had', () => { const s = run(writing('coach'), type('Hi?'), { do: 'next' }, { do: 'back' }); assert.equal(s.step, 'write'); assert.equal(s.gear, 'coach'); assert.equal(s.message.text, 'Hi?'); assert.equal(s.waited, false); });
test('changing gear to carry me drafts only if you have written nothing', () => {
  assert.equal(messageWho(act(start('chair', 'ride'), { do: 'gear', gear: 'carry' }).message), 'ai');
  assert.equal(run(writing(), type('Mine?'), { do: 'gear', gear: 'carry' }).message.text, 'Mine?');
});
test('language: verdicts and blame are noticed, and a loaded question is not waved through', () => {
  assert.deepEqual(notes('Why are you ignoring me?'), [N.verdict('ignoring'), N.tone]);
  assert.ok(notes('Why are you always so selfish?').some(n => n === N.blame('selfish')));
  assert.ok(!notes('Why are you always so selfish?').includes(N.question));
  assert.ok(notes('Why didn’t you reply?').includes(N.blame('Why didn’t you'))); assert.ok(notes("Why didn't you reply?").includes(N.blame("Why didn't you")));
  assert.ok(notes('You never call.').includes(N.absolute('never')));
  assert.deepEqual(notes('You always ignore me. Okay?'), [N.verdict('ignore'), N.absolute('always'), N.tone], 'both loaded words are named');
});
test('language: a plain question gets a question back, never praise', () => assert.deepEqual(notes('Are you okay?'), [N.question, N.tone]));
test('language: whole words only', () => { assert.ok(!notes('Nevertheless, how are you?').some(n => /never/.test(n))); assert.deepEqual(notes('  '), []); });
test('language: no question, and too long', () => { assert.ok(notes('Hi Riya.').includes(N.noQuestion)); assert.ok(notes('word '.repeat(70) + '?').includes(N.long)); });

test('an idea you tap is the AI’s words with your yes; typing over it makes it yours', () => {
  const s = run(start('chair', 'ride'), { do: 'next' }, { do: 'idea', i: 0 });
  assert.equal(s.question, CHAIR.swap.ideas[0]); assert.equal(s.asker, 'both');
  assert.equal(act(s, { do: 'ask', text: 'Where have you been?' }).asker, 'you');
  assert.equal(run(start('chair', 'ride'), { do: 'next' }, { do: 'tell' }).asker, 'ai'); assert.equal(run(s, { do: 'next' }).road.at(-1).who, 'both');
  assert.deepEqual(act(s, { do: 'idea', i: 9 }), s);
});
test('once both lines are sorted the AI says plainly whether you see it the same way', () => {
  const a = v => run(start('chair', 'ride'), { do: 'sort', id: 'silence', value: 'saw' }, { do: 'sort', id: 'ignoring', value: v }).say;
  assert.deepEqual(a('guessed'), [CHAIR.sort.agree]); assert.deepEqual(a('saw'), [CHAIR.sort.differ]);
});
