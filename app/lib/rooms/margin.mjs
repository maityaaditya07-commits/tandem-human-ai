import { words, short, Refuse } from '../refuse.mjs'; import { danger } from './chair.mjs';
const KINDS = new Map(Object.entries({
  question: ['Ask the one question a careful reader would most want answered.', ''],
  unclear: ['Point to the one place where a reader could get lost, and say why. If nothing is unclear, use an empty note.', 'Nothing here is unclear to me.'],
  counter: ['Say the strongest honest thing someone who disagrees would say. If the paragraph makes no claim, use an empty note.', 'There’s no claim here to argue with.'],
}));
const WRITES = /\b(rewrite|rephrase|try writing|try saying|try this|you could (write|say)|change it to|replace (it|this|that) with|a better (line|sentence|version))\b|^try\b/i, PRAISE = /^(what (a )?|this is |very |really |so )*(a )?(great|good|nice|lovely|beautiful|wonderful|excellent|powerful|amazing|moving|strong|well)\b/i;
export const margin = {
  async note(b, { ai }) {
    const kind = KINDS.get(b.kind); if (!kind) throw new Refuse(400, 'There is no such note.'); const paragraph = words(b.paragraph, 'The paragraph', 3000); if (danger(paragraph) === 'self') return { unsafe: 'self' };
    const v = await ai.json({ system: 'You leave short pencil notes in the margin of someone’s own writing. You never write, rewrite or suggest wording for them, and you don’t praise. Plain and kind. Reply with JSON only.', user: `The paragraph:\n"""${paragraph}"""\n\n${kind[0]}\n\nReply as {"note":"25 words at most"}.`, maxTokens: 140, temperature: 0.5 }, v => {
      if (typeof v?.note !== 'string') return 'note must be text'; const n = v.note.trim(); if (!n && kind[1]) return true; if (!short(n, 240) || n.split(/\s+/).length > 38) return 'note must be 25 words at most';
      if (WRITES.test(n) || [...n.matchAll(/["“]([^"”]+)["”]/g)].some(m => m[1].trim().split(/\s+/).length > 6 && !paragraph.includes(m[1].trim()))) return 'don’t write or suggest wording; only point or ask'; if (PRAISE.test(n)) return 'don’t praise; point or ask';
      return b.kind === 'question' && !/\?$/.test(n) ? 'note must be one question' : true;
    });
    return { note: v.note.trim() || kind[1] };
  },
};
