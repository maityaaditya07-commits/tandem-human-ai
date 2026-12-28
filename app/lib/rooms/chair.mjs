import { words, many, short } from '../refuse.mjs';
// Danger is looked for here first, in plain code, so it doesn't depend on an AI. English only. The person can say "I'm safe" and go on.
const ACT = '(hit|hits|hitting|slap(s|ped|ping)?|punch(es|ed|ing)?|kick(s|ed|ing)?|chok(e|es|ed|ing)|strangl(e|es|ed|ing)|beats?|beating|burn(s|ed|t)|shov(e|es|ed|ing)|rap(e|ed|es|ing)|molest(s|ed|ing)?|assault(s|ed|ing)?|abus(e|es|ed|ing)|stalk(s|ed|ing)?|threaten(s|ed|ing)?|blackmail(s|ed|ing)?)';
const SELF = [/\b(kill|hurt|harm|hurting|harming|killing|cut|cutting) myself\b/, /\bsuicid/, /\bend (my|it) (life|all)\b/, /\b(don'?t|do not) want to (live|be alive|be here any ?more|exist)\b/, /\bbetter off (dead|without me)\b/];
const HARM = [new RegExp(`\\b${ACT} (me|us|my (son|daughter|child|children|kids?|mother|sister|brother))\\b(?! (at|in|to|by) )`), /\b(was|got|been|being) (hit|beaten|raped|molested|assaulted|abused|stalked|threatened)\b/, /\b(scared|afraid|frightened|terrified) of (him|her|them|my \w+)\b/, /\bforc(es|ed|ing) me\b/, /\b(kill|hurt) (me|him|her|them|us)\b/, /\b(won'?t|doesn'?t|will not|does not) let me (leave|go out|see|talk|work)\b/, /\block(s|ed) me\b/];
export function danger(text) { const t = text.toLowerCase().replace(/[’‘]/g, "'"); return SELF.some(r => r.test(t)) ? 'self' : HARM.some(r => r.test(t)) ? 'harm' : null; }

const JUDGING = [/\byou('re| are| were) (\w+ )?(right|wrong|justified|the victim|to blame)\b(?! (between|for each|with))/, /\b(they|he|she)('re|'s| are| is| were| was) (\w+ )?(right|wrong|to blame|at fault|selfish|lazy|immature)\b/, /\b(toxic|narcissis\w*|gaslight\w*|manipulat\w*|red flags?)\b/, /\b(cut|cutting) (them|him|her|\w+) off\b/, /\b(dump|leave|drop) (them|him|her)\b/, /\b(your|their|his|her) fault\b/];
export const verdict = text => JUDGING.some(r => r.test(text.toLowerCase().replace(/[’‘]/g, "'")));
const MAYBE = /\b(may|might|maybe|perhaps|could|possibly)\b/i;

export const chair = {
  async listen(b, { ai }) {
    const who = words(b.who, 'Who it’s with', 60), turns = many(b.turns, 'What happened', 40, t => ({ by: t?.by === 'them' ? 'them' : 'you', text: words(t?.text, 'What happened', 1500) }));
    if (!turns.length) words('', 'What happened');
    if (b.sure !== true) for (const t of turns) { const d = danger(t.text); if (d) return { unsafe: d }; }
    const v = await ai.json({
      system: 'A person tells you about trouble with someone who is not in the room. You have heard one side only. You never say who is right or wrong, never label or diagnose anyone, and never advise ending the relationship. You help the person ask the other one. Warm, plain, short. Reply with JSON only.',
      user: `The other person: ${who}\n\n${turns.map(t => t.by === 'them' ? `What ${who} really said, as the person reports it: ${t.text}` : `The person: ${t.text}`).join('\n')}\n\nReply as {"safe":true,"heard":"one sentence: what the person is feeling or missing, not who is right","maybe":"one sentence: one ordinary reason ${who} might have had, using might, may, could or perhaps","question":"one open question of 20 words at most that the person could really say out loud to ${who}"}.\nIf they ask to be told they are right, say in "heard" what they were hoping for instead.\nIf there are signs of violence, threats, control or fear, reply only {"safe":false}.`,
      maxTokens: 320, temperature: 0.5,
    }, v => {
      if (v?.safe === false) return true;
      if (![v?.heard, v?.maybe, v?.question].every(x => short(x, 300))) return 'heard, maybe and question must each be one short sentence';
      if ([v.heard, v.maybe, v.question].some(verdict)) return 'you must not judge, blame or label anyone, or advise leaving';
      if (!MAYBE.test(v.maybe)) return 'maybe must say might, may, could or perhaps, because you don’t know';
      return /\?$/.test(v.question.trim()) && v.question.split('?').length === 2 ? true : 'question must be exactly one question';
    });
    if (v.safe === false && b.sure !== true) return { unsafe: 'harm' };
    if (v.safe === false) return { heard: 'You’ve told me you’re safe, and I believe you.', maybe: 'I might be the wrong one to guess what they were thinking here.', question: 'Who do you trust enough to talk this through with?' };
    return { heard: v.heard.trim(), maybe: v.maybe.trim(), question: v.question.trim() };
  },
};
