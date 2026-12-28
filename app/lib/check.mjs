// Checks one claim: fetch passages, then let the AI read only those. The AI can point at a passage; it can't supply one.
import { AiError } from './ai.mjs'; import { words, maybe, short } from './refuse.mjs';
const VERDICTS = ['backs', 'disputes', 'unsettled'];
const numbers = t => (t.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []);

export async function checkClaim(body, { ai, sources }) {
  const claim = words(body.claim, 'The claim', 500, 3), passages = await sources.find(claim, maybe(body.search, 'The search', 200));
  if (!passages.length) return { status: 'none', passages: [], pick: null, why: 'Nothing I found in Wikipedia speaks to this. That doesn’t make it false.' };
  let v; try {
    v = await ai.json({
      system: 'You compare a claim with passages from an encyclopedia. Use only the passages, never your own knowledge. Reply with JSON only.',
      user: `Claim: ${claim}\n\nPassages:\n${passages.map((p, i) => `[${i + 1}] (${p.title}) ${p.text}`).join('\n')}\n\nReply as {"verdict":"backs"|"disputes"|"unsettled","passage":number,"why":"one short sentence"}.\n"backs": one passage states the whole claim. "disputes": one passage says something that cannot be true if the claim is. "unsettled": anything else, including a passage that backs only part of it. "passage" is the number of the most useful passage.`,
      maxTokens: 200, temperature: 0.1,
    }, v => !VERDICTS.includes(v?.verdict) ? 'verdict must be backs, disputes or unsettled' : !Number.isInteger(v.passage) || v.passage < 1 || v.passage > passages.length ? `passage must be a number from 1 to ${passages.length}` : !short(v.why, 300) ? 'why must be one short sentence' : true);
  } catch (e) { if (!(e instanceof AiError)) throw e; return { status: 'unjudged', passages, pick: null, why: e.message }; }
  const pick = v.passage - 1, there = new Set(numbers(passages[pick].text)), missing = numbers(claim).filter(n => !there.has(n));
  if (v.verdict === 'backs' && missing.length) return { status: 'unsettled', passages, pick, why: `This passage doesn’t mention ${missing.join(' or ')}.` };
  return { status: v.verdict, passages, pick, why: v.why.trim() };
}
