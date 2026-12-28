// The rules of the page. Every function takes a piece and returns a new one; nothing here touches the screen.
const id = () => crypto.randomUUID(), WHO = { you: 'You', ai: 'The AI' };
const clip = t => t.length > 70 ? `${t.slice(0, 67)}…` : t;
const log = (s, who, what) => ({ ...s, trail: [...s.trail, { who, what, at: Date.now() }].slice(-300) });
const swap = (s, i, f) => ({ ...s, lines: s.lines.map(l => l.id === i ? { ...l, ...f(l) } : l) });
const at = (s, i) => s.lines.find(l => l.id === i);

export const colour = l => l.yes.you && l.yes.ai ? 'both' : l.yes.you ? 'you' : 'ai';
export const start = ({ topic, think }) => add({ kind: 'piece', topic, lines: [], gone: [], trail: [] }, { by: 'you', text: think });
export function add(s, { by, text, factual = false, search = '' }) {
  const l = { id: id(), by, hands: by, text, first: text, stood: null, calls: [], factual: factual || /\d/.test(text), search, yes: { you: by === 'you', ai: by === 'ai' }, view: null, source: null, when: Date.now() };
  return log({ ...s, lines: [...s.lines, l] }, by, `${by === 'you' ? 'wrote' : 'offered'} “${clip(text)}”`);
}
export const keep = (s, i) => at(s, i) ? log(swap(s, i, l => ({ yes: { ...l.yes, you: true }, when: Date.now() })), 'you', `said yes to “${clip(at(s, i).text)}”`) : s;
// `about` is the wording the AI was shown. If the line has changed since, its answer no longer counts.
export function view(s, i, v, about) {
  const l = at(s, i); if (!l || about !== undefined && about !== l.text) return s;
  return log(swap(s, i, l => ({ yes: { ...l.yes, ai: v.yes }, view: v, stood: null })), 'ai', `${v.yes ? 'said yes to' : 'didn’t agree with'} “${clip(l.text)}”${v.yes ? '' : `: ${v.why}`}`);
}
// The AI disagreed, and the person said so out loud: I'm keeping it. It stays yellow, because it isn't agreed.
export const stand = (s, i) => at(s, i)?.view?.yes === false ? log(swap(s, i, () => ({ stood: Date.now() })), 'you', `stood by “${clip(at(s, i).text)}”`) : s;
export function edit(s, i, text) {
  const l = at(s, i); if (!l || l.text === text) return s;
  const same = l.by === 'ai' && text === l.first; // back to the AI's exact words, so it is the AI's line again
  return log(swap(s, i, l => ({ text, factual: l.factual || /\d/.test(text), search: '', hands: same ? 'ai' : l.by === 'you' ? 'you' : 'both', yes: { you: true, ai: same }, view: null, stood: null, source: null, calls: l.source?.by === 'you' ? [...(l.calls || []), { text: l.text, when: l.source.when }] : l.calls || [], when: Date.now() })), 'you', `changed “${clip(l.text)}” to “${clip(text)}”`);
}
const FOUND = { backs: 'found a source for', disputes: 'found a source against', unsettled: 'found nothing that settles', none: 'found no source for', unjudged: 'fetched passages about' };
export function sourced(s, i, r, about) {
  const l = at(s, i); if (!l || about !== undefined && about !== l.text) return s;
  return log(swap(s, i, () => ({ source: { ...r, when: Date.now() } })), 'ai', `${FOUND[r.status]} “${clip(l.text)}”`);
}
// The person read the passages and made the call themselves.
export const judged = (s, i, status, pick) => at(s, i)?.source ? log(swap(s, i, l => ({ source: { ...l.source, status, pick, by: 'you', why: '', when: Date.now() } })), 'you', `read the source and decided it ${status === 'backs' ? 'backs' : 'doesn’t back'} “${clip(at(s, i).text)}”`) : s;
export function drop(s, i, why = '') {
  const l = at(s, i); if (!l) return s;
  return log({ ...s, lines: s.lines.filter(x => x.id !== i), gone: [...s.gone, { ...l, at: s.lines.indexOf(l), out: Date.now() }].slice(-50) }, 'you', `took out “${clip(l.text)}”${why ? `: ${why}` : ''}`);
}
export function restore(s, i) {
  const g = s.gone.find(x => x.id === i); if (!g) return s; const { at: n, out, ...l } = g, lines = [...s.lines]; lines.splice(n, 0, l);
  return log({ ...s, lines, gone: s.gone.filter(x => x.id !== i) }, 'you', `put back “${clip(l.text)}”`);
}
export function move(s, i, by) {
  const n = s.lines.findIndex(l => l.id === i), to = n + by; if (n < 0 || to < 0 || to >= s.lines.length) return s;
  const lines = [...s.lines]; [lines[n], lines[to]] = [lines[to], lines[n]]; return { ...s, lines };
}
export function finished(s) {
  const done = s.lines.filter(l => colour(l) === 'both'), n = h => done.filter(l => l.hands === h).length, lines = c => `${c} line${c === 1 ? '' : 's'}`;
  const parts = [[n('you'), 'you wrote'], [n('ai'), 'the AI wrote'], [n('both'), 'the AI started and you changed']].filter(([c]) => c).map(([c, t]) => `${t} ${lines(c)}`);
  const checked = done.filter(l => l.source?.status === 'backs'), open = done.filter(l => l.factual && l.source?.status !== 'backs').length;
  return { text: done.map(l => l.text).join(' '), waiting: s.lines.length - done.length, open, credit: parts.length ? `Of ${lines(done.length)}, ${parts.join(', ')}. Both agreed to every one.` : '', sources: [...new Map(checked.map(l => l.source.passages[l.source.pick]).filter(Boolean).map(p => [p.url, { title: p.title, url: p.url }])).values()] };
}
export { WHO };
