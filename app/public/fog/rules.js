// What the ground under a claim is made of. Solid needs two things: a fetched source, and the person's yes.
export const start = (question, claims) => ({ kind: 'map', question, me: null, claims: claims.map(c => ({ id: crypto.randomUUID(), sign: c.sign, text: c.claim, kind: c.kind, search: c.search, seen: false, source: null, say: null })) });
export function ground(c) {
  if (c.say === 'no') return 'left';
  if (c.kind === 'view') return c.say === 'yes' ? 'yours' : 'fog';
  if (!c.source) return 'fog'; const s = c.source.status;
  return s === 'backs' ? c.say === 'yes' ? 'solid' : 'found' : s === 'disputes' ? 'broken' : 'thin';
}
export const GROUND = { fog: 'Fog. Not checked yet', thin: 'Still fog. Checked, not settled', found: 'Source found. Waiting for your yes', solid: 'Solid. A source, and your yes', broken: 'Broken. A source disagrees', yours: 'Your view', left: 'You left this behind' };
const swap = (m, id, f) => ({ ...m, claims: m.claims.map(c => c.id === id ? { ...c, ...f(c) } : c) }), at = (m, id) => m.claims.find(c => c.id === id);
export const walk = (m, id) => ({ ...swap(m, id, () => ({ seen: true })), me: id });
export const checked = (m, id, source) => swap(m, id, () => ({ source, say: null, when: Date.now() }));
export const decide = (m, id, say) => swap(m, id, () => ({ say, when: Date.now() }));
export const judged = (m, id, status, pick) => at(m, id)?.source?.passages[pick] ? swap(m, id, c => ({ source: { ...c.source, status, pick, by: 'you', why: '' }, say: null, when: Date.now() })) : m;
export function next(m) { const i = m.claims.findIndex(c => c.id === m.me), order = [...m.claims.slice(i + 1), ...m.claims.slice(0, i + 1)]; return order.find(c => !c.seen)?.id ?? null; }
export function takeaway(m) { const of = (...g) => m.claims.filter(c => g.includes(ground(c))); return { solid: of('solid'), yours: of('yours'), found: of('found'), broken: of('broken'), fog: of('fog', 'thin'), left: of('left') }; }
