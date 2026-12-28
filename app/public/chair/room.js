import { $, el, fill, api, say, button, field, frame, noAi, keeper, problem, helpCard } from '/kit.js'; import * as C from '/chair/rules.js';
const ai = await frame('chair'), kept = keeper('chair'); let s = await kept.load(), who = '', reporting = false, alarm = null, safe = false, asked = '', unsent = '', trouble = '';
const save = () => kept.save(`${s.who}: ${s.turns.find(t => t.by === 'you')?.text || ''}`, s);
function set(next, note) { s = next; save(); draw(); if (note) say(note); }

const chairArt = side => { const t = document.createElement('template'); t.innerHTML = `<svg class="seat-art ${side}" viewBox="0 0 170 230" aria-hidden="true"><path d="M38 16 Q34 8 44 8 L112 8 Q122 8 119 18 L108 118 L46 118 Z"/><path d="M36 118 L128 118 Q142 118 142 130 L142 142 L30 142 L30 128 Q30 118 36 118 Z"/><path d="M42 142 L30 222 M130 142 L142 222 M60 142 L58 200 M112 142 L116 200"/></svg>`; return t.content.firstChild; };
// Sends the talk so far plus the new words. The new words join the record only once an answer comes back, and are never lost if it doesn't.
async function listen(next, text, btn) {
  unsent = text; trouble = ''; document.querySelectorAll('.pair, .table').forEach(x => { x.dataset.listening = 'yes'; }); if (btn) { btn.disabled = true; btn.textContent = 'Listening…'; } say('Listening…');
  let r; try { r = await api('POST', '/api/chair/listen', { who: next.who, turns: C.spoken(next), sure: safe || next.sure }); } catch (e) { trouble = e.message; draw(); say(e.message); $('main textarea')?.focus(); return; }
  if (r.unsafe) { alarm = { kind: r.unsafe, next, text }; return draw(); }
  unsent = ''; reporting = false; set(C.hear({ ...next, sure: safe || next.sure }, r), `${r.heard} ${r.maybe} You could ask: ${r.question}`);
}
const failed = () => { const p = problem(); p.textContent = trouble; return p; };
function opening() {
  const name = el('input', { type: 'text', maxLength: 60, autocomplete: 'off', value: who }), t = el('textarea', { rows: 5, maxLength: 1500, value: unsent }), bad = failed(), go = el('button', { className: 'main', textContent: 'Sit down' }); go.disabled = !ai.ready;
  const form = el('form', { className: 'open' }, field('Who is it with?', name, 'A first name or “my flatmate” is enough.'), field('What happened?', t, 'Say it the way you’d say it to a friend.'), bad, go);
  form.onsubmit = e => { e.preventDefault(); if (!name.value.trim() || !t.value.trim()) { bad.textContent = 'Fill in both first.'; return; } who = name.value.trim(); listen(C.speak(C.start(who), t.value.trim()), t.value.trim(), go); };
  fill($('#main'), el('div', { className: 'intro' }, el('div', {}, el('h1', { className: 'ask', textContent: 'One of you isn’t here.' }), el('p', { className: 'lede', textContent: 'The AI will only have heard your side, so it won’t say who’s right. It will help you find what to ask.' }), noAi(ai, 'This room needs one to listen.')), el('div', { className: 'pair', data: { seat: 'empty' } }, chairArt('you'), chairArt('them'))), form); name.focus();
}
function draw() { queueMicrotask(() => { asked = C.last(s || { turns: [] }, 'ai')?.question || ''; });
  if (alarm) { const { kind, next, text } = alarm; return fill($('#main'), helpCard(kind, () => { alarm = null; safe = true; fill($('#main'), el('p', { className: 'lede', textContent: 'Listening…' })); listen(next, text); })); }
  if (!s) return opening();
  const seat = C.seat(s), mine = C.last(s, 'you'), theirs = C.last(s, 'them'), r = C.last(s, 'ai'), t = el('textarea', { rows: 3, maxLength: 1500, value: unsent, data: { f: 'say' } }), bad = failed(), go = el('button', { className: 'main', textContent: reporting ? `Give ${s.who} the chair` : 'Say it' }); go.disabled = !ai.ready;
  const form = el('form', { className: 'talk', data: { by: reporting ? 'them' : 'you' }, onsubmit: e => { e.preventDefault(); const v = t.value.trim(); if (!v) return t.focus(); listen(reporting ? C.report(s, v) : C.speak(s, v), v, go); } }, field(reporting ? `What did ${s.who} say? As close to their words as you can.` : 'Say more, or put it right if the AI misheard', t), bad, el('div', { className: 'row' }, go, button(reporting ? 'Not yet' : `${s.who} has answered`, () => { reporting = !reporting; unsent = t.value; draw(); $('.talk textarea').focus(); }, { data: { f: 'swap' } })));
  const tick = (w, label) => { const i = el('input', { type: 'checkbox', checked: s.settled[w], onchange: () => set(C.settle(s, w, i.checked), C.seat(C.settle(s, w, i.checked)) === 'settled' ? 'Both chairs are green.' : 'Noted'), data: { f: `tick-${w}` } }); return el('label', { className: 'tick' }, i, label); };
  const older = s.turns.slice(0, -2);
  fill($('#main'), el('h1', { className: 'topic', textContent: seat === 'settled' ? `You and ${s.who} are all right.` : `You and ${s.who}` }), noAi(ai, 'You can read this talk, but not go on with it.'),
    el('div', { className: 'table', data: { seat } },
      el('div', { className: 'side mine' }, el('h2', { textContent: 'You' }), el('p', { className: 'bubble', textContent: mine.text }), chairArt('you')),
      el('div', { className: 'side theirs' }, el('h2', { textContent: s.who }), theirs ? el('p', { className: 'bubble real', textContent: theirs.text }) : el('p', { className: 'bubble guess' }, el('b', { textContent: 'Only a guess: ' }), r?.maybe || ''), chairArt('them'), !theirs && el('p', { className: 'vacant', textContent: `Empty until ${s.who} really answers.` }))),
    r && el('section', { className: 'reply', aria: { label: 'What the AI heard' } }, el('p', {}, r.heard), theirs && el('p', {}, el('b', { textContent: 'Only a guess: ' }), r.maybe), el('p', { className: 'lead', textContent: `Something you could ask ${s.who}` }), el('p', { className: 'question', data: { fresh: r.question !== asked ? 'yes' : null } }, el('span', { className: 'sr', textContent: r.question }), r.question.split(' ').map((w, i) => { const e = el('span', { textContent: w, aria: { hidden: 'true' } }); e.style.setProperty('--i', i); return [e, ' ']; })), button('Plan when to ask it', async () => { await kept.now(); if (kept.id) location.href = `/wayback/?from=${kept.id}`; else say('Not saved yet. Try again.'); }, { className: 'yes', data: { f: 'plan' } })),
    theirs && el('fieldset', { className: 'settle' }, el('legend', { textContent: 'Is it settled? It takes both of you.' }), tick('you', 'I’m all right with how it stands'), tick('them', `${s.who} told me they are too`)),
    form, older.length > 0 && el('details', { className: 'before' }, el('summary', { textContent: 'Everything said so far' }), el('ol', {}, s.turns.map(t => el('li', { data: { by: t.by } }, el('b', { textContent: { you: 'You', them: `${s.who}, as you told it`, ai: 'The AI' }[t.by] }), ' ', t.by === 'ai' ? `${t.heard} ${t.maybe} ${t.question}` : t.text)))));
}
draw();
