// Defects found by outside reviewers. Each test failed before its fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, act, who, plan, record, messageWho, resolved } from '../../js/engine.js';
import { screen } from '../../js/view.js';
import { ESSAY, CHAIR, TRAIL } from '../../js/content.js';
const S = ESSAY.say, K = ESSAY.counter, W = CHAIR.write, L = CHAIR.leave;
const run = (s, ...as) => as.reduce((x, a) => act(x, a), s);
const claim = text => ({ do: 'claim', text }), next = { do: 'next' }, tell = { do: 'tell' };
const pick = (id, option) => ({ do: 'choose', id, option });
const ev = (s, id) => s.evidence.find(b => b.id === id);
const ride = (t = 'Trade helped the press spread.') => run(start('essay', 'ride'), claim(t));
const write = (g = 'ride') => { let s = start('chair', g); while (s.step !== 'write') s = act(s, next); return s; };
const type = text => ({ do: 'type', text });

test('the AI never says yes to a claim it cannot confirm: its sentence goes beside yours', () => {
  for (const t of ['The moon is cheese.', 'Gutenberg said “inexhaustible streams” would flow from his press.', 'Trade had nothing to do with it.', 'Only trade spread printing.', 'Trade never helped the press.', 'The Church hated trade and printing.']) {
    const s = run(ride(t), next, { do: 'widen' });
    assert.equal(who(s.claim), 'you', t); assert.equal(s.claim.text, t); assert.equal(who(s.extra), 'both', t); assert.deepEqual(s.say, [K.beside]);
  }
});
test('it does say yes to a plain claim it has a source for', () => { for (const t of ['Trade carried printers from city to city.', 'The Church helped printing spread.']) assert.equal(who(run(ride(t), next, { do: 'widen' }).claim), 'both', t); });
test('just tell me keeps the answers you already gave', () => {
  const s = run(start('chair', 'ride'), { do: 'sort', id: 'silence', value: 'guessed' }, { do: 'sort', id: 'ignoring', value: 'saw' });
  for (const t of [act(s, tell), act(s, { do: 'gear', gear: 'carry' })]) assert.deepEqual(t.pieces.map(p => p.sorted), ['guessed', 'saw']);
  const q = run(start('chair', 'ride'), next, { do: 'ask', text: 'Did something happen at home?' });
  assert.equal(act(q, tell).question, 'Did something happen at home?'); assert.equal(act(q, tell).asker, 'you');
  const i = act(q, { do: 'idea', i: 0 }); assert.equal(i.question, CHAIR.swap.ideas[0]); assert.equal(act(i, { do: 'idea', i: 'own' }).question, 'Did something happen at home?');
});
test('edits in any script, and small corrections to your own words, are kept', () => {
  assert.equal(run(ride('व्यापार ने मदद की'), { do: 'reclaim', text: 'चर्च ने मदद की' }).claim.text, 'चर्च ने मदद की');
  assert.equal(run(ride('trade did it'), { do: 'reclaim', text: 'Trade did it!' }).claim.text, 'Trade did it!');
  assert.equal(ev(run(ride(), { do: 'reword', id: 'quote', text: 'पहली' }, { do: 'reword', id: 'quote', text: 'दूसरी' }), 'quote').text, 'दूसरी');
});
test('a message with none of the AI’s words left in it is yours', () => {
  const c = start('chair', 'carry'); assert.equal(messageWho(act(c, type('Completely my own words here?')).message), 'you');
  assert.equal(messageWho(act(c, type(c.message.text.replace('Hey', 'Hi'))).message), 'both');
});
test('with your own words in the box, just tell me offers a draft and adds it only when you say so', () => {
  const s = run(write(), type('Hi Riya, long week.'), tell);
  assert.equal(s.message.text, 'Hi Riya, long week.'); assert.equal(messageWho(s.message), 'you'); assert.ok(s.offer.includes('Riya')); assert.deepEqual(s.say, [W.offered]);
  const t = act(s, { do: 'accept' }); assert.match(t.message.text, /^Hi Riya, long week\.\n\nHey Riya/); assert.equal(messageWho(t.message), 'both'); assert.equal(t.offer, null);
});
test('carry me with a message already started says it left your words alone', () => { const s = run(write(), type('Mine.'), { do: 'gear', gear: 'carry' }); assert.equal(s.message.text, 'Mine.'); assert.deepEqual(s.say, [W.left]); });
test('restoring the original line removes the reworded mark', () => {
  const s = run(ride(), tell, { do: 'reword', id: 'books', text: ESSAY.evidence[1].text }, { do: 'yes', id: 'books' });
  assert.equal(record(s).find(r => r.id === 'books').how, TRAIL.how.kept);
  const q = run(ride(), tell, { do: 'reword', id: 'quote', text: ESSAY.evidence[2].text }); assert.equal(ev(q, 'quote').sure, 'fog'); assert.ok(!ev(q, 'quote').fixed); assert.deepEqual(q.say, [S.fog]);
});
test('opening a settled line says something true about it', () => {
  const s = run(ride(), pick('quote', 'fix'), { do: 'reword', id: 'books', text: 'Mine' });
  assert.deepEqual(act(s, { do: 'open', id: 'quote' }).say, [S.settled]); assert.deepEqual(act(s, { do: 'open', id: 'books' }).say, [S.yours]); assert.deepEqual(act(s, { do: 'open', id: 'venice' }).say, [ESSAY.evidence[0].ask]);
  assert.deepEqual(run(ride(), tell, { do: 'open', id: 'quote' }).say, [S.reworded]);
});
test('just tell me never claims work it did not do', () => {
  const once = act(ride(), tell), twice = act(once, tell); assert.equal(once.road.filter(r => r.label === 'Check').length, 1);
  assert.equal(twice.road.filter(r => r.label === 'Check').length, 1); assert.notDeepEqual(twice.say, [S.toldCheck]); assert.equal(twice.step, 'counter');
  const c = run(start('essay', 'carry'), tell, tell, tell); assert.equal(c.road.filter(r => r.label === 'Check').length, 1);
});
test('settling pieces after the pushback does not announce the pushback again', () => assert.ok(!run(ride(), next, pick('venice', 'keep'), pick('books', 'keep'), pick('quote', 'cut')).say.includes(S.checked)));
test('putting a line back says so', () => assert.deepEqual(run(ride(), pick('quote', 'cut'), { do: 'restore', id: 'quote' }).say, [S.back]));
test('coming back from the end does not name the wrong gear', () => { for (const g of ['carry', 'coach', 'ride']) assert.deepEqual(run(start('essay', g), tell, { do: 'marks' }, next, tell, { do: 'finish' }, { do: 'back' }).say, [S.again]); });
test('judging in coach me is kept when you switch to carry me', () => { const s = run(start('essay', 'coach'), claim('Trade.'), { do: 'judge', id: 'quote', value: 'trust' }, { do: 'gear', gear: 'carry' }); assert.ok(ev(s, 'quote').remark); assert.ok(s.road.some(r => r.label === 'Judging')); });
test('the AI’s own claim shows and copies its sources', () => {
  for (const s of [start('essay', 'carry'), act(start('essay', 'ride'), { do: 'example' }), act(start('essay', 'ride'), tell)]) {
    assert.ok(plan(s).split('\n').slice(2, 5).join().includes(ESSAY.claim.sources[0].url)); assert.ok(screen(s, { page: 'ride', drafts: {} }).split('class="evidence"')[0].includes(ESSAY.claim.sources[0].url));
  }
  assert.ok(plan(run(ride(), next, { do: 'widen' })).includes(K.church.sources[0].url));
});
test('waiting promises only what is there', () => {
  assert.deepEqual(act(write(), { do: 'wait' }).say, [L.waitNone]); assert.deepEqual(act(start('chair', 'carry'), { do: 'wait' }).say, [L.waitDraft]); assert.deepEqual(run(write(), type('Hi?'), { do: 'wait' }).say, [L.waitLine]);
});
test('the AI does not mention a question you never chose, or hide what you typed', () => {
  assert.deepEqual(write().say, [W.askNone]);
  const s = run(start('chair', 'ride'), next, { do: 'ask', text: 'How are you' }, next); assert.deepEqual(s.say, [W.askPlain]); assert.match(screen(s, { page: 'ride', drafts: {} }), /How are you/);
  assert.ok(act(s, tell).say.includes(W.usedOwn)); assert.deepEqual(run(start('chair', 'carry'), next, { do: 'back' }).say, [W.draftSay]);
});
test('your objection is labelled as the case against, once', () => {
  const s = run(start('essay', 'coach'), claim('Trade spread it'), { do: 'marks' }, next, { do: 'object', text: 'War did.' }, { do: 'stand' });
  assert.match(plan(s), /- War did\.\n  \(The case against, in your words\. Not checked by the AI\.\)/); assert.doesNotMatch(plan(s), /Not checked\. Not checked/);
});
test('an empty-box reply goes away once there is text', () => { const s = run(write('coach'), { do: 'read' }, type('Hi Riya, you ok?')); assert.ok(!s.say.includes(W.empty)); assert.deepEqual(act(s, { do: 'read' }).say, [W.noticed]); });

// 4,000 random rides: the promises must hold after every single action.
test('random rides keep every promise', () => {
  let seed = 99; const r = n => (seed = seed * 48271 % 2147483647) % n, any = a => a[r(a.length)];
  const text = () => any(['Trade helped printing spread.', 'Nope', '', 'The Church?', 'You always ignore me', ESSAY.evidence[2].text, 'दूसरी']);
  const ids = ['venice', 'books', 'quote', 'claim', 'extra'];
  const essay = [() => claim(text()), () => ({ do: 'example' }), () => tell, () => next, () => ({ do: 'gear', gear: any(['carry', 'ride', 'coach']) }), () => pick(any(ids), any(['keep', 'fix', 'cut'])), () => ({ do: 'reword', id: any(ids), text: text() }), () => ({ do: 'restore', id: any(ids) }), () => ({ do: 'yes', id: any(ids) }), () => ({ do: 'reclaim', text: text() }), () => ({ do: 'widen' }), () => ({ do: 'stand' }), () => ({ do: 'object', text: text() }), () => ({ do: 'judge', id: any(ids), value: 'doubt' }), () => ({ do: 'marks' }), () => ({ do: 'finish' }), () => ({ do: 'back' }), () => ({ do: 'open', id: any(ids) })];
  const chair = [() => tell, () => next, () => type(text()), () => ({ do: 'gear', gear: any(['carry', 'ride', 'coach']) }), () => ({ do: 'sort', id: any(['silence', 'ignoring']), value: any(['saw', 'guessed']) }), () => ({ do: 'ask', text: text() }), () => ({ do: 'idea', i: any([0, 1, 'own']) }), () => ({ do: 'wait' }), () => ({ do: 'back' }), () => ({ do: 'read' }), () => ({ do: 'accept' }), () => ({ do: 'poke', i: 0 })];
  for (let n = 0; n < 4000; n++) {
    const kind = any(['essay', 'chair']); let s = start(kind, any(['carry', 'ride', 'coach'])); const log = [];
    for (let i = 0; i < 14; i++) {
      const a = any(kind === 'essay' ? essay : chair)(), b = s; s = act(s, a); log.push(a); const at = JSON.stringify(log);
      if (s !== b && s.step !== 'done') assert.ok(s.say.length && s.say.every(x => typeof x === 'string' && x), at);
      if (kind === 'essay') {
        for (const e of s.evidence) { if (e.sure === 'fog') assert.notEqual(who(e), 'both', at); if (e.sure === 'own') assert.equal(who(e), 'you', at); if (e.by === 'you') assert.equal(e.yes.ai, false, at); if (a.do === 'tell' && resolved(ev(b, e.id) || e)) assert.equal(e.text, (ev(b, e.id) || e).text, at); }
        if (a.do === 'tell' && b.claim) assert.equal(s.claim.text, b.claim.text, at);
        if (s.say.includes(S.toldCheck)) assert.ok(s.evidence.some(e => who(e) === 'ai'), at);
        if (s.claim) assert.ok(plan(s));
      } else {
        const w = messageWho(s.message); if (a.do !== 'type' && a.do !== 'accept' && b.message.text) assert.equal(s.message.text, b.message.text, at);
        if (s.say.includes(W.draftSay)) assert.equal(w, 'ai', at); if (s.say.includes(L.waitLine)) assert.ok(s.message.text.trim() && w !== 'ai', at);
        if (!s.message.text.trim()) assert.equal(w, 'you', at);
      }
      assert.doesNotMatch(screen(s, { page: 'ride', drafts: {} }), /undefined|NaN|\[object/, at);
    }
  }
});
