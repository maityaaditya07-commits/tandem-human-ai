import { words, maybe, many, short, Refuse } from '../refuse.mjs'; import { danger } from './chair.mjs'; import { value } from '../../public/council/values.js';
const seat = id => { const v = typeof id === 'string' && value(id); if (!v) throw new Refuse(400, 'There is no such voice.'); return v; };
const RULES = /\b(council|we|i) (has|have) (already )?(decided|made (the|your) (decision|choice))|\byou (must|have to|have no choice)\b|\bno other (choice|option)\b/i;
const system = v => `You are one of three voices at a table, and you speak for ${v.name} only. ${v.sees} The other two hold different values. Don’t try to be balanced; that is the chair’s work. The person is the chair and decides. Never say what they must do. Plain, short, warm. Reply with JSON only.`;
export const council = {
  async voice(b, { ai }) {
    const v = seat(b.value), dilemma = words(b.dilemma, 'The question', 800, 8), d = danger(dilemma); if (d) return { unsafe: d };
    const r = await ai.json({ system: system(v), user: `The question before the table: ${dilemma}\n\nReply as {"leans":"your view in 8 words at most","says":"your strongest honest reason, 40 words at most","cost":"what following you would cost the person, 20 words at most"}. If something important is unknown, say so in "says" rather than inventing it.`, maxTokens: 320, temperature: 0.7 },
      r => !short(r?.leans, 90) || !short(r.says, 420) ? 'leans and says must both be short text' : !short(r.cost, 220) ? 'cost must honestly say what your view would cost' : RULES.test(`${r.leans} ${r.says}`) ? 'you may argue, but not decide or say must' : true);
    return { leans: r.leans.trim(), says: r.says.trim(), cost: r.cost.trim() };
  },
  async answer(b, { ai }) {
    const v = seat(b.value), dilemma = words(b.dilemma, 'The question', 800, 8), mine = words(b.mine, 'The voice', 600), question = maybe(b.question, 'Your question', 400), others = many(b.others ?? [], 'The voices', 2, o => `${seat(o?.value).name}: ${words(o?.says, 'A voice', 600)}`);
    if (!question && !others.length) throw new Refuse(400, 'There is nothing to answer yet.'); const d = danger(`${dilemma} ${question}`); if (d) return { unsafe: d };
    const r = await ai.json({ system: system(v), user: `The question before the table: ${dilemma}\nYou said: ${mine}\n${others.length ? `The others said:\n${others.join('\n')}\n` : ''}\n${question ? `The chair asks you: ${question}\nAnswer them directly.` : 'Answer the voice you disagree with most. Say its name, admit what it gets right, then say where you part.'}\n\nReply as {"text":"45 words at most"}.`, maxTokens: 220, temperature: 0.7 },
      r => !short(r?.text, 460) ? 'text must be 45 words at most' : RULES.test(r.text) ? 'you may argue, but not decide or say must' : true);
    return { text: r.text.trim() };
  },
};
