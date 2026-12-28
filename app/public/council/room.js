import { calm, $, el, fill, api, say, button, field, frame, noAi, keeper, problem, helpCard } from '/kit.js'; import * as C from '/council/rules.js'; import { VALUES, value } from '/council/values.js';
const ai = await frame('council'), kept = keeper('council'); let s = await kept.load(), danger = null; const busy = new Map(), trouble = new Map(), asks = {};
function set(next, note) { s = next; kept.save(s.dilemma, s); draw(); if (note) say(note); }
// Three heads, three shapes. They lean in when the chair sides with them, and back when the chair doesn't.
const HEAD = ['<circle cx="70" cy="46" r="34"/>', '<rect x="38" y="14" width="64" height="62" rx="9"/>', '<path d="M70 12 L116 90 L24 90 Z"/>'];
const figure = i => { const t = document.createElement('template'); t.innerHTML = `<svg class="figure" viewBox="0 0 140 170" aria-hidden="true"><path d="M14 166 Q14 92 70 92 Q126 92 126 166 Z"/>${HEAD[i]}<g class="eye"><circle cx="59" cy="${i === 2 ? 68 : 46}" r="4.5"/><circle cx="81" cy="${i === 2 ? 68 : 46}" r="4.5"/></g></svg>`; return t.content.firstChild; };

async function ask(id, kind, question = '') {
  busy.set(id, kind); trouble.delete(id); draw(); say(`${value(id).name} is thinking`); const b = C.forVoice(s, id);
  try { const r = kind === 'open' ? await api('POST', '/api/council/voice', { dilemma: b.dilemma, value: id }) : await api('POST', '/api/council/answer', { ...b, question }); busy.delete(id);
    if (r.unsafe) { danger = r.unsafe; return draw(); } spoke = id; if (kind === 'open') return set(C.opened(s, id, r), `${value(id).name} says: ${r.leans}`); asks[id] = ''; set(C.added(s, id, { q: question, text: r.text }), `${value(id).name}: ${r.text}`); }
  catch (e) { busy.delete(id); trouble.set(id, e.message); draw(); say(`${value(id).name}: ${e.message}`); }
}
function opening() {
  const q = el('textarea', { rows: 3, maxLength: 800, placeholder: 'e.g. Should I take the job in another city?' }), gut = el('input', { type: 'text', maxLength: 200, autocomplete: 'off' }), bad = problem(), go = el('button', { className: 'main', textContent: 'Open the meeting' }); go.disabled = !ai.ready;
  const picks = el('fieldset', { className: 'picks' }, el('legend', { textContent: 'Pick three voices' }), VALUES.map((v, i) => el('label', {}, el('input', { type: 'checkbox', value: v.id, checked: [0, 1, 3].includes(i) }), el('span', {}, el('b', { textContent: v.name }), v.line))));
  const form = el('form', { className: 'open' }, field('What do you have to decide?', q), field('What does your gut say? (optional)', gut, 'The voices won’t be told, so they can’t just agree with you.'), picks, bad, go);
  form.onsubmit = e => { e.preventDefault(); const v = [...picks.querySelectorAll(':checked')].map(x => x.value); if (q.value.trim().length < 8) { bad.textContent = 'Write the question first.'; return q.focus(); } if (v.length !== 3) { bad.textContent = `Pick three voices. You have ${v.length}.`; return; } danger = null; s = C.start(q.value.trim(), gut.value.trim(), v); v.forEach(id => ask(id, 'open')); };
  fill($('#main'), el('h1', { className: 'ask', textContent: 'They argue. You decide.' }), noAi(ai, 'This room needs one for the voices.'), form); q.focus();
}
function seat(id, i) {
  const v = value(id), r = s.voices[id], b = busy.get(id), m = s.marks[id], done = s.decision !== null, name = `m-${id}`;
  const q = el('input', { type: 'text', maxLength: 300, value: asks[id] || '', data: { f: `q-${id}` }, oninput: () => { asks[id] = q.value; } });
  const radio = (how, t) => el('label', {}, el('input', { type: 'radio', name, checked: m === how, onchange: () => set(C.mark(s, id, how), t), data: { f: `${how}-${id}` } }), el('span', { textContent: t }));
  return el('li', { className: 'voice', data: { mark: m, busy: b ? 'yes' : null, spoke: spoke === id ? 'yes' : null, enter: met.has(id) ? null : 'yes' } }, figure(i), el('div', { className: 'card' }, el('h2', { textContent: v.name }), el('p', { className: 'asks', textContent: v.line }),
    !r && el('p', { className: 'state', textContent: b ? 'Thinking…' : '' }), trouble.has(id) && el('p', { className: 'problem', textContent: trouble.get(id) }), !r && !b && button('Ask again', () => ask(id, 'open'), { data: { f: `again-${id}` } }),
    r && [el('p', { className: 'leans', textContent: r.leans }), el('p', { textContent: r.says }), el('p', { className: 'cost' }, el('b', { textContent: 'What it would cost you: ' }), r.cost), r.more.map(x => el('div', { className: 'extra' }, el('b', { textContent: x.q ? `You asked: ${x.q}` : 'To the others' }), el('p', { textContent: x.text })))],
    r && !done && [b ? el('p', { className: 'state', textContent: 'Thinking…' }) : ai.ready && el('form', { className: 'press', onsubmit: e => { e.preventDefault(); if (q.value.trim()) ask(id, 'answer', q.value.trim()); else q.focus(); } }, field(`Ask ${v.name} something`, q), el('div', { className: 'row' }, el('button', { textContent: 'Ask' }), s.values.every(x => s.voices[x]) && button('Answer the others', () => ask(id, 'answer'), { data: { f: `others-${id}` } }))),
      el('fieldset', { className: 'marks' }, el('legend', { textContent: `Your answer to ${v.name}` }), radio('with', 'I’m with this'), radio('other', 'I heard it, and choose otherwise'))]));
}
const WHY = { voices: 'Hear all three voices first.', marks: 'Give each voice an answer first, even if it’s no.', words: 'Write your decision in a few words of your own.', copied: 'Those are a voice’s words. Say it in yours.' };
let words = null; const met = new Set(); let spoke = null;
addEventListener('pointermove', e => { if (calm.matches) return; for (const f of document.querySelectorAll('.voice:not([data-busy]) .figure')) { const b = f.getBoundingClientRect(), dx = e.clientX - b.x - b.width / 2, dy = e.clientY - b.y - b.height / 3, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 6; f.querySelector('.eye').style.transform = `translate(${dx / d * k}px, ${dy / d * k}px)`; } }, { passive: true });
function draw() {
  if (danger) return fill($('#main'), helpCard(danger, null), el('p', { className: 'again' }, el('a', { href: '/council/', textContent: 'Ask a different question' }))); if (!s) return opening();
  const done = s.decision !== null; words ??= s.draft; const t = el('textarea', { rows: 2, maxLength: 400, value: words, data: { f: 'words' }, oninput: () => { words = t.value; } }), bad = problem();
  const table = done ? el('section', { className: 'table done', aria: { labelledby: 'dec-h' } }, el('h2', { id: 'dec-h', tabIndex: -1, textContent: 'You decided' }), el('p', { className: 'decision', textContent: s.decision }), s.gut && el('p', { textContent: `Your gut said: ${s.gut}` }), el('p', { textContent: (o => o.length ? `You went against ${o.join(' and ')}, after hearing ${o.length > 1 ? 'them' : 'it'} out.` : 'All three voices were with you. Is there anyone you didn’t ask?')(s.values.filter(v => s.marks[v] === 'other').map(v => value(v).name)) }), el('div', { className: 'row' }, button('Copy the record', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(C.minutes(s)); b.textContent = 'Copied'; say('Copied'); } catch { b.textContent = 'Copying was blocked'; } }, { className: 'main' }), button('Reopen it', () => { words = null; set(C.reopen(s), 'Reopened'); })))
    : el('form', { className: 'table', onsubmit: e => { e.preventDefault(); const m = C.missing(s, words); if (m.length) { bad.textContent = WHY[m[0]]; if (['words', 'copied'].includes(m[0])) t.focus(); return; } set(C.decide(s, words), 'Decided.'); $('#dec-h').focus(); } }, field('Your decision, in your own words', t, 'No voice can write this for you.'), bad, el('button', { className: 'main', textContent: 'I’ve decided' }));
  fill($('#main'), el('h1', { className: 'topic', textContent: s.dilemma }), noAi(ai, 'You can still decide, but the voices can’t answer.'), el('ol', { className: 'voices', aria: { label: 'The voices' } }, s.values.map(seat)), table); s.values.forEach(v => met.add(v)); spoke = null;
}
draw();
