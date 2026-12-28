import { $, el, fill, api, say, button, frame } from '/kit.js'; import * as G from '/garden/rules.js'; import { plant, room, SHOWN } from '/garden/plants.js'; import { ROOMS } from '/rooms.js';
frame('garden').then(() => $('#ai')?.remove()); // no AI has a part in this room
const day = w => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: new Date(w).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }).format(new Date(w)), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let all = [], wish = {}, at = 0, opened = new Set(), before = new Set(), sky = 150;
const beds = el('ol', { className: 'beds', aria: { label: 'The plants' } }), slider = el('input', { type: 'range', id: 'back', min: 0, step: 1 }), when = el('output', { htmlFor: 'back' });

// One save at a time. If one fails, the page goes back to what is really saved, unless a newer choice is on its way.
let saved = {}, sending = Promise.resolve(), turn = 0;
function choose(id, w) {
  wish = { ...wish, [id]: w }; const mine = wish, now = ++turn; $('#oops').textContent = ''; draw();
  sending = sending.then(async () => { if (now !== turn) return; try { saved = (await api('PUT', '/api/garden', { wishes: mine })).wishes; if (now !== turn) return; const p = G.grow(all, wish).find(p => p.id === id); say(`${p.name}. ${G.status(p, true)}`); } catch (e) { if (now !== turn) return; wish = saved; draw(); $('#oops').textContent = `Not saved. ${e.message}`; } });
}
function open(id, eid) { opened.add(id); draw(); const li = [...document.querySelectorAll('[data-event]')].find(x => x.dataset.event === eid); if (li) { li.tabIndex = -1; li.focus({ preventScroll: true }); li.scrollIntoView({ block: 'nearest' }); } }

function bed(p, i, now) {
  const c = p.count, name = `w-${p.id}`, radio = (v, t) => el('label', {}, el('input', { type: 'radio', name, checked: p.wish === v, onchange: () => choose(p.id, v), data: { f: `${name}-${v}` } }), el('span', { textContent: t }));
  const list = el('details', { open: opened.has(p.id), ontoggle: e => { e.currentTarget.open ? opened.add(p.id) : opened.delete(p.id); } }, el('summary', { data: { f: `d-${p.id}` }, textContent: `See ${p.events.length === 1 ? 'the flower' : `all ${p.events.length} flowers`}` }), el('ol', { className: 'events' }, p.events.toReversed().map(e => { const r = ROOMS.find(r => r.id === e.room); return el('li', { data: { event: e.id, who: e.who } }, el('span', { textContent: e.what }), el('a', { href: `${r.open}?id=${e.work}`, textContent: `${r.name}, ${day(e.when)}` })); })));
  return el('li', { className: 'bed', data: { state: p.state, p: p.id } }, plant(p, i, e => open(p.id, e), sky), el('div', { className: 'label' }, el('h2', { textContent: p.name }),
    p.events.length > 0 && el('ul', { className: 'tally' }, ['you', 'both', 'ai'].filter(w => c[w]).map(w => el('li', { data: { who: w } }, el('span', {}, el('b', { textContent: c[w] }), ` ${p.says[w]}`)))),
    el('p', { className: 'status', textContent: G.status(p, now) }), now && (p.state === 'thirsty' || p.state === 'seed') && el('p', { className: 'water' }, p.dry, ' ', el('a', { href: p.go, textContent: `Go to ${p.room}` })),
    now && el('fieldset', { className: 'wish' }, el('legend', { textContent: 'What do you want?' }), radio('keep', 'Keep this mine'), radio('hand', 'Hand it over'), radio(null, 'Not sure yet')),
    p.events.length > SHOWN && el('p', { className: 'small', textContent: `The plant shows your newest ${SHOWN}.` }), p.events.length > 0 && list));
}
function draw() {
  const now = at === all.length, shown = G.until(all, at), plants = G.grow(shown, now ? wish : {}); fill(beds, plants.map((p, i) => bed(p, i, now)));
  // only flowers that weren't there a moment ago open; the rest stay as they are
  for (const b of beds.querySelectorAll('.bloom, .twig')) if (!before.has(b.dataset.e)) b.classList.add('fresh'); if (!before.size) beds.querySelectorAll('.stem').forEach(x => x.classList.add('fresh')); before = new Set(shown.map(e => e.id));
  when.textContent = !at ? 'Before anything grew' : now ? 'Today' : day(shown.at(-1).when); slider.setAttribute('aria-valuetext', `${when.textContent}, ${many(at, 'flower')}`);
}
slider.oninput = () => { at = +slider.value; draw(); };
async function start(again) {
  let g; try { g = await api('GET', '/api/garden'); } catch (e) { return fill($('#main'), el('h1', { className: 'ask', textContent: 'Your garden can’t be shown.' }), el('p', { className: 'problem', textContent: e.message }), button('Try again', () => start(true), { data: { f: 'again' } })), say(e.message); }
  all = g.events; wish = saved = g.wishes; at = all.length; sky = room(G.grow(all, {}).map(p => p.events.length)); slider.max = all.length; slider.value = at;
  fill($('#main'), el('h1', { className: 'ask', tabIndex: -1, textContent: all.length ? 'This is what you’ve been growing.' : 'Four seeds, waiting.' }),
    el('p', { className: 'lede', textContent: all.length ? G.opening(all) : 'Nothing grows here by itself. Do something in another room, then come back.' }),
    all.length > 0 && el('ul', { className: 'key', aria: { label: 'What the colours mean' } }, [['you', 'Yellow: you did it'], ['both', 'Green: you both did'], ['ai', 'Blue: it was left to the AI']].map(([w, t]) => el('li', { data: { who: w }, textContent: t }))),
    all.length > 1 && el('div', { className: 'time' }, el('label', { htmlFor: 'back', textContent: 'Go back in time' }), slider, when), el('p', { id: 'oops', className: 'problem', aria: { role: 'alert' } }), beds,
    el('div', { className: 'honest' }, el('h2', { textContent: 'How this is counted' }), el('p', { textContent: 'No AI looks at your garden. The app counts what your saved work shows, and claims nothing it can’t see. It can’t tell if words in Margin were pasted in. If you delete a piece of work, its flowers go too.' }), g.capped && el('p', { textContent: 'You have a lot of work saved. Only the newest 500 pieces are counted here.' }))); draw(); if (again) $('h1').focus();
}
start(false);
