// The person chairs. Voices speak; only the chair decides, in their own words, after answering each voice.
import { value } from './values.js';
const flat = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function start(dilemma, gut, values) { if (values.length !== 3 || new Set(values).size !== 3 || !values.every(value)) throw Error('Pick three different voices.'); return { kind: 'council', dilemma, gut, values, voices: {}, marks: {}, decision: null, draft: '' }; }
export const opened = (s, id, v) => ({ ...s, voices: { ...s.voices, [id]: { ...v, more: [] } } });
export const added = (s, id, m) => ({ ...s, voices: { ...s.voices, [id]: { ...s.voices[id], more: [...s.voices[id].more, m] } } });
export const mark = (s, id, how) => ({ ...s, marks: { ...s.marks, [id]: how } });
// What a voice is told. The gut feeling is left out on purpose, so no voice can simply agree with it.
export const forVoice = (s, id) => ({ dilemma: s.dilemma, value: id, mine: s.voices[id]?.says || '', others: s.values.filter(v => v !== id && s.voices[v]).map(v => ({ value: v, says: s.voices[v].says })) });
export function missing(s, words) {
  const m = []; if (s.values.some(v => !s.voices[v])) m.push('voices'); if (s.values.some(v => !s.marks[v])) m.push('marks');
  const w = flat(words); if (w.split(' ').length < 3) { m.push('words'); return m; }
  if (Object.values(s.voices).some(v => [v.leans, v.says, ...v.more.map(x => x.text)].some(t => flat(t) === w))) m.push('copied'); return m;
}
export const decide = (s, words) => ({ ...s, decision: words.trim(), at: Date.now() }), reopen = s => ({ ...s, draft: s.decision, decision: null });
export function minutes(s) {
  const say = how => s.values.filter(v => s.marks[v] === how).map(v => `- ${value(v).name}: ${s.voices[v].leans}`).join('\n'), a = say('with'), b = say('other');
  return [`The question: ${s.dilemma}`, s.gut && `First instinct: ${s.gut}`, `What I decided: ${s.decision}`, a && `Agreed with:\n${a}`, b && `Went against, after hearing it:\n${b}`].filter(Boolean).join('\n\n');
}
