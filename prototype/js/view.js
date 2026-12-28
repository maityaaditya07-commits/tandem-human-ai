// State in, HTML out. No state is kept here and nothing here decides a rule.
import { START, FILM, GEARS, DEAL, TELL, ESSAY, CHAIR, TRAIL, MEMORY, NAV, WHO, SURE } from './content.js';
import { who, record, waiting, messageWho, resolved, fixable, leaveLine } from './engine.js';
import { pose, bikeSvg } from './bike.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const data = o => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
// Every control carries the action it performs and a key that survives re-drawing.
const button = (name, o, cls = '') => `<button type="button" class="${cls}"${data({ key: [o.do, o.id, o.option, o.gear, o.i].filter(v => v !== undefined).join('-'), ...o })}>${esc(name)}</button>`;
const BLACK = 'main';
const S = ESSAY.say, K = ESSAY.counter, N = ESSAY.next;

const inks = '<span class="ink ai" aria-hidden="true"></span><span class="ink you" aria-hidden="true"></span>';
const tag = (w, sure) => `<p class="tags"><b class="who">${WHO[w]}</b>${sure ? `<span>${esc(sure)}</span>` : ''}</p>`;
function block({ id, w, sure, label, text, cut, cls = '', after = '' }) {
  return `<article class="block ${cls}" tabindex="-1"${data({ id, who: w, sure: sure || undefined, cut: cut ? 1 : undefined, key: `block-${id}` })}>
    <div class="slab">${inks}<div class="words" data-voice="${w}">${text}</div>${tag(w, cut ? TRAIL.how.cut : label)}</div>${after}</article>`;
}
const words = t => `<p>${esc(t)}</p>`;
const field = (key, label, value, rows, extra = '') => `<label class="field"><span>${esc(label)}</span><textarea rows="${rows}" data-key="${key}" data-field="${key}" ${extra}>${esc(value)}</textarea></label>`;
const draftOf = (ui, key, value = '') => ui.drafts?.[key] ?? value;
const editor = (ui, id, label, value) => `<form class="editor" data-form="${id}">${field(`edit-${id}`, label, draftOf(ui, `edit-${id}`, value), 3)}<div class="row"><button class="${BLACK}" data-key="save-${id}">${esc(ESSAY.save)}</button>${button(ESSAY.cancel, { do: 'ui-cancel', id })}</div></form>`;
const sources = list => `<ul class="sources">${list.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a></li>`).join('')}</ul>`;

/* ---------- before the ride ---------- */
function gearsPage(ui) {
  const essay = ui.ride === 'essay', now = ui.gear;
  const list = (side, w) => `<div class="deal-side"><div class="slab" data-who="${w}">${inks}<h2>${esc(side.head)}</h2><ul data-voice="${w}">${side.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div></div>`;
  return `<section class="gears">
    ${essay ? '' : block({ id: 'said', w: 'you', text: words(CHAIR.said), cls: 'said' })}
    <h1 tabindex="-1">${esc(essay ? DEAL.ask : DEAL.chairAsk)}</h1>
    <fieldset class="gear-cards"><legend class="sr">${esc(DEAL.ask)}</legend>${Object.entries(GEARS).map(([id, g]) => `<label class="gear-card"><input type="radio" name="gear" value="${id}" data-key="pick-${id}" data-do="ui-pick"${id === now ? ' checked' : ''}>
      <span class="art" data-bike="${id}">${bikeSvg(pose(0.9, id), 'aria-hidden="true"')}</span><strong>${esc(g.name)}${id === now ? ` <em class="on">✓ ${esc(DEAL.on)}</em>` : ''}</strong><span>${esc(g[ui.ride])}</span></label>`).join('')}</fieldset>
    ${essay ? `<div class="deal">${list(DEAL.ai, 'ai')}${list(DEAL.you, 'you')}</div>` : ''}
    <div class="row centre">${button(DEAL.go, { do: 'ui-start' }, BLACK)}</div></section>`;
}

/* ---------- ride 1 ---------- */
function claimBlock(s, ui) {
  if (!s.claim) return `<form class="claim-form" data-form="new-claim"><div class="slab" data-who="you">${inks}${field('new-claim', ESSAY.claim.label, draftOf(ui, 'new-claim'), 2)}</div>
    <div class="row"><button class="${BLACK}" data-key="write-claim">${esc(ESSAY.claim.done)}</button>${button(ESSAY.claim.use, { do: 'example' })}</div></form>`;
  const b = s.claim, w = who(b);
  if (ui.editing === 'claim') return `<div class="slab" data-who="you">${inks}${editor(ui, 'claim', ESSAY.claim.label, b.text)}</div>`;
  const acts = [!b.yes.you && button(ESSAY.sayYes, { do: 'yes', id: 'claim' }), s.step !== 'counter' && s.step !== 'judge' && button(ESSAY.change, { do: 'ui-edit', id: 'claim' })].filter(Boolean);
  return block({ id: 'claim', w, sure: w === 'you' ? null : b.sure, label: b.by === 'ai' && b.sure ? SURE[b.sure] : '', text: words(b.text), cls: 'claim', after: (acts.length ? `<div class="row">${acts.join('')}</div>` : '') + (b.by === 'ai' ? sources(ESSAY.claim.sources) : '') });
}
function judgeBlock(b, s) {
  return `<article class="block plain" data-id="${b.id}" data-who="ai" tabindex="-1" data-key="block-${b.id}"><div class="slab">${inks}<div class="words" data-voice="ai">${words(b.text)}</div>${tag('ai')}</div>
    <fieldset class="choices"><legend class="sr">${esc(b.text)}</legend>${ESSAY.judge.options.map(([v, n]) => `<label><input type="radio" name="judge-${b.id}" value="${v}" data-key="judge-${b.id}-${v}" data-do="judge" data-id="${b.id}"${s.judged[b.id] === v ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</fieldset></article>`;
}
function evidenceBlock(b, ui, col) {
  const e = ESSAY.evidence.find(x => x.id === b.id), w = who(b), open = ui.open === b.id;
  const src = b.sure !== 'own';
  let panel = '';
  let after = b.remark && !resolved(b) ? `<p class="remark" data-voice="ai">${esc(b.remark)}</p>` : '';
  if (b.cut) after += `<div class="row">${button(ESSAY.putBack, { do: 'restore', id: b.id })}</div>`;
  else if (ui.editing === b.id) after += `<div class="slab" data-who="you">${inks}${editor(ui, b.id, ESSAY.reword, b.text)}</div>`;
  else {
    const opts = b.yes.you ? [] : b.fixed ? [button(ESSAY.sayYes, { do: 'yes', id: b.id }, BLACK), button('Cut it', { do: 'choose', id: b.id, option: 'cut' })] : e.options.map((o, i) => button(o.name, { do: 'choose', id: b.id, option: o.id }, i ? '' : BLACK));
    const rest = b.yes.you ? [button('Cut it', { do: 'choose', id: b.id, option: 'cut' })] : [];
    after += `<div class="row"><button type="button" class="${resolved(b) ? 'quiet' : BLACK}" data-key="open-${b.id}" data-do="ui-open" data-id="${b.id}" aria-expanded="${open}" aria-controls="panel-${b.id}">${esc(open ? ESSAY.close : resolved(b) ? ESSAY.again : ESSAY.open)}</button></div>`;
    // One panel for all three, straight after its own block in reading order, full width on a wide screen.
    if (open) panel = `<div class="panel check" id="panel-${b.id}" data-col="${col}"><div>${src ? `<p data-voice="ai">${esc(e.passage)}</p>${sources(e.sources)}` : `<p data-voice="ai">${esc(S.yours)}</p>`}</div>
      <div>${opts.length && !b.fixed ? `<p class="ask" data-voice="ai">${esc(e.ask)}</p>` : ''}<div class="options">${[...opts, ...rest].join('')}${button(ESSAY.reword, { do: 'ui-edit', id: b.id }, 'quiet')}</div></div></div>`;
  }
  return block({ id: b.id, w, sure: b.sure, label: SURE[b.sure], text: words(b.text), cut: b.cut, after }) + panel;
}
function counterPart(s, ui) {
  if (s.step !== 'counter' && !s.objection && !s.extra) return '';
  const c = K[s.counter.key]; let h = '';
  if (s.objection) h += block({ id: 'objection', w: 'you', sure: 'own', label: `${TRAIL.against}. ${SURE.own}`, text: words(s.objection.text) });
  if (s.extra) h += block({ id: 'extra', w: who(s.extra), sure: s.extra.sure, label: SURE.solid, text: words(s.extra.text), after: `<div class="panel">${words(c.text)}${sources(c.sources)}${s.extra.yes.you ? '' : `<div class="row">${button(ESSAY.sayYes, { do: 'yes', id: 'extra' })}</div>`}</div>` });
  else if (s.step === 'counter' && !s.counter.shown) h += `<form class="claim-form" data-form="object"><div class="slab" data-who="you">${inks}${field('object', K.coachLabel, draftOf(ui, 'object'), 2)}</div>
      ${ui.hint ? `<p class="remark" data-voice="ai">${esc(K.hints[s.counter.key])}</p>` : ''}<div class="row"><button class="${BLACK}" data-key="send-object">${esc(K.submit)}</button>${ui.hint ? '' : button(K.hint, { do: 'ui-hint' })}</div></form>`;
  else if (s.step === 'counter') h += block({ id: 'pushback', w: 'ai', sure: 'solid', label: SURE.solid, text: words(c.text), after: `${sources(c.sources)}${s.counter.done ? '' : `<div class="options">${button(K.widen, { do: 'widen' }, BLACK)}${button(K.stand, { do: 'stand' })}${button(K.own, { do: 'ui-edit', id: 'claim' }, 'quiet')}</div>`}` });
  return `<div class="counter">${h}</div>`;
}
const essayPage = (s, ui) => `<section class="essay" data-step="${s.step}"><h1 tabindex="-1">${esc(ESSAY.question)}</h1>${claimBlock(s, ui)}${counterPart(s, ui)}
  ${s.evidence.length ? `<div class="evidence">${s.evidence.map((b, i) => s.hidden ? judgeBlock(b, s) : evidenceBlock(b, ui, i)).join('')}</div>` : ''}</section>`;

/* ---------- ride 2 ---------- */
const chairArt = '<svg viewBox="0 0 150 210" aria-hidden="true"><g fill="none" stroke="#000" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M28 10 34 110 32 200M34 110H120L124 200M28 10H60L64 110M50 110 52 160M106 110 108 160"/></g></svg>';
function chairPage(s, ui) {
  if (s.step === 'sort') return `<section class="chair" data-step="sort"><h1 tabindex="-1">${esc(CHAIR.sort.title)}</h1><div class="pieces">${s.pieces.map(p => {
    const c = CHAIR.sort;
    return block({ id: p.id, w: p.who, sure: p.sure, label: c.tags[p.sorted] || '', text: words(p.text), after: `<fieldset class="choices"><legend class="sr">${esc(p.text)}</legend>${['saw', 'guessed'].map(v => `<label><input type="radio" name="sort-${p.id}" value="${v}" data-key="sort-${p.id}-${v}" data-do="sort" data-id="${p.id}"${p.sorted === v ? ' checked' : ''}><span>${esc(c[v])}</span></label>`).join('')}</fieldset>${p.remark ? `<p class="remark" data-voice="ai">${esc(p.remark)}</p>` : ''}` });
  }).join('')}</div></section>`;
  if (s.step === 'swap') return `<section class="chair" data-step="swap"><h1 tabindex="-1">${esc(CHAIR.swap.title)}</h1><div class="riya"><div class="empty">${chairArt}</div>
    <div class="guesses">${CHAIR.swap.guesses.map((g, i) => `<button type="button" class="guess" data-key="poke-${i}" data-do="poke" data-i="${i}"><span class="ink ai" aria-hidden="true"></span><span class="words" data-voice="ai">${esc(g)}</span><small>${WHO.ai}: ${SURE.fog}</small></button>`).join('')}</div></div>
    <form class="hope" data-form="ask"><p data-voice="ai">${esc(CHAIR.swap.turn)}</p><div class="slab" data-id="question" data-who="${s.asker}">${inks}${field('ask', CHAIR.swap.label, s.question, 1)}<p class="tags"><b class="who" data-live="asker">${WHO[s.asker]}</b></p></div>
    <div class="row">${CHAIR.swap.ideas.map((t, i) => button(t, { do: 'idea', i })).join('')}${s.own && s.asker !== 'you' ? button(CHAIR.swap.putBack(s.own), { do: 'idea', i: 'own' }, 'quiet') : ''}</div></form></section>`;
  if (s.step === 'write') return `<section class="chair" data-step="write"><h1 tabindex="-1">${esc(CHAIR.write.title)}</h1>${s.question ? `<p class="reminder" data-voice="you">${esc(CHAIR.write[s.question.includes('?') ? 'question' : 'typed'](s.question))}</p>` : ''}
    <div class="letter"><div class="slab" data-id="message" data-who="${messageWho(s.message)}">${inks}${field('type', CHAIR.write.label, s.message.text, 7)}<p class="tags"><b class="who" data-live="who">${WHO[messageWho(s.message)]}</b></p></div>
    <aside class="notes" aria-label="Notes from the AI">${s.offer ? `<div class="offered"><div class="slab" data-who="ai">${inks}<div class="words" data-voice="ai">${words(s.offer)}</div>${tag('ai')}</div>${button(CHAIR.write.accept, { do: 'accept' })}</div>` : ''}<div data-live="notes">${notesHtml(s.notes)}</div></aside></div></section>`;
  const L = CHAIR.leave, w = messageWho(s.message);
  return `<section class="leave"><div class="seat"><div class="bike" data-bike="alone">${bikeSvg(pose(0.9, 'alone'), 'role="img" aria-label="The tandem with its back seat empty."')}</div></div>
    <div><h1 tabindex="-1">${esc(s.waited ? L.waitTitle : L.title)}</h1><p class="line" data-voice="ai">${esc(leaveLine(s))}</p>
    ${s.message.text.trim() ? block({ id: 'letter', w, text: s.message.text.split(/\n+/).map(words).join('') }) : ''}${w === 'ai' && s.message.text.trim() && !s.waited ? `<p class="remark" data-voice="ai">${esc(L.blue)}</p>` : ''}
    <div class="row">${s.message.text.trim() ? button(ui.copied ? L.copied : L.copy, { do: 'ui-copy' }, BLACK) : ''}${button(s.message.text.trim() ? L.back : L.backNone, { do: 'back' })}${button(TRAIL.again, { do: 'ui-home' }, 'quiet')}</div></div></section>`;
}
export const notesHtml = list => list.map(n => `<p class="note" data-voice="ai">${esc(n)}</p>`).join('');

/* ---------- the end of ride 1 ---------- */
function donePage(s, ui) {
  const left = waiting(s), R = TRAIL.remember;
  return `<section class="done"><h1 tabindex="-1">${esc(TRAIL.title)}</h1>${roadHtml(s.road, true)}
    <ul class="record">${record(s).map(r => `<li data-who="${r.who}"${r.cut ? ' data-cut="1"' : ''}${r.sure ? ` data-sure="${r.sure}"` : ''}><span class="chip">${inks}<b class="who">${WHO[r.who]}</b></span><span class="t" data-voice="${r.who}">${esc(r.text)}</span><span class="how">${esc(r.how)}${r.sure === 'fog' && !r.cut ? `. ${esc(TRAIL.warn)}` : r.sure === 'own' ? `. ${esc(TRAIL.warnOwn)}` : ''}</span></li>`).join('')}</ul>
    <p class="left">${esc(left ? TRAIL.left(left) : TRAIL.none)} ${esc(START.green)}</p>
    <div class="row">${button(ui.copied ? TRAIL.copied : TRAIL.copy, { do: 'ui-copy' }, BLACK)}${button(TRAIL.back, { do: 'back' })}${button(TRAIL.again, { do: 'ui-home' }, 'quiet')}</div>
    ${ui.offer === 'gone' ? '' : `<div class="offer" data-voice="ai">${['kept', 'dropped'].includes(ui.offer) ? `<p>${esc(R[ui.offer])}</p>` : `<p>${esc(R.ask)} “${esc(GEARS[s.gear].name)}”</p><div class="row">${button(R.yes, { do: 'ui-remember' })}${button(R.no, { do: 'ui-decline' })}</div>`}</div>`}</section>`;
}

export function roadHtml(road, big) {
  return `<ol class="road${big ? ' big' : ''}" aria-label="Who did each stretch">${road.map(r => `<li data-who="${r.who}"><span><b>${WHO[r.who]}</b><i>${esc(r.label)}</i></span></li>`).join('')}${big ? '' : '<li class="ahead" aria-hidden="true"></li>'}</ol>`;
}
function dock(s, ui) {
  const b = [];
  if (s.ride === 'essay') {
    if (s.step === 'judge') b.push(button(ESSAY.judge.done, { do: 'marks' }, BLACK));
    if (s.step === 'check') b.push(button(s.counter.done ? N.finish : s.evidence.every(resolved) ? N.counter : N.skip, { do: 'next' }, s.evidence.every(resolved) ? BLACK : ''));
    if (s.step === 'counter' && s.counter.done) b.push(button(N.finish, { do: 'next' }, BLACK));
  } else {
    if (s.step === 'sort') b.push(button(CHAIR.sort.next, { do: 'next' }, s.pieces.every(p => p.sorted) ? BLACK : ''));
    if (s.step === 'swap') b.push(button(CHAIR.swap.next, { do: 'next' }, BLACK));
    if (s.step === 'write') b.push(button(CHAIR.write.next, { do: 'next' }, BLACK), s.gear === 'coach' ? button(CHAIR.write.askNotes, { do: 'read' }) : '', button(CHAIR.write.wait, { do: 'wait' }));
  }
  if (!(s.ride === 'essay' && s.counter.done)) b.push(button(TELL, { do: 'tell' }));
  else if (s.step === 'check' && fixable(s).length) b.push(button(TELL, { do: 'tell' }));
  return `<div class="dock"><div class="bike" data-bike="${s.gear}">${bikeSvg(pose(ui.angle || 0.7, s.gear), `role="img" aria-label="${esc(GEARS[s.gear]?.name || '')}"`)}</div>
    <div class="talk"><div class="slab" data-who="ai">${inks}<div class="say" data-voice="ai">${s.say.map(words).join('')}</div></div><div class="row">${b.join('')}</div></div></div>${roadHtml(s.road)}`;
}
export function topBar(s, ui) {
  const riding = ui.page === 'ride' && s && !['done', 'leave'].includes(s.step);
  return `<a class="mark" href="#" data-key="home" data-do="ui-home"><span data-voice="ai">tan</span><span data-voice="you">dem</span></a>
    ${riding ? `<div class="gearbox" role="group" aria-label="${esc(DEAL.ask)}">${Object.entries(GEARS).map(([id, g]) => `<button type="button" data-key="gear-${id}" data-do="gear" data-gear="${id}" aria-pressed="${s.gear === id}">${s.gear === id ? '✓ ' : ''}${esc(g.name)}</button>`).join('')}</div>` : ''}
    <div class="right">${button(ui.still ? FILM.move : FILM.still, { do: 'ui-still' }, 'quiet')}${button(MEMORY.open, { do: 'ui-memory' }, 'quiet')}${ui.page === 'start' ? '' : button(NAV.restart, { do: 'ui-home', i: 'top' }, 'quiet')}</div>`;
}
export const memoryPanel = ui => `<h2>${esc(MEMORY.title)}</h2>${ui.remembered ? `<p data-voice="ai">${esc(MEMORY.item(ui.remembered))}</p><fieldset class="choices"><legend>${esc(MEMORY.change)}</legend>${Object.entries(GEARS).map(([id, g]) => `<label><input type="radio" name="mem" value="${id}" data-key="mem-${id}" data-do="ui-change"${id === ui.remembered ? ' checked' : ''}><span>${esc(g.name)}</span></label>`).join('')}</fieldset>` : `<p data-voice="ai">${esc(MEMORY.empty)}</p>`}
  <div class="row">${ui.remembered ? button(MEMORY.forget, { do: 'ui-forget' }) : ''}${button(MEMORY.close, { do: 'ui-close-memory' }, BLACK)}</div>`;

export function screen(s, ui) {
  if (ui.page === 'start') return ''; // the scroll journey in film.js is the first page
  if (ui.page === 'gears') return gearsPage(ui);
  if (s.ride === 'essay') return s.step === 'done' ? donePage(s, ui) : essayPage(s, ui) + dock(s, ui);
  return s.step === 'leave' ? chairPage(s, ui) : chairPage(s, ui) + dock(s, ui);
}
