// Small, honest checks on typed words. They look for words; they do not understand tone, and say so.
import { CHAIR } from './content.js';
const N = CHAIR.write.notes;
const VERDICT = /\b(ignor(?:e|es|ed|ing)|avoid(?:ing|ed)?|ghost(?:ed|ing))\b/i;
const ABSOLUTE = /\b(always|never|every single time|clearly|obviously)\b/i;
const BLAME = /\b(why (?:didn|won|don|couldn|can)['’]t you|selfish|rude|your fault|how could you|don['’]t care)\b/i;

export function notes(text) {
  if (!text.trim()) return [];
  const out = [], v = text.match(VERDICT), a = text.match(ABSOLUTE), b = text.match(BLAME);
  if (v) out.push(N.verdict(v[0]));
  if (a) out.push(N.absolute(a[0]));
  if (b) out.push(N.blame(b[0]));
  if (!text.includes('?')) out.push(N.noQuestion);
  else if (!v && !a && !b) out.push(N.question);
  if (text.trim().split(/\s+/).length > 60) out.push(N.long);
  out.push(N.tone);
  return out;
}

const CHURCH = /church|pope|papal|indulgen|religio|monk|monaster|bible|christian|catholic|priest/i;
const TRADE = /\btrad(e|es|ing|ers?)\b|merchant|market|commerc|money|business|\bs(ell|old|elling)\b|profit/i;
export function pushbackFor(claim) {
  const c = CHURCH.test(claim), t = TRADE.test(claim);
  return t && !c ? 'church' : c && !t ? 'trade' : 'lasting';
}
// The AI has sources for two plain claims: trade helped, and the Church helped. It can say yes to those and
// to nothing else, so anything with a twist ("only", "not", "hated") is left as the person's own.
const PLAIN = /\b(helped|carried|spread|spreads|drove|took|brought|moved|pushed)\b/i, TOPIC = /\b(print\w*|press(es)?|books?|it)\b/i;
const TWIST = /\b(not?|never|nothing|only|alone|without|hardly|barely|hated|stopped|slowed|blocked|always|all|instead|myth)\b|n['’]t\b|[“”"?]/i;
export const canConfirm = claim => pushbackFor(claim) !== 'lasting' && PLAIN.test(claim) && TOPIC.test(claim) && !TWIST.test(claim) && claim.trim().split(/\s+/).length <= 14;
// Is anything left of the AI's draft? Four of its words in a row counts.
export function keepsAnyOf(draft, text) {
  const k = s => s.toLowerCase().match(/[\p{L}\p{M}\p{N}’']+/gu) || [], d = k(draft), t = ` ${k(text).join(' ')} `;
  for (let i = 0; i + 4 <= d.length; i++) if (t.includes(` ${d.slice(i, i + 4).join(' ')} `)) return true;
  return false;
}
export const sentence = s => /[.!?…]["”’)]?$/.test(s.trim()) ? s.trim() : `${s.trim()}.`;
export const same = (a, b) => { const k = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(); return k(a) === k(b); };
