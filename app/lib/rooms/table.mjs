import { words, many, short, Refuse } from '../refuse.mjs'; import { danger } from './chair.mjs';
// The AI gets wishes under plain codes. It is never told a name or who sits where, so it can't favour anyone it "knows".
function read(b) {
  const topic = words(b.topic, 'What you’re planning', 300), wishes = many(b.wishes, 'The wishes', 24, w => ({ id: words(w?.id, 'A wish', 60), who: words(w?.who, 'A wish’s owner', 60), text: words(w?.text, 'A wish', 200), must: w?.must === true }));
  if (!wishes.length) throw new Refuse(400, 'There are no wishes yet.'); if (new Set(wishes.map(w => w.id)).size !== wishes.length) throw new Refuse(400, 'Two wishes are the same.');
  const people = [...new Set(wishes.map(w => w.who))], code = new Map(wishes.map((w, i) => [`w${i + 1}`, w.id]));
  return { topic, wishes, code, people, said: `${topic} ${wishes.map(w => w.text).join(' ')}`.toLowerCase(), shown: `They are planning: ${topic}\n\nTheir wishes:\n${wishes.map((w, i) => `w${i + 1} (person ${people.indexOf(w.who) + 1}${w.must ? ', a need' : ''}): ${w.text}`).join('\n')}` };
}
const SYSTEM = 'You help a small group make one plan from everyone’s wishes. Every person counts the same, however many wishes they have or how strongly they put them. Needs come before wants. Never pretend a line meets a wish it doesn’t. Plain, short, concrete. Reply with JSON only. Never write codes like w1 or person 1 in the text.', NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], flat = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Finds a private code (w2, person 1, wish 3) that slipped into the text. Only codes in use count, so "per person 500" or a "W9 bus" is fine.
const leaks = (text, { code, people, said }) => [...text.matchAll(/(?<![\w-])w(\d+)\b/gi)].some(m => code.has(`w${m[1]}`) && m[0] === m[0].toLowerCase() && !said.includes(m[0])) || [...text.matchAll(/(?<!per )(?<![\w-])(persons?|people|wish(?:es)?) (\d+|one|two|three|four|five|six|seven|eight)\b/gi)].some(m => { const word = m[2].toLowerCase(), n = Number(word) || NUM.indexOf(word) + 1, wish = /^wish/i.test(m[1]); return !(wish && NUM.includes(word)) && n >= 1 && n <= (wish ? code.size : people.length) && !said.includes(m[0].toLowerCase()); });
const badLine = (l, all) => !short(l?.text, 180) ? 'each line needs a short text' : leaks(l.text, all) ? 'don’t put codes or person numbers in the text' : !Array.isArray(l.serves) || !l.serves.length || !l.serves.every(x => all.code.has(x)) ? 'serves must list real wish codes, at least one' : null;
// Worry about someone else, which people write when they pass on what an absent person said.
const ONE = '(her|him|them)', OTHERS = [/\b(kill|hurt|harm|cut|killing|hurting|harming|cutting) (herself|himself|themsel(f|ves))\b/, /\b(doesn'?t|don'?t|does not|do not) want to (live|be alive|be here any ?more)\b/, /\bend (her|his|their) life\b/, new RegExp(`\\b(hits|hitting|slaps|slapped|punches|punched|chokes|choked|strangles|beats|beating|rapes|raped|molests|molested|assaults|assaulted|abuses|abused|stalks|stalked|threatens|threatened) ${ONE}\\b(?! (at|in|to|by|out) )`), new RegExp(`\\b(won'?t|doesn'?t|will not) let ${ONE} (leave|go out|see|talk|work)\\b`)];
export const table = {
  // Asked while one person is writing alone, so help is never shown to the whole group.
  async hear(b) { const t = words(b.text, 'Your wish', 700), d = danger(t) || (OTHERS.some(r => r.test(t.toLowerCase().replace(/[’‘]/g, "'"))) ? 'other' : null); return d ? { unsafe: d } : { ok: true }; },
  async draft(b, { ai }) {
    const all = read(b), { shown, code } = all;
    const v = await ai.json({ system: SYSTEM, user: `${shown}\n\nWrite the plan in 2 to 6 lines. Reply as {"lines":[{"text":"18 words at most","serves":["w1"]}],"left":[{"wish":"w2","why":"one short honest reason"}]}. "serves" lists only the wishes that line truly meets. Every wish must be in some line's "serves" or in "left". If two wishes can't both be met, don't hide it: put one in "left" and say why. Don't invent prices, times or bookings.`, maxTokens: 900, temperature: 0.4 }, v => {
      if (!Array.isArray(v?.lines) || v.lines.length < 1 || v.lines.length > 8) return 'lines must be a list of 2 to 6'; const texts = new Set(); for (const l of v.lines) { const e = badLine(l, all); if (e) return e; if (texts.has(flat(l.text))) return 'two lines say the same thing'; texts.add(flat(l.text)); }
      const left = v.left ?? []; if (!Array.isArray(left) || !left.every(x => code.has(x?.wish) && short(x.why, 220) && !leaks(x.why, all))) return 'left must list wish codes, each with a short why and no codes in it';
      const both = left.find(x => v.lines.some(l => l.serves.includes(x.wish))); if (both) return `${both.wish} is both in a line and in left; choose one`;
      const seen = new Set([...v.lines.flatMap(l => l.serves), ...left.map(x => x.wish)]), lost = [...code.keys()].filter(c => !seen.has(c)); return lost.length ? `${lost.join(' and ')} is missing; put it in a line or say in left why not` : true;
    });
    return { lines: v.lines.map(l => ({ text: l.text.trim(), serves: [...new Set(l.serves)].map(c => code.get(c)) })), left: (v.left ?? []).map(x => ({ wish: code.get(x.wish), why: x.why.trim() })) };
  },
  async room(b, { ai }) {
    const all = read(b), { shown, code } = all, lines = many(b.lines, 'The plan', 8, l => words(l, 'A line', 300)), want = [...code].find(([, id]) => id === b.wish)?.[0]; if (!want) throw new Refuse(400, 'That wish isn’t on the table any more.');
    const v = await ai.json({ system: SYSTEM, user: `${shown}\n\nThe plan so far:\n${lines.map((l, i) => `${i + 1}. ${l}`).join('\n') || '(nothing yet)'}\n\nNothing in it meets ${want} yet. Offer one more line that truly does, and that the others could accept. Don't repeat a line that is already there.\nReply as {"text":"18 words at most","serves":["${want}"]}. Don't invent prices, times or bookings.`, maxTokens: 200, temperature: 0.5 }, v => badLine(v, all) || (lines.some(l => flat(l) === flat(v.text)) ? 'that line is already in the plan' : v.serves.includes(want) ? true : `serves must include ${want}`));
    return { text: v.text.trim(), serves: [...new Set(v.serves)].map(c => code.get(c)) };
  },
};
