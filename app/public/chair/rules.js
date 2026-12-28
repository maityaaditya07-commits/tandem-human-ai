// Two seats. The other one stays empty until that person has really spoken; guesses never fill it.
export const start = who => ({ kind: 'chair', who, turns: [], settled: { you: false, them: false }, sure: false });
const add = (s, t) => ({ ...s, turns: [...s.turns, { ...t, when: Date.now() }], settled: { you: false, them: false } });
export const speak = (s, text) => add(s, { by: 'you', text }), hear = (s, r) => ({ ...s, turns: [...s.turns, { by: 'ai', ...r, when: Date.now() }] }), report = (s, text) => add(s, { by: 'them', text });
export const settle = (s, who, yes) => ({ ...s, settled: { ...s.settled, [who]: yes } });
export const spoken = s => s.turns.filter(t => t.by !== 'ai').map(({ by, text }) => ({ by, text }));
export const last = (s, by) => s.turns.findLast(t => t.by === by);
export function seat(s) { if (!last(s, 'them')) return 'empty'; return s.settled.you && s.settled.them ? 'settled' : 'heard'; }
