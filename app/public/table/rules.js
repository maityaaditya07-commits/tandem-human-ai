// One plan, several people. A wish belongs to its owner: only they can say a line meets it, and only they can say yes.
export const WISHES = 3, LINES = 8;
const id = () => crypto.randomUUID(), tidy = t => String(t ?? '').trim().replace(/\s+/g, ' ');
export const names = (l, and = 'and') => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${and} ${l.at(-1)}`;
export const person = (s, p) => s.people.find(x => x.id === p), wishesOf = (s, p) => s.wishes.filter(w => w.who === p);

// The order of speaking is drawn by lot, so the person holding the laptop doesn't always go first.
export function start(topic, people, chance = Math.random) {
  const list = people.map(p => ({ id: id(), name: tidy(p.name), here: !!p.here })), keys = new Set(list.map(p => p.name.toLowerCase()));
  if (list.length < 2 || list.length > 8 || keys.size !== list.length || keys.has('')) throw Error('A table needs two to eight people with different names.');
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return { kind: 'table', topic, people: list, wishes: [], passed: [], open: false, lines: [], left: [], answers: {} };
}
export function seat(s, p) { const w = wishesOf(s, p); return w.length ? w.some(x => !x.told) ? 'spoken' : 'told' : s.passed.includes(p) ? 'passed' : 'silent'; }
export const waiting = s => s.people.filter(p => p.here && ['silent', 'told'].includes(seat(s, p.id)));
export const canOpen = s => !waiting(s).length && s.wishes.length > 0;
export const open = s => canOpen(s) && !s.open ? { ...s, open: true } : s;

function replace(s, p, list, told) {
  const kept = [], wishes = list.map(w => ({ text: tidy(w.text), must: !!w.must })).filter(w => w.text).slice(0, WISHES).map(w => { const old = wishesOf(s, p).find(o => o.text === w.text && o.must === w.must && !!o.told === told && !kept.includes(o.id)); if (old) { kept.push(old.id); return old; } return { id: id(), who: p, ...w, told }; });
  const before = wishesOf(s, p); if (kept.length === wishes.length && wishes.length === before.length && (wishes.length || told || s.passed.includes(p))) return s; // nothing changed
  const all = [...s.wishes.filter(w => w.who !== p), ...wishes], has = new Set(all.map(w => w.id));
  return { ...s, wishes: all, passed: [...s.passed.filter(x => x !== p), ...(wishes.length || told ? [] : [p])], lines: s.lines.map(l => ({ ...l, serves: l.serves.filter(x => has.has(x.wish)) })), left: s.left.filter(x => has.has(x.wish)), answers: {} };
}
export const speak = (s, p, list) => person(s, p)?.here ? replace(s, p, list, false) : s;
export const tell = (s, p, list) => person(s, p) && !person(s, p).here ? replace(s, p, list, true) : s;
export const arrive = (s, p) => ({ ...s, people: s.people.map(x => x.id === p ? { ...x, here: true } : x), answers: {} });

const links = (s, ids) => [...new Set(ids)].filter(w => s.wishes.some(x => x.id === w)).map(wish => ({ wish, ok: null }));
const taken = s => { const met = new Set(s.lines.flatMap(l => l.serves.filter(x => x.ok !== false).map(x => x.wish))); return { ...s, left: s.left.filter(x => !met.has(x.wish)) }; };
export const addLine = (s, l) => s.lines.length >= LINES || !tidy(l.text) ? s : taken({ ...s, lines: [...s.lines, { id: id(), by: l.by, text: tidy(l.text), serves: links(s, l.serves) }], answers: {} });
export function editLine(s, line, text, ids) {
  const l = s.lines.find(x => x.id === line), t = tidy(text); if (!l || !t) return s; const next = links(s, ids), same = t === l.text, live = l.serves.filter(x => x.ok !== false); if (same && next.length === live.length && next.every(x => live.some(o => o.wish === x.wish))) return s;
  return taken({ ...s, lines: s.lines.map(x => x.id !== line ? x : { ...x, text: t, by: !same && x.by === 'ai' ? 'both' : x.by, serves: next.map(n => same ? live.find(o => o.wish === n.wish) || n : n) }), answers: {} });
}
export const dropLine = (s, line) => ({ ...s, lines: s.lines.filter(l => l.id !== line), answers: {} });
export const draft = (s, r) => ({ ...s, left: r.left, lines: r.lines.slice(0, LINES).map(l => ({ id: id(), by: 'ai', text: tidy(l.text), serves: links(s, l.serves) })), answers: {} });

export const claims = (s, p) => s.lines.flatMap(l => l.serves.filter(x => s.wishes.find(w => w.id === x.wish)?.who === p).map(x => ({ line: l.id, wish: x.wish, ok: x.ok })));
export function answer(s, p, { ok, yes, why }) {
  if (!person(s, p)?.here || !s.open) return s; const mine = new Set(wishesOf(s, p).map(w => w.id));
  return { ...s, lines: s.lines.map(l => ({ ...l, serves: l.serves.map(x => mine.has(x.wish) && typeof ok[`${l.id}:${x.wish}`] === 'boolean' ? { ...x, ok: ok[`${l.id}:${x.wish}`] } : x) })), answers: { ...s.answers, [p]: { yes: !!yes, why: yes ? '' : tidy(why) } } };
}
// How much of the plan carries this person's wishes: lines that claim to, lines they confirmed, and what is still missing.
export function share(s, p) {
  const mine = wishesOf(s, p), on = l => l.serves.filter(x => mine.some(w => w.id === x.wish)), live = l => on(l).some(x => x.ok !== false);
  return { lines: s.lines.filter(live).length, sure: s.lines.filter(l => on(l).some(x => x.ok === true)).length, unmet: mine.filter(w => !s.lines.some(l => l.serves.some(x => x.wish === w.id && x.ok !== false))) };
}
export const settled = s => s.open && s.lines.length > 0 && s.people.every(p => p.here && ['spoken', 'passed'].includes(seat(s, p.id)) && s.answers[p.id]?.yes);

// The one sentence at the top. It always speaks for whoever has been heard least.
export function voice(s) {
  const by = f => names(s.people.filter(f).map(p => p.name)), n = f => s.people.filter(f).length, st = p => seat(s, p.id);
  if (settled(s)) { // agreement can hide a sacrifice, so say what was given up
    const gave = s.people.filter(p => wishesOf(s, p.id).length && !share(s, p.id).lines).map(p => p.name), need = s.people.flatMap(p => gave.includes(p.name) ? [] : share(s, p.id).unmet.filter(w => w.must).map(w => `${p.name} gave up something they needed: ${w.text}`));
    return gave.length || need.length ? `Everyone said yes${gave.length ? `, but nothing ${names(gave, 'or')} asked for is in the plan` : ''}.${need.map(x => ` ${x}.`).join('')}` : 'Everyone had their say, and everyone said yes.';
  }
  const silent = p => st(p) === 'silent', told = p => st(p) === 'told', empty = p => wishesOf(s, p.id).length && !share(s, p.id).lines;
  if (n(silent)) return `${by(silent)} ${n(silent) > 1 ? 'haven’t' : 'hasn’t'} been heard.`;
  if (!s.lines.length) return n(told) ? `${by(told)} ${n(told) > 1 ? 'haven’t' : 'hasn’t'} spoken yet. The table only has what others said for them.` : 'Everyone has been heard. There’s no plan yet.';
  const unseen = p => told(p) && empty(p), shut = p => !told(p) && empty(p);
  if (n(unseen)) return `${by(unseen)} ${n(unseen) > 1 ? 'haven’t' : 'hasn’t'} spoken, and nothing others said for them is in the plan.`;
  if (n(shut)) return `Nothing ${names(s.people.filter(shut).map(p => p.name), 'or')} asked for is in the plan.`;
  for (const p of s.people) { const w = share(s, p.id).unmet.find(w => w.must); if (w) return `${p.name} ${w.told ? 'is said to need' : 'needs'} this, and it isn’t in the plan: ${w.text}`; }
  if (n(told)) return `${by(told)} ${n(told) > 1 ? 'haven’t' : 'hasn’t'} spoken yet. The table only has what others said for them.`;
  const no = s.people.find(p => s.answers[p.id] && !s.answers[p.id].yes); if (no) return `${no.name} said not yet${s.answers[no.id].why ? `: ${s.answers[no.id].why}` : '.'}`;
  const wait = p => !s.answers[p.id]; return n(wait) ? `Waiting for a yes from ${by(wait)}.` : '';
}
export function text(s) {
  const for_ = l => [...new Set(l.serves.filter(x => x.ok !== false).map(x => { const w = s.wishes.find(w => w.id === x.wish); return `${person(s, w.who).name}${w.told ? ', second-hand' : ''}`; }))].join('; '), end = voice(s);
  return [s.topic, s.lines.map((l, i) => `${i + 1}. ${l.text}${for_(l) ? ` (for ${for_(l)})` : ''}`).join('\n'), settled(s) ? /^Everyone had/.test(end) ? 'Agreed by everyone.' : `Agreed by everyone. ${end}` : `Not agreed yet. ${end}`].join('\n\n');
}
// What may leave the table for the AI: wishes and lines, with everyone's name taken out.
export function outgoing(s) {
  const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), any = new RegExp(`(?<![\\p{L}\\p{N}])(${s.people.map(p => esc(p.name)).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}\\p{N}])`, 'gu'), hide = t => t.replace(any, 'someone');
  return { topic: hide(s.topic), wishes: s.wishes.map(w => ({ id: w.id, who: w.who, text: hide(w.text), must: w.must })), lines: s.lines.map(l => hide(l.text)) };
}
