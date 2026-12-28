import { words, maybe, many, short } from '../refuse.mjs';
const flat = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const piece = b => ({ topic: words(b.topic, 'The topic', 300), lines: many(b.lines, 'The lines', 60, l => ({ by: l?.by === 'ai' ? 'AI' : 'Person', text: words(l?.text, 'A line', 600) })) });
const shown = p => `Topic: ${p.topic}\n\nThe piece so far:\n${p.lines.map((l, i) => `${i + 1}. (${l.by}) ${l.text}`).join('\n') || '(nothing yet)'}`;
const VOICE = 'You write a short piece together with a person, as an equal. Use plain words and short sentences. Never flatter. Reply with JSON only.';

export const tandem = {
  async line(b, { ai }) {
    const p = piece(b), ask = maybe(b.ask, 'Your request', 300);
    const v = await ai.json({ system: VOICE, user: `${shown(p)}\n\n${ask ? `The person asks for: ${ask}` : 'Offer the one line the piece needs next.'}\n\nReply as {"line":"one sentence, 30 words at most","factual":true|false,"search":"3 to 6 search words, or empty"}. "factual" is true if the line says something about the world that could be looked up. Build on the person's idea rather than replacing it.`, maxTokens: 250, temperature: 0.6 },
      v => !short(v?.line, 320) ? 'line must be one sentence of 30 words at most' : p.lines.some(l => flat(l.text) === flat(v.line)) ? 'that line is already in the piece' : typeof v.factual !== 'boolean' ? 'factual must be true or false' : true);
    return { line: v.line.trim(), factual: v.factual || /\d/.test(v.line), search: typeof v.search === 'string' ? v.search.trim().slice(0, 200) : '' };
  },
  async view(b, { ai }) {
    const p = piece(b), line = words(b.line, 'The line', 600);
    const v = await ai.json({ system: VOICE, user: `${shown(p)}\n\nWould you put your name to this line?\n"${line}"\n\nSay no if it is untrue, overstated, unclear, or repeats another line. Say yes if it is an honest line, even if you would have put it differently. Do not say yes to be polite.\nReply as {"yes":true|false,"why":"one short sentence; if no, say what would change your mind"}.`, maxTokens: 160, temperature: 0.2 },
      v => typeof v?.yes !== 'boolean' ? 'yes must be true or false' : !v.yes && !short(v.why, 300) ? 'a no needs a short reason in why' : true);
    return { yes: v.yes, why: typeof v.why === 'string' ? v.why.trim().slice(0, 300) : '' };
  },
};
