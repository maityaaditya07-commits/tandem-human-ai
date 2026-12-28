import { $, el, fill, api, say, button, frame, noAi, keeper, problem, helpCard, evidence } from '/kit.js'; import * as M from '/margin/rules.js';
const ai = await frame('margin'), kept = keeper('margin'), phone = matchMedia('(max-width: 900px)'); const was = await kept.load(); let s = was || M.start(), busy = false, quiet;
// a page from before dates were kept: its paragraphs are as old as the page
if (was && !was.dates && kept.made) { const t = kept.made; s = { ...M.dated(s) }; s.dates = s.dates.map(d => ({ ...d, when: t })); }
const NAME = { question: 'A question', unclear: 'Where a reader may get lost', counter: 'Someone might disagree', fact: 'Looked up' };
const page = el('textarea', { id: 'page', className: 'page', value: s.text, maxLength: 60000, spellcheck: true, placeholder: 'Start writing. Nothing will interrupt you.' }), mirror = el('div', { className: 'page mirror', aria: { hidden: 'true' } }), here = el('span', { className: 'here', aria: { hidden: 'true' } }), notes = el('ol', { className: 'notes', aria: { label: 'Notes in the margin' } }), gone = el('div', { className: 'gone' }), bad = problem(), help = el('div'), count = el('p', { className: 'count' }), told = el('p', { className: 'told' });
const save = () => kept.save(M.paragraphs(s.text)[0]?.text || 'A page', s);

// A hidden copy of the page, laid out the same way, tells us how far down each paragraph sits.
function tops() { const ps = M.paragraphs(s.text), spans = []; let at = 0; mirror.replaceChildren(); for (const p of ps) { mirror.append(s.text.slice(at, p.start)); const e = el('span', { textContent: s.text.slice(p.start, p.end) }); spans.push(e); mirror.append(e); at = p.end; } mirror.append(`${s.text.slice(at)}\u200b`); page.style.height = `${Math.max(mirror.offsetHeight, innerHeight * 0.55)}px`; const base = mirror.getBoundingClientRect().top; return spans.map(e => { const r = e.getBoundingClientRect(); return { top: r.top - base, height: r.height }; }); }
function place() {
  const t = tops(), cur = M.paragraph(s.text, page.selectionStart), i = cur ? M.paragraphs(s.text).findIndex(p => p.start === cur.start) : -1; here.hidden = i < 0; if (i >= 0) { here.style.top = `${t[i].top}px`; here.style.height = `${t[i].height}px`; }
  let floor = 0; const list = [...notes.children].map(li => [li, t[+li.dataset.at]?.top ?? 0]).sort((a, b) => a[1] - b[1]); for (const [li, top] of list) { if (phone.matches) { li.style.top = ''; continue; } const y = Math.max(top, floor); li.style.top = `${y}px`; floor = y + li.offsetHeight + 14; } notes.style.minHeight = phone.matches ? '' : `${floor}px`;
}
function draw() {
  const all = M.placed(s), card = n => el('li', { className: 'note', data: { at: n.at, state: n.state } }, el('b', { textContent: NAME[n.kind] }), n.state !== 'here' && el('p', { className: 'was', textContent: n.state === 'changed' ? 'You’ve changed this paragraph since.' : `About words you’ve taken out: “${n.about.slice(0, 60)}${n.about.length > 60 ? '…' : ''}”` }), phone.matches && n.state === 'here' && el('p', { className: 'was', textContent: `On “${n.about.slice(0, 50)}${n.about.length > 50 ? '…' : ''}”` }), n.claim && el('p', { textContent: `“${n.claim}”` }), n.text && el('p', { className: 'pencil', textContent: n.text }), n.source && evidence(n.source, (status, pick) => set(M.change(s, n.id, n => ({ source: { ...n.source, status, pick, by: 'you', why: '' }, when: Date.now() })), 'Your reading counts.')), button('Rub out', () => { set(M.dismiss(s, n.id), 'Note rubbed out'); page.focus(); }, { className: 'rub', data: { f: `rub-${n.id}` } }));
  fill(notes, all.filter(n => n.at !== null).sort((a, b) => a.at - b.at).map(card)); const lost = all.filter(n => n.at === null); fill(gone, lost.length > 0 && [el('h2', { textContent: 'Notes without a place' }), el('ol', {}, lost.map(card))]); words(); place();
}
const words = () => { const n = (s.text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length; count.textContent = `${n} word${n === 1 ? '' : 's'} on this page. The AI can’t add any.`; };
function set(next, note) { s = next; save(); draw(); if (note) say(note); }

async function invite(kind) {
  if (busy) return; const pos = page.selectionStart, p = M.paragraph(s.text, pos); bad.textContent = ''; help.replaceChildren(); if (!p) { bad.textContent = 'Write something first.'; return page.focus(); } if (kind !== 'fact' && p.text.length > 3000) { bad.textContent = 'That paragraph is very long. Split it, then ask.'; return; }
  const picked = s.text.slice(page.selectionStart, page.selectionEnd).trim(), claim = (picked.length >= 3 ? picked : M.sentence(s.text, pos)).slice(0, 500); busy = true; tools.dataset.busy = 'yes'; told.textContent = kind === 'fact' ? 'Looking it up…' : 'Reading this one paragraph…'; say(told.textContent);
  try {
    if (kind === 'fact') { const source = await api('POST', '/api/check', { claim }); set(M.note(s, kind, p, { claim, source }), 'A note is in the margin.'); }
    else { const r = await api('POST', '/api/margin/note', M.toSend(kind, p)); if (r.unsafe) help.replaceChildren(helpCard(r.unsafe, null, true)); else set(M.note(s, kind, p, r), `Note: ${r.note}`); }
  } catch (e) { bad.textContent = e.message; } busy = false; delete tools.dataset.busy; hint();
}
const hint = () => { told.textContent = ai.ready ? 'Only the marked paragraph goes to the AI, and only when you ask. “Look it up” sends key words to Wikipedia.' : '“Look it up” sends key words to Wikipedia. Nothing else leaves this page.'; };
const tool = (t, k) => button(t, () => invite(k), { disabled: k !== 'fact' && !ai.ready, onmousedown: e => e.preventDefault() }); // keeps the cursor where it was
const tools = el('div', { className: 'tools', aria: { role: 'group', label: 'Invite a note on the marked paragraph' } }, el('b', { textContent: 'Invite a note' }), tool('Ask me something', 'question'), tool('Where would you get lost?', 'unclear'), tool('Who’d disagree?', 'counter'), tool('Look it up', 'fact'));
const copy = button('Copy the page', async () => { try { await navigator.clipboard.writeText(s.text); copy.textContent = 'Copied'; say('Copied'); setTimeout(() => { copy.textContent = 'Copy the page'; }, 1500); } catch { copy.textContent = 'Copying was blocked'; } });

page.oninput = () => { s = { ...s, text: page.value }; save(); words(); document.body.classList.add('writing'); clearTimeout(quiet); quiet = setTimeout(() => { document.body.classList.remove('writing'); s = M.dated(s); save(); draw(); }, 1400); place(); };
document.addEventListener('selectionchange', () => { if (document.activeElement === page) place(); });
fill($('#main'), el('h1', { className: 'sr', textContent: 'Margin' }), noAi(ai, 'You can write, and look things up on Wikipedia.'), el('div', { className: 'desk' }, el('div', { className: 'paper' }, el('label', { className: 'sr', htmlFor: 'page', textContent: 'Your page' }), here, page, mirror), notes), gone, help, el('div', { className: 'dock' }, tools, bad, told), el('div', { className: 'foot' }, count, copy, el('a', { href: '/margin/', textContent: 'Start a new page' })));
hint(); draw(); new ResizeObserver(() => place()).observe($('.desk')); phone.addEventListener('change', draw); document.fonts?.ready.then(place); page.focus(); page.setSelectionRange(s.text.length, s.text.length); place();
