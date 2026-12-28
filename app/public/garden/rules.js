// Turns real work from the other rooms into flowers. It counts what happened. It never scores a person,
// and where a room's record doesn't say who did something, nothing is claimed.
import { paragraphs, whenWritten } from '../margin/rules.js';
export const SKILLS = [
  { id: 'words', name: 'Finding words', says: { you: 'in your own words', both: 'started by the AI, changed by you', ai: 'in the AI’s words' }, dry: 'Write one page where nobody helps until you ask.', go: '/margin/', room: 'Margin' },
  { id: 'checking', name: 'Checking', says: { you: 'where you made the call', both: '', ai: 'left to the AI’s reading' }, dry: 'Next time a source turns up, read it and answer for it yourself.', go: '/fog/', room: 'Fog Map' },
  { id: 'deciding', name: 'Deciding', says: { you: 'decided by you', both: '', ai: 'where you went with the AI' }, dry: 'Take one open question and decide it in your own words.', go: '/council/', room: 'Council' },
  { id: 'people', name: 'Talking to people', says: { you: 'where you went to the person', both: '', ai: 'worked out with the AI first' }, dry: 'Pick one person and one time.', go: '/wayback/', room: 'Way Back' },
];
export const PER_PAGE = 6; // one long page shouldn't outgrow everything else
const list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [], clip = t => typeof t === 'string' ? t.length > 90 ? `${t.slice(0, 87)}…` : t : '';
const JUDGED = ['backs', 'disputes', 'unsettled'];

const READ = {
  tandem(d, put) {
    for (const l of list(d.lines)) {
      const q = `“${clip(l.text)}”`;
      if (l.hands === 'you') put('words', 'you', `You wrote ${q}`, l); else if (l.hands === 'both') { put('words', 'both', `You changed the AI’s line to ${q}`, l); put('deciding', 'you', `You changed the AI’s line to ${q}`, l); }
      else if (l.yes?.you) { put('words', 'ai', `You kept the AI’s line ${q}`, l); put('deciding', 'ai', `You kept the AI’s line as it came: ${q}`, l); }
      if (l.stood) put('deciding', 'you', `You stood by ${q} when the AI disagreed`, { id: l.id, when: l.stood });
      if (l.yes?.you || l.source?.by === 'you') source(l.source, q, put, l); // an offer nobody accepted is nobody's checking
      calls(l, put);
    }
    for (const l of list(d.gone)) {
      if (l.by === 'ai') put('deciding', 'you', l.hands === 'both' ? 'You took out a line the AI started and you had changed' : `You took out the AI’s line “${clip(l.text)}”`, { id: l.id, when: l.out });
      if (l.source?.by === 'you') source(l.source, `“${clip(l.text)}”`, put, l); calls(l, put);
    }
  },
  fog(d, put) {
    for (const c of list(d.claims)) {
      const q = `“${clip(c.text)}”`;
      if (c.kind === 'view') { if (c.say) put('deciding', 'you', c.say === 'yes' ? `You hold the view ${q}` : `You don’t hold the view ${q}`, c); }
      else if (c.say && JUDGED.includes(c.source?.status)) put('checking', 'you', c.say === 'yes' ? `You stood on ${q}, with a source in front of you` : `You left ${q} behind`, c);
      else source(c.source, q, put, c);
    }
  },
  council(d, put) { if (typeof d.decision === 'string' && d.decision) put('deciding', 'you', `You decided: “${clip(d.decision)}”`, { id: 'decision', when: d.at }); },
  chair(d, put, carried) {
    const t = list(d.turns), who = clip(d.who), real = t.filter(x => x.by === 'them'); real.forEach((x, i) => put('people', 'you', `${who} answered: “${clip(x.text)}”`, { id: `them${i}`, when: x.when }));
    if (!real.length && !carried && t.some(x => x.by === 'ai')) put('people', 'ai', `You worked out a question for ${who} with the AI`, { id: 'asked', when: t.at(-1).when });
  },
  wayback(d, put) {
    if (typeof d.word === 'string') put('people', 'you', d.how === 'message' ? `You wrote to ${clip(d.who)}` : `You and ${clip(d.who)} talked`, { id: 'talked', when: d.done });
    if (!d.left || typeof d.opener !== 'string') return; const q = `“${clip(d.opener)}”`, o = { id: 'opener', when: d.left };
    if (!('suggested' in d)) return; // older plans didn't keep it, so there's no telling whose words these are
    const near = d.suggested ? shared(d.suggested, d.opener) : 0; if (near === 1) put('words', 'ai', `The AI gave you the first words ${q}`, o); else if (near >= 0.2) put('words', 'both', `You made the AI’s first words your own: ${q}`, o); else put('words', 'you', `You found the first words ${q}`, o);
  },
  margin(d, put) {
    paragraphs(d.text).filter(p => p.text.split(/\s+/).length > 5).slice(0, PER_PAGE).forEach((p, i) => put('words', 'you', `You wrote “${clip(p.text)}”`, { id: `p${i}`, when: whenWritten(d, p.text) }));
    for (const n of list(d.notes)) if (n.kind === 'fact') source(n.source, `“${clip(n.claim)}”`, put, n);
  },
};
const shared = (a, b) => { const bag = t => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []), x = bag(a), y = bag(b); let n = 0; for (const w of x) if (y.has(w)) n++; return a.trim() === b.trim() ? 1 : Math.min(0.99, n / Math.max(1, x.size + y.size - n)); };
function calls(l, put) { list(l.calls).forEach((c, i) => put('checking', 'you', `You read the source for “${clip(c.text)}” and made the call`, { id: `${l.id}c${i}`, when: c.when })); }
function source(s, q, put, line) { const o = { id: line.id, when: s?.when ?? line.when }; if (s && JUDGED.includes(s.status)) s.by === 'you' ? put('checking', 'you', `You read the source for ${q} and made the call`, o) : put('checking', 'ai', `The AI read the source for ${q}, and you left it there`, o); }

export function history(works) {
  const out = [], carried = new Set(works.filter(w => w.room === 'wayback' && w.data?.from && typeof w.data.word === 'string').map(w => w.data.from)); // talks that went on to a real conversation
  for (const w of works) {
    if (!Object.hasOwn(READ, w.room) || !w.data || w.data.kind === 'note') continue; const mine = [];
    const put = (skill, who, what, o) => mine.push({ id: `${w.id}:${skill}:${o.id}:${mine.length}`, skill, who, what, when: Number.isFinite(o.when) ? o.when : w.made ?? w.changed, room: w.room, work: w.id, title: w.title });
    try { READ[w.room](w.data, put, carried.has(w.id)); out.push(...mine); } catch { /* a record this version can't read claims nothing */ }
  }
  return out.map((e, i) => [e, i]).sort((a, b) => a[0].when - b[0].when || a[1] - b[1]).map(x => x[0]);
}
export const until = (events, n) => events.slice(0, n);
const LATELY = 5, WORTH = { you: 1, both: 0.5, ai: 0 };
export function grow(events, wish) {
  return SKILLS.map(s => {
    const mine = events.filter(e => e.skill === s.id), count = { you: 0, both: 0, ai: 0 }; for (const e of mine) count[e.who]++;
    const last = mine.slice(-LATELY), own = last.reduce((n, e) => n + WORTH[e.who], 0) / (last.length || 1), w = wish[s.id] || null;
    const state = w === 'hand' ? 'handed' : !mine.length ? 'seed' : w !== 'keep' || mine.length < 3 ? 'growing' : own >= 0.5 ? 'thriving' : 'thirsty';
    return { ...s, events: mine, count, lately: last, wish: w, state };
  });
}
// Cleans a set of wishes, or returns null if it isn't one.
export function wishes(v) { if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const out = {}; for (const [k, w] of Object.entries(v)) { if (!SKILLS.some(s => s.id === k) || ![null, 'keep', 'hand'].includes(w)) return null; if (w) out[k] = w; } return out; }

// What the page says. Every sentence comes from the counts.
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, wereYours = n => n === 0 ? 'none were yours alone' : `${n} ${n === 1 ? 'was' : 'were'} yours alone`;
export function status(p, now) {
  const n = p.events.length; if (!now) return n ? `${many(n, 'flower')} by then.` : 'Not planted yet.';
  if (p.wish === 'hand') return 'You’ve chosen to hand this over. That’s a fair choice.';
  if (!n) return p.wish === 'keep' ? 'You want to keep this. It’s still a seed.' : 'A seed. Nothing here yet.';
  if (p.wish !== 'keep') return 'Growing. Do you want to keep it yours?';
  if (n < 3) return 'You want to keep this. It’s too early to say how it’s going.';
  const of = w => p.lately.filter(e => e.who === w).length, all = p.lately.length, you = of('you'), both = of('both');
  if (you === all) return 'You want to keep this, and lately you’ve been doing it yourself.';
  if (both === all) return 'You want to keep this. Lately you and the AI have been doing it together.';
  return `You want to keep this. Of the last ${all}, ${wereYours(you)}${both ? ` and ${both} ${both === 1 ? 'was' : 'were'} shared` : ''}.`;
}
export function opening(events) { const n = events.length, you = events.filter(e => e.who === 'you').length, last = n === 1 ? you ? ' It was yours alone.' : '' : ` ${wereYours(you)[0].toUpperCase()}${wereYours(you).slice(1)}.`; return `${n === 1 ? '1 flower: something' : `${n} flowers, each one something`} that really happened in another room.${last}`; }
