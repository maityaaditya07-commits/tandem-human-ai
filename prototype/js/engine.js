// The rules of the ride. No drawing here: act(state, action) returns the next state.
// Green needs two yeses. Writing a line, or accepting it, is a yes. The AI never says yes to fog.
import { ESSAY, CHAIR, SURE, TRAIL } from './content.js';
import { notes, pushbackFor, sentence, same, canConfirm, keepsAnyOf } from './language.js';

const S = ESSAY.say, K = ESSAY.counter;
export const who = b => b.yes.you && b.yes.ai ? 'both' : b.yes.you ? 'you' : b.yes.ai ? 'ai' : b.by;
export const resolved = b => !!b.cut || b.yes.you;
const line = (id, by, text, sure = null, how) => ({ id, by, text, sure, how: how || (by === 'you' ? 'yours' : 'aiOnly'), yes: { you: by === 'you', ai: by === 'ai' && sure !== 'fog' } });
const fact = id => ESSAY.evidence.find(e => e.id === id);
const road = (s, w, label) => s.road.push({ who: w, label });

export function start(ride, gear) {
  const s = { ride, gear, step: '', say: [], road: [] };
  if (ride === 'essay') {
    Object.assign(s, { step: 'claim', claim: null, evidence: [], hidden: false, judged: {}, objection: null, extra: null, counter: { key: null, shown: false, done: false }, say: [ESSAY.claim.ask] });
    if (gear === 'carry') carryOn(s);
  } else {
    Object.assign(s, { step: 'sort', pieces: CHAIR.sort.pieces.map(p => ({ id: p.id, text: p.text, who: 'you', sure: null, remark: null, sorted: null })), question: '', asker: 'you', own: '', offer: null, message: { text: '', draft: null, mixed: false }, notes: [], waited: false, say: [CHAIR.sort.ask] });
    if (gear === 'carry') { sortAll(s); draft(s); s.step = 'write'; s.say = [CHAIR.write.carry]; }
  }
  return s;
}

/* ---------- ride 1: the essay ---------- */
function layEvidence(s) {
  s.evidence = ESSAY.evidence.map(e => line(e.id, 'ai', e.text, e.sure));
  road(s, 'ai', 'Evidence');
  s.hidden = s.gear === 'coach';
  s.step = s.hidden ? 'judge' : 'check';
}
function carryOn(s) {
  if (!s.claim) { s.claim = line('claim', 'ai', ESSAY.claim.carry, 'solid'); road(s, 'ai', 'Claim'); s.counter = { key: 'church', shown: true, done: true }; }
  if (!s.evidence.length) layEvidence(s);
  if (s.hidden) essay.marks(s);
  if (!s.counter.done) addExtra(s);
  s.step = 'check'; s.say = [S.carry];
}
function openCounter(s) {
  s.counter.key ||= pushbackFor(s.claim.text);
  s.step = 'counter';
  if (s.gear === 'coach' && !s.counter.shown) s.say = [K.coachAsk];
  else { if (!s.counter.shown) road(s, 'ai', 'Pushback'); s.counter.shown = true; s.say = [K[s.counter.key].ask]; }
}
function addExtra(s) {
  s.counter.key ||= pushbackFor(s.claim.text);
  s.extra = line('extra', 'ai', K[s.counter.key].add, 'solid');
  s.counter.shown = s.counter.done = true; road(s, 'ai', 'Pushback');
}
const find = (s, id) => id === 'claim' ? s.claim : id === 'extra' ? s.extra : s.evidence?.find(b => b.id === id);
function fix(b) {
  const o = fact(b.id).options.find(x => x.id === 'fix');
  if (!o) return;
  b.text = o.text; b.sure = o.sure; b.yes.ai = true; b.fixed = true;
}
function afterCheck(s, said) { s.say = [said, ...(s.step === 'check' && s.evidence.every(resolved) && !s.counter.done ? [S.checked] : [])]; }

const essay = {
  claim(s, { text }) { if (s.step !== 'claim' || !text?.trim()) return; s.claim = line('claim', 'you', text.trim()); road(s, 'you', 'Claim'); layEvidence(s); s.say = [s.hidden ? ESSAY.judge.ask : S.evidence]; },
  example(s) { if (s.step !== 'claim') return; s.claim = line('claim', 'ai', ESSAY.claim.example, 'solid', 'kept'); s.claim.yes.you = true; road(s, 'both', 'Claim'); layEvidence(s); s.say = [s.hidden ? ESSAY.judge.ask : S.evidence]; },
  judge(s, { id, value }) { if (s.hidden && find(s, id)) s.judged[id] = value; },
  marks(s) {
    if (!s.hidden) return;
    s.hidden = false; s.step = 'check'; s.say = [S.marks];
    if (Object.keys(s.judged).length) road(s, 'you', 'Judging');
    for (const b of s.evidence) if (s.judged[b.id]) b.remark = fact(b.id).afterCoach[s.judged[b.id]];
  },
  open(s, { id }) {
    const b = s.evidence.find(x => x.id === id && !x.cut);
    if (b) s.say = [b.sure === 'own' ? S.yours : b.yes.you ? S.settled : b.fixed ? S.reworded : b.sure === 'fog' ? S.fog : fact(id).ask];
  },
  choose(s, { id, option }) {
    const b = s.evidence.find(x => x.id === id), o = b && !b.cut && fact(id).options.find(x => x.id === option);
    if (!o || b.by === 'you' && option !== 'cut') return; // your own wording is never swapped for the AI's
    if (option === 'cut') { b.before = structuredClone(b); b.cut = true; b.how = 'cut'; road(s, 'you', 'Cut'); return afterCheck(s, S.cut); }
    if (option === 'fix') { fix(b); b.how = 'changed'; } else b.how = 'kept';
    b.yes.you = true; road(s, 'both', 'Check'); afterCheck(s, option === 'fix' ? S.fixed : b.sure === 'dots' ? S.estimate : S.kept);
  },
  restore(s, { id }) { const i = s.evidence.findIndex(x => x.id === id && x.cut); if (i >= 0) { s.evidence[i] = s.evidence[i].before; s.say = [S.back]; } },
  reword(s, { id, text }) {
    const b = s.evidence.find(x => x.id === id);
    if (!b || b.cut || !text?.trim() || (b.by === 'you' ? text.trim() === b.text : same(text, b.text))) return;
    if (same(text, fact(id).text)) { Object.assign(b, line(id, 'ai', fact(id).text, fact(id).sure), { fixed: false }); s.say = [b.sure === 'fog' ? S.fog : fact(id).ask]; return; }
    Object.assign(b, line(id, 'you', text.trim(), 'own')); b.fixed = false; road(s, 'you', 'Reword'); afterCheck(s, S.yours);
  },
  yes(s, { id }) {
    const b = find(s, id);
    if (!b || b.cut || b.sure === 'fog' || b.yes.you) return;
    b.yes.you = true; b.how = b.fixed ? 'changed' : 'kept'; road(s, 'both', 'Yes'); s.say = [S.kept];
  },
  next(s) {
    if (s.step === 'judge') return essay.marks(s);
    if (s.step === 'check' && !s.counter.done) return openCounter(s);
    if (s.claim && !(s.step === 'counter' && !s.counter.done)) essay.finish(s);
  },
  object(s, { text }) {
    if (s.step !== 'counter' || s.counter.shown) return;
    const own = text?.trim();
    if (own) { s.objection = line('objection', 'you', own, 'own', 'against'); road(s, 'you', 'Objection'); }
    s.counter.shown = true; road(s, 'ai', 'Pushback'); s.say = [own ? K.mineAfter : K.mine];
  },
  widen(s) {
    if (s.step !== 'counter' || !s.counter.shown || s.counter.done) return;
    const mine = s.claim.by === 'ai';
    if (!mine && !canConfirm(s.claim.text)) { // the AI cannot say yes to this line, so it keeps to its own
      s.extra = line('extra', 'ai', K[s.counter.key].add, 'solid', 'kept'); s.extra.yes.you = true;
      s.counter.done = true; road(s, 'both', 'Pushback'); s.say = [K.beside]; return;
    }
    s.claim.added = s.counter.key; s.claim.text = `${sentence(s.claim.text)} ${K[s.counter.key].add}`;
    s.claim.yes = { you: true, ai: true }; s.claim.how = mine ? 'kept' : 'joined';
    s.counter.done = true; road(s, 'both', 'Claim'); s.say = [mine ? K.widenedMine : K.widened];
  },
  stand(s) {
    if (s.step !== 'counter' || !s.counter.shown || s.counter.done) return;
    const mine = s.claim.by === 'ai';
    if (mine) { s.claim.yes.you = true; s.claim.how = 'kept'; }
    s.counter.done = true; road(s, mine ? 'both' : 'you', 'Claim'); s.say = [mine ? K.stoodMine : K.stood];
  },
  reclaim(s, { text }) {
    if (!s.claim || !text?.trim() || (s.claim.by === 'you' ? text.trim() === s.claim.text : same(text, s.claim.text))) return;
    s.claim = line('claim', 'you', text.trim()); road(s, 'you', 'Claim'); s.say = [K.owned];
    if (s.step === 'counter' && s.counter.shown) s.counter.done = true;
  },
  tell(s) {
    if (s.step === 'claim') { s.claim = line('claim', 'ai', ESSAY.claim.ai, 'solid'); road(s, 'ai', 'Claim'); layEvidence(s); s.say = [S.toldClaim, ...(s.hidden ? [ESSAY.judge.ask] : [])]; }
    else if (s.step === 'judge') essay.marks(s);
    else if (s.step === 'check') { const todo = fixable(s);
      if (todo.length) { todo.forEach(fix); road(s, 'ai', 'Check'); s.say = [S.toldCheck]; }
      else if (!s.counter.done) { openCounter(s); if (!s.counter.shown) essay.object(s, {}); }
      else s.say = [S.nothing];
    }
    else if (s.step === 'counter' && !s.counter.done) { addExtra(s); s.say = [S.toldCounter]; }
  },
  finish(s) { if (!s.claim) return; s.from = s.step; s.hidden = false; s.step = 'done'; s.say = []; },
  back(s) { if (s.step === 'done') { s.step = s.from; s.say = [S.again]; } },
  gear(s, { gear }) {
    s.gear = gear;
    if (gear === 'carry') { const had = s.claim; carryOn(s); if (had) s.say = [S.gear.carry]; return; }
    if (s.hidden && gear !== 'coach') essay.marks(s);
    if (s.step === 'counter' && !s.counter.shown && gear === 'ride') return openCounter(s);
    s.say = [S.gear[gear]];
  },
};

export const fixable = s => s.evidence.filter(b => !resolved(b) && !b.fixed && fact(b.id).options.some(o => o.id === 'fix'));
const parts = s => [s.claim, s.extra, ...s.evidence, s.objection].filter(Boolean);
export const record = s => parts(s).map(b => ({ id: b.id, text: b.text, who: who(b), sure: b.sure, cut: !!b.cut, how: TRAIL.how[b.how] }));
export const waiting = s => parts(s).filter(b => !resolved(b)).length;
export function plan(s) {
  const out = [ESSAY.question, ''];
  for (const b of parts(s).filter(x => !x.cut)) {
    out.push(`- ${b.text}`, `  (${TRAIL.how[b.how]}.${b.sure === 'fog' ? ` ${TRAIL.warn}` : b.sure === 'own' ? ` ${TRAIL.warnOwn}` : b.sure ? ` ${SURE[b.sure]}.` : ''})`);
    const src = b.id === 'claim' ? [...(b.by === 'ai' ? ESSAY.claim.sources : []), ...(b.added ? K[b.added].sources : [])] : b.id === 'extra' ? K[s.counter.key].sources : b.sure !== 'own' && fact(b.id)?.sources;
    if (src) for (const x of src) out.push(`  ${x.name}: ${x.url}`);
  }
  return out.join('\n');
}

/* ---------- ride 2: the other chair ---------- */
export const messageWho = m => m.draft === null ? 'you' : m.text === m.draft ? 'ai' : 'both';
function sortOne(p, value) {
  const c = CHAIR.sort.pieces.find(x => x.id === p.id), agree = value === c.is;
  p.sorted = value; p.remark = agree ? c.right : c.wrong;
  p.sure = value === 'guessed' ? 'fog' : 'solid';
  p.who = agree && value === 'saw' ? 'both' : 'you';
}
const sortAll = s => s.pieces.filter(p => !p.sorted).forEach(p => sortOne(p, CHAIR.sort.pieces.find(x => x.id === p.id).is));
function draft(s) {
  const q = s.question.includes('?') ? s.question : CHAIR.swap.ai;
  const d = CHAIR.write.draft(q);
  if (s.message.text.trim()) { s.offer = d; s.say = [W.offered]; }
  else { s.message = { text: d, draft: d }; road(s, 'ai', 'Message'); s.say = [W.draftSay]; }
  if (s.question && !s.question.includes('?')) s.say.push(W.usedOwn);
  look(s);
}
const W = CHAIR.write;
const back = s => messageWho(s.message) === 'ai' ? W.draftSay : s.message.text.trim() ? W.returned : !s.question ? W.askNone : s.question.includes('?') ? W.ask : W.askPlain;
const look = s => { s.notes = s.gear === 'coach' ? [] : notes(s.message.text); };
const chair = {
  sort(s, { id, value }) { const p = s.pieces.find(x => x.id === id); if (!p || !['saw', 'guessed'].includes(value)) return; if (!p.sorted) road(s, 'you', 'Sorting'); sortOne(p, value); s.say = !s.pieces.every(x => x.sorted) ? [p.remark] : [s.pieces.every(x => x.sorted === CHAIR.sort.pieces.find(y => y.id === x.id).is) ? CHAIR.sort.agree : CHAIR.sort.differ]; },
  poke(s) { if (s.step === 'swap') s.say = [CHAIR.swap.locked]; },
  ask(s, { text }) { s.question = (text || '').trim(); s.asker = 'you'; s.own = s.question; },
  idea(s, { i }) {
    if (s.step !== 'swap') return;
    if (i === 'own') { if (s.own) { s.question = s.own; s.asker = 'you'; } return; }
    const t = CHAIR.swap.ideas[i]; if (t) { s.question = t; s.asker = 'both'; }
  },
  accept(s) {
    if (s.step !== 'write' || !s.offer) return;
    s.message = { text: `${s.message.text.trim()}\n\n${s.offer}`.trim(), draft: s.offer }; s.offer = null;
    road(s, 'both', 'Message'); s.say = [W.added]; look(s);
  },
  type(s, { text }) {
    if (s.step !== 'write') return;
    const was = messageWho(s.message);
    if (!s.message.text && text) road(s, 'you', 'Message');
    const { draft } = s.message, keeps = draft !== null && text.trim() && (text === draft || keepsAnyOf(draft, text));
    s.message = { text, draft: keeps ? draft : null };
    if (was === 'ai' && messageWho(s.message) !== 'ai') s.say = [keeps ? W.mixed : back(s)];
    else if (s.say[0] === W.empty && text.trim()) s.say = [back({ ...s, message: { text: '', draft: null } })];
    look(s);
  },
  read(s) { if (!s.message.text.trim()) s.say = [CHAIR.write.empty]; else { s.notes = notes(s.message.text); s.say = [W.noticed]; } },
  next(s) {
    if (s.step === 'sort') { s.step = 'swap'; s.say = [CHAIR.swap.ask]; }
    else if (s.step === 'swap') { if (s.question && s.asker !== 'ai') road(s, s.asker, 'Question'); s.step = 'write'; s.say = [back(s), ...(s.gear === 'coach' ? [W.quiet] : [])]; }
    else if (s.step === 'write') { if (s.message.text.trim()) chair.leave(s, false); else s.say = [CHAIR.write.empty]; }
  },
  wait(s) { if (s.step === 'write') chair.leave(s, true); },
  leave(s, waited) { s.waited = waited; s.had = s.gear; s.gear = 'alone'; s.step = 'leave'; s.say = [leaveLine(s)]; },
  back(s) { if (s.step === 'leave') { s.step = 'write'; s.gear = s.had; s.waited = false; s.say = [back(s)]; look(s); } },
  tell(s) {
    if (s.step === 'sort') { sortAll(s); road(s, 'ai', 'Sorting'); s.say = [CHAIR.sort.told]; }
    else if (s.step === 'swap') { if (!s.question) { s.question = CHAIR.swap.ai; s.asker = 'ai'; road(s, 'ai', 'Question'); } s.say = [CHAIR.swap.suggest(CHAIR.swap.ai)]; }
    else if (s.step === 'write') { const w = messageWho(s.message); if (w === 'you') draft(s); else s.say = [w === 'ai' ? W.draftSay : W.mixed]; }
  },
  gear(s, { gear }) {
    if (s.step === 'leave') return;
    s.gear = gear;
    if (gear === 'carry' && !s.message.text.trim()) { sortAll(s); draft(s); s.step = 'write'; s.say = [W.carry]; return; }
    look(s); s.say = [gear === 'carry' ? W.left : ESSAY.say.gear[gear], ...(s.step === 'write' && gear === 'coach' ? [CHAIR.write.quiet] : [])];
  },
};

export const leaveLine = s => !s.waited ? CHAIR.leave.line : !s.message.text.trim() ? CHAIR.leave.waitNone : messageWho(s.message) === 'ai' ? CHAIR.leave.waitDraft : CHAIR.leave.waitLine;
const INTERNAL = new Set(['leave']);
export function act(state, action) {
  const set = state.ride === 'essay' ? essay : chair;
  if (!Object.hasOwn(set, action?.do) || (set === chair && INTERNAL.has(action.do))) return state;
  const s = structuredClone(state);
  set[action.do](s, action);
  return s;
}
