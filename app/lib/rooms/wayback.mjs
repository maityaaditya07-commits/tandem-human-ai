import { words, maybe, short } from '../refuse.mjs'; import { danger } from './chair.mjs';
const HOW = { call: 'a phone call', visit: 'a visit', message: 'a text message' };
export const wayback = {
  // One line, once. The rest of the conversation belongs to the two of them.
  async opener(b, { ai }) {
    const who = words(b.who, 'Who it’s for', 60), hope = maybe(b.hope, 'What it’s about', 500), how = HOW[b.how] || HOW.call; const d = danger(hope); if (d) return { unsafe: d };
    const v = await ai.json({ system: 'You help a person start talking to someone they know. Give only the first line, in the way a friend talks. No advice. Reply with JSON only.', user: `It is ${how} to ${who}.${hope ? `\nWhat it’s about: ${hope}` : ''}\n\nReply as {"opener":"the first thing to say, 25 words at most, ready to use, with no blanks or brackets"}. Don’t accuse, and don’t apologise for them.`, maxTokens: 120, temperature: 0.7 },
      v => !short(v?.opener, 220) ? 'opener must be one line of 25 words at most' : /[[\]{}<>]|_{2,}/.test(v.opener) ? 'opener must not have blanks or brackets' : true);
    return { opener: v.opener.trim().replace(/^["“](.*)["”]$/, '$1') };
  },
};
