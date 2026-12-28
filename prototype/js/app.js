// Wires the engine to the page: listen, act, draw, and put the keyboard back where it was.
import { start, act, who, plan, messageWho } from './engine.js';
import { screen, topBar, memoryPanel, notesHtml } from './view.js';
import { memory } from './memory.js';
import { animate, clock } from './motion.js';
import { pose, bikeSvg } from './bike.js';
import { WHO, START } from './content.js';
import { makeStage } from './film.js';

const $ = s => document.querySelector(s);
let store; try { store = window.localStorage; } catch { store = undefined; }
const mem = memory(store);
let state = null;
const fresh = () => ({ page: 'start', ride: null, gear: 'ride', open: null, editing: null, drafts: {}, hint: false, copied: false, offer: null, remembered: mem.gear(), saved: null, angle: 0.7, still: stage?.still() ?? false });
let stage, ui = fresh();
stage = makeStage();

/* ---------- drawing ---------- */
const inkMap = () => new Map([...document.querySelectorAll('#stage [data-id][data-who]')].map(e => [e.dataset.id, `${e.dataset.who}/${e.dataset.sure || ''}`]));
function draw({ focus, still } = {}) {
  const was = inkMap(), key = focus ?? document.activeElement?.dataset?.key;
  $('#top').innerHTML = topBar(state, ui);
  $('#stage').innerHTML = screen(state, ui);
  const end = ui.page === 'ride' && ['done', 'leave'].includes(state.step) ? state.step : null;
  stage.show(ui.page, { end, gear: end === 'leave' ? 'alone' : state?.gear || ui.gear, night: ui.page !== 'start' && (ui.ride || state?.ride) === 'chair' && end !== 'leave' });
  $('[data-film-resume]').innerHTML = ui.page === 'start' && ui.saved ? `<button type="button" data-key="ui-resume" data-do="ui-resume">${START.resume}</button>` : '';
  document.body.dataset.page = ui.page === 'ride' ? (['done', 'leave'].includes(state.step) ? 'end' : 'ride') : ui.page;
  if (key) { refocus(key); if (document.activeElement === document.body) ($('.dock button') || $(ui.page === 'start' ? '#film h1' : '#stage h1'))?.focus({ preventScroll: true }); }
  if (!still) for (const el of document.querySelectorAll('#stage [data-id][data-who]')) {
    const before = was.get(el.dataset.id), after = `${el.dataset.who}/${el.dataset.sure || ''}`;
    if (before !== undefined && before !== after && el.dataset.who === 'both') { const r = el.getBoundingClientRect(); stage.burst(r.left + r.width / 2, r.top + Math.min(r.height, 160) / 2, 'both', 1.7); }
    if (before !== undefined && before !== after) lay(el, before.split('/')[0]);
  }
}
function refocus(key) {
  const el = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
  if (el) el.focus({ preventScroll: true });
}
// Keep what was just opened clear of the dock that sits over the bottom of the page.
function reveal(el) {
  const dock = $('.dock'); if (!el) return;
  const floor = dock && getComputedStyle(dock).position === 'sticky' ? dock.getBoundingClientRect().top : innerHeight, r = el.getBoundingClientRect();
  const over = r.bottom + 8 - floor;
  if (over > 0) scrollBy(0, Math.min(over, r.top - 12));
}
const toHeading = () => { scrollTo(0, 0); (ui.page === 'start' ? $('#film h1') : $('#stage h1'))?.focus({ preventScroll: true }); };
// Lay down whichever ink is new, like a second pass through the press.
function lay(el, before) {
  const had = { you: before === 'you' || before === 'both', ai: before === 'ai' || before === 'both' };
  const has = { you: el.dataset.who !== 'ai', ai: el.dataset.who !== 'you' };
  for (const w of ['you', 'ai']) if (has[w] && (!had[w] || had.you === has.you && had.ai === has.ai)) for (const i of el.querySelectorAll(`:scope > .ink.${w}, :scope > .slab > .ink.${w}`))
    animate(520, p => { i.style.clipPath = p < 1 ? `inset(-12% ${100 - p * 112}% -12% -12%)` : ''; });
}
// Change whose ink a box is in while someone is typing in it, without re-drawing the box.
function recolour(id, w, live) {
  const slab = $(`[data-id="${id}"]`), old = slab.dataset.who; if (old === w) return;
  slab.dataset.who = w; slab.querySelector(`[data-live="${live}"]`).textContent = WHO[w]; lay(slab, old);
}
let turn = 0;
function pedal(turns = 1.5, ms = 1100) {
  stage.kick(turns * 460);
  const id = ++turn, from = ui.angle, to = from + turns * Math.PI * 2;
  animate(ms, p => {
    if (id !== turn) return;
    ui.angle = from + (to - from) * p;
    for (const b of document.querySelectorAll('.dock [data-bike], .poster [data-bike], .leave [data-bike]')) b.querySelector('svg').innerHTML = new DOMParser().parseFromString(bikeSvg(pose(ui.angle, b.dataset.bike)).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'), 'image/svg+xml').documentElement.innerHTML;
  });
}
function arrive() {
  const p = $('.poster');
  if (p) {
    animate(900, t => { p.querySelector('.sheet.ai').style.transform = t < 1 ? `translateX(${-100 * (1 - t)}%)` : ''; });
    animate(900, t => { p.querySelector('.sheet.you').style.transform = t < 1 ? `translateX(${100 * (1 - t)}%)` : ''; });
    animate(350, t => { p.querySelector('h1').style.opacity = t < 1 ? t : ''; }, 800);
  }
  const b = $('.poster .bike, .leave .bike');
  if (b) { animate(1500, t => { b.style.translate = t < 1 ? `${-60 * (1 - t)}% 0` : ''; }, 100); pedal(2.5, 1600); }
}
const say = () => { $('#live').textContent = state?.say?.join(' ') || ''; };

// Everything on a new step swings in, one after another.
function enter() {
  document.querySelectorAll('#stage :is(.block, .gear-card, .deal-side, .check, .claim-form, .guess, .hope, .letter, .record li, .leave h1)').forEach((e, i) => {
    const turn = i % 2 ? 7 : -7; animate(620, p => { const b = 1 - p; e.style.transform = p < 1 ? `translate3d(${turn * 5 * b}px, ${90 * b}px, 0) rotate(${turn * b}deg) scale(${1 - 0.14 * b})` : ''; e.style.opacity = p < 1 ? Math.min(1, p * 1.6) : ''; }, i * 65);
  });
}
/* ---------- acting ---------- */
// Words still in a box are the person's words. Before the AI acts on that step, put them on the page first.
function handIn(action) {
  const d = ui.drafts, takes = action.do === 'tell' || action.do === 'gear';
  if (!takes || state.ride !== 'essay') return;
  if (state.step === 'claim' && d['new-claim']?.trim() && (action.do === 'tell' || action.gear === 'carry')) { state = act(state, { do: 'claim', text: d['new-claim'] }); delete d['new-claim']; return action.do === 'tell'; }
  if (state.step === 'counter' && d.object?.trim() && !state.counter.shown && action.gear !== 'coach') { state = act(state, { do: 'object', text: d.object }); delete d.object; }
}
function perform(action, { focus } = {}) {
  if (handIn(action)) { Object.assign(ui, { open: null, editing: null }); draw(); toHeading(); pedal(); return say(); }
  const before = state, next = act(state, action);
  const moved = next.step !== before.step;
  state = next;
  if (moved) Object.assign(ui, { open: null, editing: null, hint: false, copied: false });
  if (action.do === 'claim') delete ui.drafts['new-claim']; if (action.do === 'object') delete ui.drafts.object;
  if (['reword', 'reclaim'].includes(action.do)) delete ui.drafts[`edit-${action.id || 'claim'}`];
  if (['choose', 'yes', 'reword', 'restore', 'reclaim'].includes(action.do)) { ui.editing = null; if (action.do !== 'restore') ui.open = null; focus ??= `block-${action.id || 'claim'}`; }
  if (['widen', 'stand'].includes(action.do)) focus ??= 'block-claim';
  if (action.do === 'idea') focus ??= 'ask';
  if (action.do === 'accept') focus ??= 'type';
  if (action.do === 'gear') ui.gear = action.gear;
  draw({ focus });
  if (moved) enter();
  if (moved) { if (!focus) toHeading(); reveal($('.counter .options')); if (['done', 'leave'].includes(state.step)) arrive(); }
  if (state !== before) { pedal(); say(); }
}
async function copy() {
  const copied = state, text = state.ride === 'essay' ? plan(state) : state.message.text;
  try { await navigator.clipboard.writeText(text); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  if (state !== copied) return; // they have already moved on
  ui.copied = true; draw({ focus: 'ui-copy', still: true });
  $('#live').textContent = document.querySelector('[data-key="ui-copy"]').textContent;
}
const local = {
  home() { const keep = state ? { state, ui: { ...ui, saved: null } } : ui.saved; ui = fresh(); ui.saved = keep; state = null; draw(); toHeading(); arrive(); },
  resume() { const k = ui.saved; ui = { ...k.ui, remembered: mem.gear() }; state = k.state; draw({ still: true }); toHeading(); say(); },
  ride({ id }) { ui.ride = id; ui.page = 'gears'; ui.gear = id === 'essay' && ui.remembered || 'ride'; draw(); toHeading(); enter(); },
  still() { ui.still = stage.still(!ui.still); draw({ focus: 'ui-still', still: true }); },
  start() { ui.page = 'ride'; ui.saved = null; state = start(ui.ride, ui.gear); draw({ still: true }); toHeading(); enter(); pedal(2, 1300); say(); },
  open({ id }) { ui.open = ui.open === id ? null : id; ui.editing = null; if (ui.open) { state = act(state, { do: 'open', id }); say(); } draw(); reveal($('.check')); },
  edit({ id }) { ui.editing = id; draw({ focus: `edit-${id}` }); const t = document.activeElement; t.select?.(); reveal(t.form); },
  cancel({ id }) { ui.editing = null; delete ui.drafts[`edit-${id}`]; draw({ focus: `block-${id}` }); },
  hint() { ui.hint = true; draw({ focus: 'object' }); },
  copy,
  remember() { if (mem.remember(state.gear)) { ui.remembered = mem.gear(); ui.offer = 'kept'; } else ui.offer = 'gone'; draw({ focus: 'ui-memory' }); },
  decline() { ui.offer = 'gone'; draw({ focus: 'ui-copy' }); },
  memory() { panel(); $('#memory').showModal(); },
  forget() { mem.forget(); ui.remembered = null; if (ui.offer === 'kept') { ui.offer = 'dropped'; draw({ still: true }); } panel(); refocus('ui-close-memory'); },
  'close-memory'() { $('#memory').close(); },
};
function panel() { ui.remembered = mem.gear(); $('#memory').innerHTML = memoryPanel(ui); }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-do]');
  if (!el || el.matches('input')) return;
  e.preventDefault();
  const { do: name, ...rest } = el.dataset;
  if (name.startsWith('ui-')) local[name.slice(3)]?.(rest); else perform({ do: name, ...rest });
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.matches('input[type=radio][data-do]')) return;
  if (el.dataset.do === 'ui-pick') { ui.gear = el.value; draw(); }
  else if (el.dataset.do === 'ui-change') { mem.remember(el.value); panel(); refocus(`mem-${el.value}`); }
  else perform({ do: el.dataset.do, id: el.dataset.id, value: el.value }, { focus: el.dataset.key });
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, id = f.dataset.form, text = f.querySelector('textarea').value;
  if (id === 'new-claim') perform({ do: 'claim', text });
  else if (id === 'object') perform({ do: 'object', text });
  else if (id === 'ask') perform({ do: 'next' });
  else perform(id === 'claim' ? { do: 'reclaim', text } : { do: 'reword', id, text });
});
document.addEventListener('input', e => {
  const f = e.target.dataset?.field; if (!f) return;
  const text = e.target.value;
  if (f === 'ask') { state = act(state, { do: 'ask', text }); recolour('question', state.asker, 'asker'); }
  else if (f === 'type') {
    const before = state; state = act(state, { do: 'type', text });
    recolour('message', messageWho(state.message), 'who');
    const h = notesHtml(state.notes), box = $('[data-live="notes"]'); if (box.innerHTML !== h) box.innerHTML = h;
    if (before.say !== state.say && before.say.join() !== state.say.join()) { $('.dock .say').replaceChildren(...state.say.map(t => Object.assign(document.createElement('p'), { textContent: t }))); say(); }
  } else ui.drafts[f] = text;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && ['new-claim', 'object', 'ask'].includes(e.target.dataset?.field)) { e.preventDefault(); e.target.form.requestSubmit(); }
  if (e.key === 'Escape' && ui.editing) local.cancel({ id: ui.editing });
});
window.tandemClock = clock; window.tandemStage = stage;
draw(); arrive();
