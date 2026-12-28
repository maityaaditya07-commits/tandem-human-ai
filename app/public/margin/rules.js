// The page belongs to the person. Notes are kept beside it and remember which words they were about.
export const start = (text = '') => ({ kind: 'page', text, notes: [] });
export function paragraphs(text) { const out = []; for (const m of text.matchAll(/[^\n]+/g)) if (m[0].trim()) out.push({ start: m.index, end: m.index + m[0].length, text: m[0].trim() }); return out; }
// The paragraph holding the cursor, or the one just above it on an empty line.
export function paragraph(text, pos) { const p = paragraphs(text); return p.find(x => pos >= x.start && pos <= x.end) || p.findLast(x => x.end < pos) || p[0] || null; }
const cutter = new Intl.Segmenter('en', { granularity: 'sentence' });
export function sentence(text, pos) { const p = paragraph(text, pos); if (!p) return ''; const at = Math.min(Math.max(pos, p.start), p.end - 1) - p.start, raw = text.slice(p.start, p.end); return ([...cutter.segment(raw)].find(s => at >= s.index && at < s.index + s.segment.length)?.segment || raw).trim(); }
export const toSend = (kind, p) => ({ kind, paragraph: p.text });
export const note = (s, kind, p, r) => ({ ...s, notes: [...s.notes, { id: crypto.randomUUID(), kind, about: p.text, claim: r.claim, text: r.note, source: r.source || null, when: Date.now() }].slice(-60) });
export const dismiss = (s, id) => ({ ...s, notes: s.notes.filter(n => n.id !== id) });
export const change = (s, id, f) => ({ ...s, notes: s.notes.map(n => n.id === id ? { ...n, ...f(n) } : n) });
const bag = t => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
const alike = (a, b) => { const x = bag(a), y = bag(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.max(1, x.size + y.size - n); };
// Remembers when each paragraph first appeared, so reopening an old page doesn't make old writing look new.
const key = t => t.slice(0, 120);
const known = (list, text) => (Array.isArray(list) ? list : []).reduce((best, d) => { const n = d?.key === key(text) ? 2 : typeof d?.key === 'string' ? alike(d.key, key(text)) : 0; return n >= 0.45 && n > best.n ? { n, d } : best; }, { n: 0, d: null }).d;
export const whenWritten = (s, text) => known(s.dates, text)?.when;
export const dated = s => ({ ...s, dates: paragraphs(s.text).filter(p => p.text.split(/\s+/).length > 5).map(p => ({ key: key(p.text), when: whenWritten(s, p.text) ?? Date.now() })) });
export function placed(s) {
  const p = paragraphs(s.text);
  return s.notes.map(n => { const same = p.findIndex(x => x.text === n.about); if (same >= 0) return { ...n, at: same, state: 'here' }; let best = -1, score = 0; p.forEach((x, i) => { const a = alike(x.text, n.about); if (a > score) [best, score] = [i, a]; }); return score >= 0.45 ? { ...n, at: best, state: 'changed' } : { ...n, at: null, state: 'gone' }; });
}
