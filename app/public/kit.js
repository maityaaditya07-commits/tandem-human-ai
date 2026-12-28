// Small pieces every room shares.
import { ROOMS } from '/rooms.js'; import { makeStore } from '/store.js';
export const $ = q => document.querySelector(q);
export function el(tag, props = {}, ...kids) {
  const { data, aria, ...rest } = props, e = Object.assign(document.createElement(tag), rest);
  for (const [k, v] of Object.entries(data || {})) if (v != null) e.dataset[k] = v;
  for (const [k, v] of Object.entries(aria || {})) if (v != null) e.setAttribute(k === 'role' ? k : `aria-${k}`, v);
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return e;
}
// Redraws a box without losing the keyboard's place: controls carry data-f, a name that survives a redraw.
export function fill(box, ...kids) {
  const f = box.contains(document.activeElement) && document.activeElement.dataset.f;
  box.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));
  if (f) { const again = [...box.querySelectorAll('[data-f]')].find(x => x.dataset.f === f && !x.disabled); again?.focus({ preventScroll: true }); }
}
export const online = !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const store = online ? makeStore(localStorage) : null;
export async function api(method, url, body, opts = {}) {
  if (store?.owns(url)) return store.call(method, url, body && JSON.parse(JSON.stringify(body)));
  let r; try { r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), ...opts }); } catch { throw Error(online ? 'This site isn’t answering. Check your internet connection.' : 'The app’s server isn’t answering. Is it still running?'); }
  if (r.status === 204) return null;
  const v = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(v.error || 'That didn’t work.'), { code: v.code, status: r.status }); return v;
}
// One switch for all movement: the person's system setting, or the "Pause motion" button.
const asked = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = { get matches() { return asked.matches || !!document.documentElement.dataset.still; } };
export function stillButton() {
  const b = el('button', { type: 'button', id: 'still' }), root = document.documentElement, show = () => { b.textContent = root.dataset.still ? 'Play motion' : 'Pause motion'; };
  b.onclick = () => { if (root.dataset.still) delete root.dataset.still; else root.dataset.still = 'yes'; try { localStorage.setItem('still', root.dataset.still || 'no'); } catch { /* storage may be off */ } show(); dispatchEvent(new Event('stillness')); }; show(); return b;
}
export function say(t) { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); } }
export const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props });
export const field = (label, input, hint) => { input.id ||= `f${Math.random().toString(36).slice(2, 8)}`; return el('div', { className: 'field' }, el('label', { htmlFor: input.id, textContent: label }), hint && el('small', { textContent: hint, id: `${input.id}-h` }), hint ? (input.setAttribute('aria-describedby', `${input.id}-h`), input) : input); };

const NAMES = { nvidia: 'Nvidia Nemotron', gemini: 'Google Gemini' };
// The bar on top of a room, and the plain truth about whether an AI is connected.
export async function frame(id) {
  const r = ROOMS.find(x => x.id === id); document.title = r.id === "tandem" ? "Tandem" : `${r.name}, Tandem`;
  document.body.prepend(el('header', { className: 'bar' }, el('a', { className: 'mark', href: '/', textContent: 'tandem', aria: { label: 'Tandem, back to the street' } }), el('span', { className: 'room', textContent: r.name }), el('span', { className: 'kept', id: 'kept' }), el('span', { className: 'link', id: 'ai' }), stillButton()));
  document.body.append(el('div', { id: 'live', className: 'sr', aria: { role: 'status' } }));
  try { const { ai } = await api('GET', '/api/health'); $('#ai').textContent = ai.ready ? NAMES[ai.provider] || ai.provider : 'No AI connected'; $('#ai').dataset.ready = ai.ready; return ai; } catch (e) { $('#ai').textContent = 'Server not answering'; return { ready: false, note: e.message }; }
}
export const noAi = (ai, still) => ai.ready ? null : el('p', { className: 'noai' }, el('b', { textContent: 'No AI is connected. ' }), still, ' ', el('a', { href: '/', textContent: online ? 'Back to the street.' : 'Connect one from the street.' }));

// Saves a room's work to the app's own database, half a second after the last change.
export function keeper(room) {
  let id = new URLSearchParams(location.search).get('id'), timer, next = null, busy = null;
  const show = t => { const k = $('#kept'); if (k) k.textContent = t; };
  async function push() {
    clearTimeout(timer); if (busy) { await busy; } if (!next) return; const w = next; next = null; show('Saving…');
    busy = (async () => { try {
      if (id) await api('PUT', `/api/work/${id}`, w); else { id = (await api('POST', '/api/work', { room, ...w })).id; history.replaceState(null, '', `?id=${id}`); }
      if (!next) show('Saved');
    } catch (e) { next ||= w; show('Not saved'); say(`Not saved. ${e.message}`); if (e.status === 404) id = null; } })(); await busy; busy = null;
  }
  addEventListener('pagehide', () => { if (!next || !id && busy) return; const w = next; next = null; (id ? api('PUT', `/api/work/${id}`, w, { keepalive: true }) : api('POST', '/api/work', { room, ...w }, { keepalive: true })).catch(() => {}); });
  return {
    async load() { if (!id) return null; try { const w = await api('GET', `/api/work/${id}`); this.made = w.made; return w.data; } catch (e) { if (e.status === 404) { id = null; history.replaceState(null, '', location.pathname); } say(e.message); return null; } },
    save(title, data) { next = { title: (title.trim().replace(/\s+/g, ' ') || 'Untitled').slice(0, 200), data }; show('Saving…'); clearTimeout(timer); timer = setTimeout(push, 500); },
    now: push, get id() { return id; },
  };
}
// Runs one slow thing at a time from a button: shows it is working, and puts any failure where the person is looking.
export async function during(btn, problem, words, job) {
  const was = btn.textContent; btn.disabled = true; btn.textContent = words; if (problem) problem.textContent = ''; say(words);
  try { return await job(); } catch (e) { if (problem) problem.textContent = e.message; else say(e.message); } finally { btn.disabled = false; btn.textContent = was; }
}
export const problem = () => el('p', { className: 'problem', aria: { role: 'alert' } });

// The result of a source check, the same in every room. `judge(status, pick)` lets the person overrule or decide.
const SAYS = { backs: 'Source found', disputes: 'A source disagrees', unsettled: 'No clear answer', none: 'No source found', unjudged: 'Passages to read' };
export function evidence(s, judge, agree = true) {
  const p = s.pick != null ? s.passages[s.pick] : null, quote = p => el('blockquote', {}, el('p', { textContent: p.text }), el('a', { href: p.url, target: '_blank', rel: 'noopener', textContent: `${p.title}, Wikipedia` }));
  const rest = s.passages.filter(x => x !== p);
  return el('div', { className: 'evidence', data: { status: s.status } }, el('p', {}, el('b', { textContent: `${SAYS[s.status]}. ` }), s.by === 'you' ? 'You read it and decided.' : s.why || ''), p && quote(p),
    judge && s.status !== 'none' && s.by !== 'you' && el('div', { className: 'row' }, p ? [agree && button(s.status === 'backs' ? 'I read it, and it does back this' : 'I read it, and I agree', () => judge(s.status, s.pick), { data: { f: 'j-ok' } }), s.status !== 'backs' && button('I read it, it does back this', () => judge('backs', s.pick), { data: { f: 'j-yes' } }), s.status === 'backs' && button('I read it, it doesn’t back this', () => judge('unsettled', s.pick), { data: { f: 'j-no' } })] : null),
    rest.length > 0 && el('details', { open: !p }, el('summary', { textContent: p ? `${rest.length} more passage${rest.length > 1 ? 's' : ''}` : 'Read these and decide' }), rest.map(x => el('div', { className: 'more' }, quote(x), judge && s.by !== 'you' && button('This one backs it', () => judge('backs', s.passages.indexOf(x)))))));
}
export const SOURCE_NOTE = 'Checking sends the line’s key words to Wikipedia.';
// Shown instead of a room's usual answer when someone may be in danger. Numbers are for India; the last link covers everywhere else.
export function helpCard(kind, onSafe, kept = false) {
  const tel = (n, t) => el('li', {}, el('a', { href: `tel:${n}`, textContent: n }), ` ${t}`), self = kind === 'self', other = kind === 'other';
  const card = el('section', { className: 'help', tabIndex: -1, aria: { labelledby: 'help-h' } }, el(kept ? 'h2' : 'h1', { id: 'help-h', textContent: self ? 'Please talk to a person now.' : other ? 'Someone may not be safe.' : 'This sounds like more than a disagreement.' }),
    el('p', { textContent: self ? 'What you wrote matters more than anything this room does. You don’t have to handle it alone tonight.' : other ? 'If this is about someone else, help them reach a person who can help. It isn’t something to settle in a plan.' : 'You don’t owe anyone a conversation that isn’t safe. So this room won’t ask you to see their side.' }),
    el('ul', {}, tel('112', 'if you’re in danger now (India)'), self ? tel('14416', 'Tele-MANAS, someone to talk to, free, any hour (India)') : [tel('181', 'Women’s helpline, any hour (India)'), tel('1098', 'Childline, for anyone under 18 (India)'), tel('14416', 'Tele-MANAS, for how this is affecting you, any hour (India)')], el('li', {}, el('a', { href: 'https://findahelpline.com', target: '_blank', rel: 'noopener', textContent: 'findahelpline.com' }), ' in other countries')),
    el('p', { textContent: kept ? 'Your page is still here.' : 'What you just wrote has not been saved.' }), onSafe && button('I’m safe. Carry on', onSafe));
  setTimeout(() => card.focus(), 0); return card;
}
