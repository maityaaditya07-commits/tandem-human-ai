import { $, el, fill, api, say, button, field, frame, noAi, keeper, during, problem, evidence, SOURCE_NOTE } from '/kit.js'; import * as T from '/tandem/rules.js'; import { makeRide } from '/tandem/ride.js';
const ai = await frame('tandem'), kept = keeper('tandem'); let s = await kept.load(), editing = null, removing = null, fresh = null; const ride = makeRide(), busy = new Map(), errors = new Map();
const lines = () => s.lines.map(l => ({ by: l.by, text: l.text })), find = id => s.lines.find(l => l.id === id);
function set(next, note) { if (next === s) return draw(); const was = new Set(s?.lines.filter(l => T.colour(l) === 'both').map(l => l.id)); s = next; fresh = s.lines.find(l => T.colour(l) === 'both' && !was.has(l.id))?.id; kept.save(s.topic, s); draw(); if (note) say(note); }
async function work(id, words, job) { busy.set(id, words); errors.delete(id); draw(); say(words); try { await job(); } catch (e) { errors.set(id, e.message); say(e.message); } busy.delete(id); draw(); }

/* what the AI and the library do, each tied to the exact words they were shown */
const source = id => work(id, 'Looking for a source…', async () => { const l = find(id), r = await api('POST', '/api/check', { claim: l.text, search: l.search }); set(T.sourced(s, id, r, l.text), 'The library answered.'); });
const askView = id => work(id, 'The AI is reading it…', async () => { const l = find(id), v = await api('POST', '/api/tandem/view', { topic: s.topic, lines: lines(), line: l.text }); set(T.view(s, id, v, l.text), v.yes ? 'The AI agrees. The line is green.' : `The AI doesn’t agree. ${v.why}`); });

function opening() {
  const topic = el('input', { type: 'text', maxLength: 200, autocomplete: 'off' }), think = el('textarea', { rows: 3, maxLength: 500 }), bad = problem();
  const form = el('form', { className: 'open' }, field('What are we writing about?', topic), field('What do you already think? One line.', think, 'You go first. The AI builds on your thought, not the other way round.'), bad, el('button', { className: 'main', textContent: 'Start riding' }));
  form.onsubmit = e => { e.preventDefault(); if (!topic.value.trim() || !think.value.trim()) { bad.textContent = 'Fill in both, even roughly.'; return; } set(T.start({ topic: topic.value.trim(), think: think.value.trim() })); $('#mine')?.focus(); };
  fill($('#main'), el('h1', { className: 'ask', textContent: 'You take the front seat.' }), noAi(ai, 'You can still write, and check lines against Wikipedia.'), form); topic.focus();
}
function row(l, i) {
  const c = T.colour(l), id = l.id, wait = busy.get(id), f = n => ({ data: { f: `${n}-${id}` }, disabled: !!wait });
  let body;
  if (editing === id) { const t = el('textarea', { value: l.text, rows: 3, maxLength: 500, data: { f: `text-${id}` }, aria: { label: 'Change this line' } }); body = el('form', { className: 'edit', onsubmit: e => { e.preventDefault(); if (!t.value.trim()) return; editing = null; set(T.edit(s, id, t.value.trim()), 'Changed. The AI hasn’t agreed to the new words yet.'); } }, t, el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Save change' }), button('Cancel', () => { editing = null; draw(); }))); }
  else body = el('p', { className: 'text', textContent: l.text });
  const status = c === 'both' ? 'You both said yes.' : c === 'ai' ? 'The AI wrote this. It’s waiting for you.' : l.view && !l.view.yes ? `${l.stood ? 'You’re standing by this. ' : ''}The AI doesn’t agree: ${l.view.why}` : 'You said yes. The AI hasn’t been asked.';
  const out = removing === id && el('form', { className: 'edit', onsubmit: e => { e.preventDefault(); const why = e.target.elements[0].value.trim(); removing = null; set(T.drop(s, id, why), 'Taken out. You can put it back below.'); $('#mine')?.focus(); } }, field('Why? (optional)', el('input', { type: 'text', maxLength: 120, data: { f: `why-${id}` } })), el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Take it out' }), button('Cancel', () => { removing = null; draw(); })));
  const acts = editing === id || removing === id ? null : el('div', { className: 'row acts' },
    c === 'ai' && button('Yes, keep it', () => set(T.keep(s, id), 'You both said yes. The line is green.'), { ...f('keep'), className: 'yes' }),
    c === 'you' && ai.ready && button(l.view ? 'Ask the AI again' : 'Ask the AI', () => askView(id), { ...f('ask'), className: 'blue' }),
    c === 'you' && l.view && !l.view.yes && !l.stood && button('Stand by it', () => set(T.stand(s, id), 'You’re standing by it. It stays yellow, because you don’t both agree.'), f('stand')),
    !l.source && button('Find a source', () => source(id), f('source')),
    button('Change', () => { editing = id; draw(); document.querySelector(`[data-f="text-${id}"]`).focus(); }, f('edit')), button('Take out', () => { removing = id; draw(); document.querySelector(`[data-f="why-${id}"]`).focus(); }, f('drop')),
    i > 0 && button('↑', () => set(T.move(s, id, -1), 'Moved up'), { ...f('up'), aria: { label: 'Move this line up' } }), i < s.lines.length - 1 && button('↓', () => set(T.move(s, id, 1), 'Moved down'), { ...f('down'), aria: { label: 'Move this line down' } }));
  return el('li', { className: 'line', data: { c, fresh: fresh === id ? 'yes' : null } }, el('span', { className: 'band', aria: { hidden: 'true' } }), el('div', { className: 'body' }, body, el('p', { className: 'state', textContent: wait || status }), l.source ? evidence(l.source, (st, pick) => set(T.judged(s, id, st, pick), 'Your call is recorded.')) : l.factual && !wait ? el('p', { className: 'state', textContent: 'This can be looked up, and hasn’t been yet.' }) : null, errors.has(id) && el('p', { className: 'problem', textContent: errors.get(id) }), out, acts));
}
/* the two seats */
const mine = el('textarea', { id: 'mine', rows: 2, maxLength: 500 }), request = el('input', { type: 'text', maxLength: 200, placeholder: 'e.g. a counter-argument' }), bad = problem(), turn = el('button', { className: 'main', textContent: 'AI, your turn' });
const seats = el('div', { className: 'seats' },
  el('form', { className: 'seat you', onsubmit: e => { e.preventDefault(); if (!mine.value.trim()) return mine.focus(); set(T.add(s, { by: 'you', text: mine.value.trim() }), 'Your line is on the page.'); mine.value = ''; mine.focus(); } }, field('Your next line', mine), el('button', { className: 'main', textContent: 'Add my line' })),
  el('form', { className: 'seat ai', onsubmit: async e => { e.preventDefault(); ride.set(null, 'ai'); const l = await during(turn, bad, 'Thinking of one line…', () => api('POST', '/api/tandem/line', { topic: s.topic, lines: lines(), ask: request.value })); if (!l) return pedal(); request.value = ''; set(T.add(s, { by: 'ai', text: l.line, factual: l.factual, search: l.search }), `The AI offers: ${l.line}`); const id = s.lines.at(-1).id; if (s.lines.at(-1).factual) source(id); } }, field('Ask for one line', request, 'Leave it empty and the AI picks what’s needed next.'), bad, turn));
let hush; mine.oninput = () => { ride.set(null, 'you'); clearTimeout(hush); hush = setTimeout(pedal, 900); };
const pedal = () => ride.set(s?.lines.map(T.colour), turn.disabled && ai.ready || busy.size ? 'ai' : 'rest');
mine.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); mine.form.requestSubmit(); } };
if (!ai.ready) { turn.disabled = true; request.disabled = true; bad.textContent = 'No AI is connected, so this seat is empty.'; }

const list = el('ol', { className: 'lines', aria: { label: 'The piece' } }), end = el('section', { className: 'end', aria: { labelledby: 'end-h' } }), head = el('h1', { className: 'topic' });
function draw() {
  if (!s) return opening(); if (!list.isConnected) fill($('#main'), head, el('div', { className: 'strip' }, ride.el), noAi(ai, 'You can still write, and check lines against Wikipedia.'), list, seats, el('p', { className: 'note', textContent: SOURCE_NOTE }), end);
  head.textContent = s.topic; fill(list, s.lines.map(row)); fresh = null; pedal(); const f = T.finished(s), copy = button('Copy the finished text', async () => { try { await navigator.clipboard.writeText([f.text, f.credit, ...f.sources.map(x => `${x.title}: ${x.url}`)].join('\n\n')); say('Copied'); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copying was blocked. Select the text instead.'; } }, { className: 'main', data: { f: 'copy' } });
  fill(end, el('h2', { id: 'end-h', textContent: 'What you both stand behind' }), f.text ? [el('p', { className: 'final', textContent: f.text }), el('p', { textContent: f.credit })] : el('p', { textContent: 'Nothing yet. A line lands here once you’ve both said yes.' }), f.text && f.open > 0 && el('p', {}, el('b', { textContent: `${f.open} agreed line${f.open > 1 ? 's have' : ' has'} no source behind ${f.open > 1 ? 'them' : 'it'}.` })), f.waiting > 0 && el('p', { textContent: `${f.waiting} line${f.waiting > 1 ? 's are' : ' is'} still waiting for a yes, so ${f.waiting > 1 ? 'they’re' : 'it’s'} left out.` }), f.text && copy,
    s.gone.length > 0 && el('details', {}, el('summary', { textContent: `Taken out (${s.gone.length})` }), el('ul', {}, s.gone.map(g => el('li', {}, el('span', { textContent: g.text }), button('Put back', () => set(T.restore(s, g.id), 'Put back')))))),
    el('details', {}, el('summary', { textContent: 'How it was made' }), el('ol', { className: 'trail' }, s.trail.map(t => el('li', { data: { who: t.who }, textContent: `${T.WHO[t.who]} ${t.what}` })))));
}
draw();
