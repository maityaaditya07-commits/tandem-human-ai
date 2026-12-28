// Gate 2: the design answers every line of the brief, says only verified things,
// is readable, and has the sketches and journeys the brief asks for.
import fs from 'node:fs';
import path from 'node:path';
import * as C from '../prototype/js/content.js';
import { INK } from '../prototype/js/bike.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const results = [], check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const spec = read('docs/2-design.md'), { facts } = JSON.parse(read('docs/facts.json'));

// The brief
for (const [id, re] of [['R12 both sides have duties', /The AI: .*\nYou: /], ['R13 appearance', /\*\*Appearance\.\*\*/], ['R13 function', /\*\*Function\.\*\*/], ['R13 content', /\*\*Content\.\*\*/],
  ['R14 no complaints about today’s chatbots', /^(?!.*(today['’]s AI|vending machine|chatbots (are|fail)))/s], ['prior use of the tandem idea is admitted', /We do not claim the comparison/], ['limits are stated', /Honest limits/]]) check(id, re.test(spec));

// Facts
const ids = new Set(facts.map(f => f.id));
const used = [...C.ESSAY.evidence.map(e => e.fact), ...C.ESSAY.counter.fact, C.ESSAY.claim.carryFact, ...[...spec.matchAll(/\b([HR]\d)\b(?= \(|\))/g)].map(m => m[1])];
for (const id of new Set(used)) check(`fact ${id} is on the verified list`, ids.has(id));
const all = JSON.stringify(C) + Object.values(C.CHAIR.write.notes).map(String).join();
check('the withdrawn 67% figure is nowhere', !/67 ?%/.test(all + spec));
check('no one is told the quote was invented', !/invented|fake|made up|hallucinat/i.test(all));
check('the number of towns is not overstated', /tried in more than 200 European towns/.test(all) && !/200 (European )?towns had/.test(all));
// What the three critics found must stay fixed
check('critics: green has one meaning, yes', /until we’ve both said yes/.test(C.START.rule) && !/touched|agreed by both/i.test(all.replace(/untouched/g, '')));
check('critics: the first screen says whose ink is whose', /You write in yellow/.test(C.START.inks.you) && /I write in blue/.test(C.START.inks.ai));
check('critics: a trade claim gets evidence about trade', C.ESSAY.evidence.some(e => e.sure === 'solid' && /trading/.test(e.text)));
check('critics: the AI never calls an unconfirmed plan ready', !/use it now/i.test(all) && /isn’t ready/.test(C.ESSAY.say.carry));
check('critics: no claim is called stronger', !/stronger/i.test(all));
check('critics: unknown claims get an honest reply', /can’t read your claim closely/.test(C.ESSAY.counter.lasting.ask));
check('critics: the AI example is labelled as the AI’s', /AI’s/.test(C.ESSAY.claim.use));
check('critics: own wording is marked not checked', C.SURE.own === 'Not checked');
check('critics: guesses about Riya say maybe', C.CHAIR.swap.guesses.every(g => /^Maybe/.test(g)));
check('critics: any question is not praised', /\?$/.test(C.CHAIR.write.notes.question) && /can’t judge the tone/.test(C.CHAIR.write.notes.tone));
check('critics: the last screen of ride 2 has a way back', C.CHAIR.leave.back);
check('critics: both numbers have their own link', C.ESSAY.evidence.find(e => e.id === 'books').sources.length === 2);
check('critics: closest earlier work is credited', /HaLLMark/.test(spec) && /learning features/.test(spec));
const urls = strings => strings.flatMap(o => o.sources.map(x => x.url));
const known = JSON.stringify(facts);
for (const u of urls([...C.ESSAY.evidence, C.ESSAY.counter.church, C.ESSAY.counter.trade, C.ESSAY.counter.lasting])) check(`link was opened in Gate 1: ${u.slice(0, 70)}`, known.includes(u));

// Words
const strings = []; (function walk(v) { if (typeof v === 'string') strings.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(C);
check('no flattery in the AI’s lines', !strings.some(s => /great (question|claim|point|job)|excellent|amazing|you're (so )?right|absolutely/i.test(s)));
check('no line is longer than 32 words', strings.every(s => s.split(/\s+/).length <= 32), strings.filter(s => s.split(/\s+/).length > 32).join(' | '));
check('no all-capital labels', !strings.some(s => /\b[A-Z]{4,}\b/.test(s)));
check('straight quotes are not mixed in', !strings.some(s => /['"]/.test(s)), strings.filter(s => /['"]/.test(s)).join(' | '));
check('the first screen says replies are prepared', /written in advance/.test(C.START.honest));
check('“Just tell me” exists', C.TELL === 'Just tell me');

// Ink
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mul = rgb(INK.you).map((v, i) => Math.round(v * rgb(INK.ai)[i] / 255));
check('yellow over blue really makes the stated green', rgb(INK.both).every((v, i) => Math.abs(v - mul[i]) <= 1), `${mul}`);
const lum = c => c.map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
for (const [k, h] of Object.entries(INK)) if (k !== 'key') { const c = (lum(rgb(h)) + 0.05) / 0.05; check(`black on ${k} is easy to read (7:1 or better)`, c >= 7, c.toFixed(1)); }
// Colour is never the only sign: every ink and density has a word.
check('every ink has a word', ['you', 'ai', 'both'].every(k => C.WHO[k])); check('every density has a word', ['solid', 'dots', 'fog', 'own'].every(k => C.SURE[k]));

// Sketches
const need = ['1-rule', '2-gears', '3-page', '4-journey-essay', '5-journey-chair'];
let words = 0;
for (const n of need) {
  const file = `sketches/${n}.svg`, there = fs.existsSync(path.join(root, file)); check(`sketch ${n} exists`, there); if (!there) continue;
  const svg = read(file); check(`sketch ${n} is well formed`, (svg.match(/<g[ >]/g) || []).length === (svg.match(/<\/g>/g) || []).length && !/NaN|undefined/.test(svg));
  words += [...svg.matchAll(/<text[^>]*>([^<]*)</g)].flatMap(m => m[1].trim().split(/\s+/)).length;
}
check('sketch labels leave room for the write-up (90 words or fewer)', words <= 90, `${words} words`);
const failed = results.filter(r => !r.ok);
for (const r of results) if (!r.ok || process.argv.includes('-v')) console.log(r.ok ? 'pass' : 'FAIL', r.name, r.detail ? `(${r.detail})` : '');
console.log(`Gate 2 written checks: ${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
