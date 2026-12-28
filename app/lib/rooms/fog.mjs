import { words, short } from '../refuse.mjs';
const flat = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const fog = {
  async ask(b, { ai }) {
    const question = words(b.question, 'The question', 400, 5);
    const v = await ai.json({
      system: 'You answer questions as a list of separate claims, so a person can check each one. Use plain words. Reply with JSON only.',
      user: `Question: ${question}\n\nAnswer in 5 or 6 claims that together answer the question, in a sensible reading order. Each claim is one sentence of 22 words at most, makes sense by itself, and holds one checkable idea. Include a claim you are unsure of if it matters to the answer.\nReply as {"claims":[{"sign":"2 or 3 word name","claim":"the sentence","kind":"fact"|"view","search":"3 to 6 encyclopedia search words"}]}. Use "view" only for advice, taste or values that no reference book could settle.`,
      maxTokens: 1100, temperature: 0.4,
    }, v => {
      const c = v?.claims; if (!Array.isArray(c) || c.length < 4 || c.length > 7) return 'claims must be a list of 4 to 7';
      if (!c.every(x => short(x?.sign, 40) && short(x.claim, 260) && ['fact', 'view'].includes(x.kind))) return 'each claim needs a short sign, one short sentence in claim, and kind fact or view';
      return new Set(c.map(x => flat(x.claim))).size === c.length ? true : 'two claims are the same';
    });
    return { claims: v.claims.map(c => ({ sign: c.sign.trim(), claim: c.claim.trim(), kind: /\d/.test(c.claim) ? 'fact' : c.kind, search: typeof c.search === 'string' ? c.search.trim().slice(0, 200) : '' })) };
  },
};
