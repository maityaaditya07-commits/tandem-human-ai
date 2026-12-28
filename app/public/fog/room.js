import { calm, $, el, fill, api, say, button, field, frame, noAi, keeper, during, problem, evidence, SOURCE_NOTE } from '/kit.js'; import * as F from '/fog/rules.js'; import { makeLand } from '/fog/land.js';
const ai = await frame('fog'), kept = keeper('fog'); let m = await kept.load(), busy = null, trouble = null;
function set(next, note) { m = next; kept.save(m.question, m); draw(); if (note) say(note); }

function opening() {
  const q = el('input', { type: 'text', maxLength: 300, autocomplete: 'off', placeholder: 'e.g. Does honey ever go bad?' }), bad = problem(), go = el('button', { className: 'main', textContent: 'Draw the map' }); go.disabled = !ai.ready;
  const form = el('form', { className: 'open' }, field('Ask something you’d like to be sure about', q), bad, go);
  form.onsubmit = async e => { e.preventDefault(); if (q.value.trim().length < 5) { bad.textContent = 'Ask a full question first.'; return; } const r = await during(go, bad, 'Drawing the land…', () => api('POST', '/api/fog/ask', { question: q.value.trim() })); if (r) { set(F.start(q.value.trim(), r.claims), `The answer has ${r.claims.length} parts. All of them are in fog.`); $('.sign')?.focus(); } };
  const cv = el('canvas', { aria: { hidden: 'true' } }), show = el('div', { className: 'demo' }, cv), demo = makeLand(cv, calm), turns = [['fog', 'fog', 'fog', 'fog'], ['found', 'fog', 'fog', 'fog'], ['solid', 'fog', 'fog', 'fog'], ['solid', 'broken', 'fog', 'fog'], ['solid', 'broken', 'found', 'fog'], ['solid', 'broken', 'solid', 'fog']]; let k = 0;
  const fitDemo = () => { if (show.clientWidth) demo.size(show.clientWidth, 4, true); }; demo.show(turns[calm.matches ? 5 : 0]); new ResizeObserver(fitDemo).observe(show); const beat = setInterval(() => { if (!cv.isConnected) { clearInterval(beat); return demo.stop(); } if (!calm.matches) demo.show(turns[k = (k + 1) % turns.length]); }, 1500);
  fill($('#main'), el('h1', { className: 'ask', textContent: 'Walk into what you don’t know.' }), noAi(ai, 'This room needs one to draw an answer.'), form, show); q.focus();
}
async function check(id) {
  busy = id; trouble = null; draw(); say('Checking this ground…'); const c = m.claims.find(c => c.id === id);
  try { const r = await api('POST', '/api/check', { claim: c.text, search: c.search }); m = F.checked(m, id, r); kept.save(m.question, m); say(`${F.GROUND[F.ground(m.claims.find(c => c.id === id))]}.`); } catch (e) { trouble = { id, text: e.message }; say(e.message); } busy = null; draw();
}
let going = 0;
async function walkTo(id) {
  const i = m.claims.findIndex(c => c.id === id), turn = ++going; say(`Walking to ${m.claims[i].sign}`); scrollTo({ top: map.getBoundingClientRect().top + scrollY + spots[i].y - innerHeight * 0.3, behavior: calm.matches ? 'auto' : 'smooth' }); await land.walk(i); if (turn !== going) return; set(F.walk(m, id)); const c = m.claims[i]; 
  if (c.kind === 'fact' && !c.source && !busy) check(id);
}
const canvas = el('canvas', { aria: { hidden: 'true' } }), signs = el('ol', { className: 'signs', aria: { label: 'Places on the map' } }), map = el('div', { className: 'map' }, canvas, signs), panel = el('section', { className: 'panel', aria: { label: 'Where you stand' } }), take = el('section', { className: 'take', aria: { labelledby: 'take-h' } }), title = el('h1', { className: 'topic' }), land = makeLand(canvas, calm); let spots = [];
function fit() { if (!m || !map.isConnected) return; spots = land.size(map.clientWidth, m.claims.length).spots; draw(); }
new ResizeObserver(() => { if (map.clientWidth && spots.w !== map.clientWidth) { fit(); spots.w = map.clientWidth; } }).observe(map);

function draw() {
  if (!m) return opening();
  if (!map.isConnected) { fill($('#main'), title, el('ul', { className: 'key', aria: { label: 'What the ground means' } }, [['fog', 'Fog: guesswork'], ['found', 'Blue: a source was found'], ['solid', 'Green: a source, and your yes'], ['broken', 'Cracked: a source disagrees'], ['yours', 'Yellow: your own view']].map(([k, t]) => el('li', { data: { g: k }, textContent: t }))), el('div', { className: 'walk' }, map, panel), take); land.stand(m.me ? m.claims.findIndex(c => c.id === m.me) : null); return fit(); }
  title.textContent = m.question; land.show(m.claims.map(F.ground));
  fill(signs, m.claims.map((c, i) => { const s = spots[i], g = F.ground(c), up = { solid: 3, found: 2, yours: 2, left: 0 }[g] ?? 1; const b = el('button', { type: 'button', className: 'sign', onclick: () => walkTo(c.id), data: { f: `sign-${c.id}`, g }, aria: { label: `${c.sign}. ${F.GROUND[g]}`, current: m.me === c.id ? 'location' : null } }, c.sign); return el('li', { style: s ? `left:${s.x}px;top:${s.y - s.r * 0.62 - up * 14 - (m.me === c.id ? 30 : 0)}px` : '' }, b); }));
  const c = m.claims.find(c => c.id === m.me), g = c && F.ground(c), next = F.next(m), yes = (t, note) => button(t, () => set(F.decide(m, c.id, 'yes'), note), { className: 'yes', data: { f: 'yes' } }), no = t => button(t, () => set(F.decide(m, c.id, 'no'), 'Left behind.'), { data: { f: 'no' } }), on = next && button(c ? 'Walk on' : 'Start walking', () => walkTo(next), { className: 'main', data: { f: 'on' } });
  fill(panel, !c ? [el('p', { className: 'claim', textContent: `The AI’s answer has ${m.claims.length} parts. All of it is fog until you walk in.` }), el('p', { textContent: 'Pick a sign, or walk the road in order.' }), el('div', { className: 'row' }, on)] : [
    el('p', { className: 'claim', data: { g }, textContent: c.text }), el('p', { className: 'state', textContent: busy === c.id ? 'Looking for solid ground…' : `${c.kind === 'view' && g === 'fog' ? 'This is a view. No book can settle it, so it’s your call' : F.GROUND[g]}.` }),
    trouble?.id === c.id && el('p', { className: 'problem', textContent: trouble.text }), c.source && evidence(c.source, (st, pick) => set(F.judged(m, c.id, st, pick), 'Your reading counts.'), false),
    el('div', { className: 'row' }, busy !== c.id && [c.kind === 'fact' && !c.source && button('Check this ground', () => check(c.id), { className: 'main', data: { f: 'check' } }), g === 'found' && [yes('Yes, I stand on this', 'Solid ground.'), no('I’m not convinced')], c.kind === 'view' && g !== 'yours' && yes('I hold this view too', 'Your view.'), c.kind === 'view' && g !== 'left' && no('I don’t hold it'), c.kind === 'fact' && ['thin', 'broken'].includes(g) && no('Leave it behind'), c.kind === 'fact' && g === 'left' && button('Look again', () => set(F.decide(m, c.id, null)), { data: { f: 'again' } })], on)]);
  const t = F.takeaway(m), group = (h, list) => list.length > 0 && el('div', {}, el('h3', { textContent: h }), el('ul', {}, list.map(c => el('li', { textContent: c.text })))), text = [m.question, t.solid.length && `Checked, and I agree:\n${t.solid.map(c => { const p = c.source.passages[c.source.pick]; return `- ${c.text} (${p.title}, Wikipedia: ${p.url})`; }).join('\n')}`, t.yours.length && `My view:\n${t.yours.map(c => `- ${c.text}`).join('\n')}`, t.fog.length + t.found.length && `Not settled:\n${[...t.found, ...t.fog].map(c => `- ${c.text}`).join('\n')}`].filter(Boolean).join('\n\n');
  fill(take, el('h2', { id: 'take-h', textContent: 'What you can stand on' }), t.solid.length + t.yours.length ? null : el('p', { textContent: 'Nothing yet. Solid ground needs a source and your yes.' }), group('Solid', t.solid), group('Your view', t.yours), group('A source disagrees', t.broken), group('Source found, waiting for your yes', t.found), group('Still fog', t.fog),
    el('div', { className: 'row' }, t.solid.length + t.yours.length > 0 && button('Copy this', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; say('Copied'); } catch { b.textContent = 'Copying was blocked'; } }, { className: 'main', data: { f: 'copy' } }), el('a', { href: '/fog/', textContent: 'Ask something else' })), el('p', { className: 'note', textContent: SOURCE_NOTE }));
}
draw();
