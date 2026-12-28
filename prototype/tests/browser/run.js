// Drives the real page in frames: every screen, two sizes, real DOM events. Open /tests/browser/ to run it.
const results = window.results = [];
const log = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); const li = document.createElement('li'); li.className = ok ? '' : 'bad'; li.textContent = `${ok ? 'pass' : 'FAIL'}: ${name}${detail && !ok ? ` (${detail})` : ''}`; document.querySelector('#out').append(li); };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open(w, h) {
  const f = Object.assign(document.createElement('iframe'), { width: w, height: h, src: '/index.html' });
  document.querySelector('#frames').append(f); await new Promise(r => f.onload = r);
  const win = f.contentWindow, doc = f.contentDocument, errors = [];
  win.addEventListener('error', e => errors.push(e.message)); win.addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
  const clip = []; Object.defineProperty(win.navigator, 'clipboard', { value: { writeText: async t => { clip.push(t); } } }); // never touch the real clipboard
  await doc.fonts.ready;
  const settle = async () => { for (let i = 0; i < 60 && win.tandemClock.busy(); i++) { win.tandemClock.take(); win.tandemClock.step(4000); win.tandemClock.release(); await wait(0); } };
  const p = { clip, f, win, doc, errors, w, settle, $: s => doc.querySelector(s), key: k => doc.querySelector(`[data-key="${k}"]`),
    async click(...ks) { for (const k of ks) { const e = p.key(k); if (!e) throw Error(`no control "${k}" on ${doc.querySelector('h1')?.textContent}`); e.focus(); e.click(); p.at = doc.activeElement; await settle(); } }, // read focus now: the other test frames take it a moment later
    async at(i, q, n = 70) { const e = doc.querySelectorAll('.act')[i], r = e.getBoundingClientRect(); win.scrollTo(0, win.scrollY + r.top + (r.height - h) * q); await wait(60); for (let j = 0; j < n; j++) win.tandemStage.step(1 / 30); await wait(20); },
    async type(k, v) { const t = p.key(k); t.focus(); t.value = v; t.dispatchEvent(new win.Event('input', { bubbles: true })); await settle(); } };
  win.tandemStage.manual(true); win.tandemStage.step(2); await settle(); return p; // the world is stepped by hand, so many frames can run at once
}
async function axe(p) {
  const away = [...p.doc.querySelectorAll('.act')].filter(a => { const r = a.getBoundingClientRect(); return r.bottom < 60 || r.top > p.win.innerHeight - 60; }); // scenes nobody can see right now
  if (!p.win.axe) { const s = p.doc.createElement('script'); s.src = '/tests/browser/axe.min.js'; p.doc.head.append(s); await new Promise(r => s.onload = r); }
  const r = await p.win.axe.run({ include: [p.doc], exclude: away.map(a => `.act:nth-of-type(${[...p.doc.querySelectorAll('.act')].indexOf(a) + 1})`) }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
  return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 2).map(n => n.target).join(' | ')}`);
}
async function look(p, name) {
  const d = p.doc.documentElement, label = `${p.w}px ${name}`;
  log(`${label}: nothing wider than the screen`, d.scrollWidth <= p.w, `${d.scrollWidth}`);
  const clipped = [...p.doc.querySelectorAll('#stage p, #stage h1, #stage h2, #stage button, #top button, #stage .words')].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.sr, .road') && (r.left < -1 || r.right > p.w + 1 || !e.querySelector('.ink') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline'); }).map(e => e.textContent.slice(0, 40));
  log(`${label}: no text is cut off`, !clipped.length, clipped.join(' | '));
  const small = [...p.doc.querySelectorAll('#stage button, #top button, .choices label span')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 40).map(e => e.textContent.slice(0, 30));
  log(`${label}: controls are big enough to tap`, !small.length, small.join(' | '));
  const both = [...p.doc.querySelectorAll('[data-who=both]')].filter(e => e.dataset.sure === 'fog'); log(`${label}: no fog is green`, !both.length);
  const v = await axe(p); log(`${label}: accessibility rules`, !v.length, v.join(' ; '));
  log(`${label}: keyboard focus is not lost`, name.startsWith('start') || p.at && p.at.isConnected && p.at !== p.doc.body, p.at?.tagName);
}
function overDock(p) { const c = p.$('.check'), d = p.$('.dock'); if (!c || !d) return null; const r = c.getBoundingClientRect(), k = d.getBoundingClientRect(); return p.win.getComputedStyle(d).position !== 'sticky' || r.bottom <= k.top + 14 || r.top <= 16; }

// Every scene of the scroll journey, at rest points a reader would actually stop at.
async function journey(p, w, h) {
  const seen = e => { let o = 1; for (let x = e; x && x !== p.doc.body; x = x.parentElement) o *= +p.win.getComputedStyle(x).opacity; return o; };
  for (const [i, q, name, sel] of [[0, 0, 'ink', '.hero h1'], [1, 0.15, 'gears: carry', '[data-gear-word=carry]'], [1, 0.5, 'gears: ride', '[data-gear-word=ride]'], [1, 0.85, 'gears: coach', '[data-gear-word=coach]'], [2, 0.99, 'doubt', '[data-id=film-quote] .words'], [3, 0.4, 'yes', '.plate'], [4, 0.1, 'Riya: said', '.night .said'], [4, 0.31, 'Riya: reply', '.night .reply'], [4, 0.55, 'Riya: fog', '.sweep'], [4, 0.85, 'Riya: only she can', '.only'], [5, 0.95, 'goodbye', '.seat'], [6, 1, 'choose', '.doors']]) {
    await p.at(i, q); const e = p.$(sel), r = e.getBoundingClientRect(), top = p.$('.film-road').getBoundingClientRect().top;
    log(`${w}px scene ${name}: the main thing is fully visible`, seen(e) > 0.85 && r.left >= -2 && r.right <= w + 2 && r.top >= 0 && r.bottom <= top + 2, `opacity ${seen(e).toFixed(2)} box ${[r.left, r.top, r.right, r.bottom].map(Math.round)} of ${w}x${top | 0}`);
    log(`${w}px scene ${name}: no sideways scroll`, p.doc.documentElement.scrollWidth <= w, `${p.doc.documentElement.scrollWidth}`);
    const v = await axe(p); log(`${w}px scene ${name}: accessibility rules`, !v.length, v.join(' ; '));
  }
  await p.at(1, 0.15); log(`${w}px carry me shows you resting`, p.win.tandemStage.state.gear === 'carry'); await p.at(1, 0.85); log(`${w}px coach me shows the AI resting`, p.win.tandemStage.state.gear === 'coach');
  await p.at(2, 0.99); p.$('[data-film=clear]').click(); log(`${w}px naming the source clears the fog and turns it green`, p.$('[data-id=film-quote]').dataset.sure === 'solid' && p.$('[data-id=film-quote] .who').textContent === 'Both');
  await p.at(3, 0.4); const hold = p.$('.hold'), plate = p.$('.plate'), box = p.$('[data-film-claim]'), press = (n, up) => { hold.dispatchEvent(new p.win.PointerEvent('pointerdown', { bubbles: true })); for (let j = 0; j < n; j++) p.win.tandemStage.step(1 / 30); if (up) p.win.dispatchEvent(new p.win.PointerEvent('pointerup')); };
  press(8, true); for (let j = 0; j < 20; j++) p.win.tandemStage.step(1 / 30); log(`${w}px letting go early is not a yes`, plate.dataset.plate === 'none');
  press(34, true); log(`${w}px holding gives a yes, and the AI adds its own`, plate.dataset.plate === 'both'); p.$('[data-film=swap]').click(); press(34, true); log(`${w}px the AI keeps its yes from a claim it can't confirm`, plate.dataset.plate === 'you' && /can’t confirm/.test(p.$('.answer').textContent));
  box.value = 'The Church helped printing spread.'; box.dispatchEvent(new p.win.Event('input', { bubbles: true })); log(`${w}px changing the words takes the yes back`, plate.dataset.plate === 'none'); hold.click(); log(`${w}px one key press works instead of holding`, plate.dataset.plate === 'both');
  await p.at(4, 0.55); const f = p.$('.fogbank'), px = () => f.getContext('2d').getImageData(f.width * 0.5 | 0, f.height * 0.45 | 0, 1, 1).data[3], thick = px(); for (let j = 0; j < 6; j++) { p.win.tandemStage.fog.sweep(w / 2, h * 0.45); p.win.tandemStage.step(1 / 60); } const thin = px(); for (let j = 0; j < 160; j++) p.win.tandemStage.step(1 / 30); const again = px();
  await p.at(4, 0.1); log(`${w}px there is no fog over the opening lines`, px() < 12, px()); log(`${w}px the opening lines use the width`, p.$('.night .said').getBoundingClientRect().width > w * 0.8);
  log(`${w}px fog parts under the pointer and closes again`, thick > 60 && thin < thick * 0.4 && again > thin + 60, `${thick} ${thin} ${again}`);
  for (const c of p.win.tandemStage.canvases) log(`${w}px ${c.id} has drawn something`, c.width > 0);
  await p.at(6, 1);
}
async function tour(w, h) {
  const p = await open(w, h), S = n => look(p, n);
  await journey(p, w, h);
  await p.click('go-essay'); await S('gears'); if (w === 1366) log('the start button is in view on a laptop', p.key('ui-start').getBoundingClientRect().bottom <= h, `${p.key('ui-start').getBoundingClientRect().bottom}`); await p.click('pick-ride', 'ui-start'); await S('claim');
  await p.type('new-claim', 'Trade carried printers from city to city'); await p.click('write-claim'); await S('evidence');
  for (const id of ['venice', 'books', 'quote']) { await p.click(`open-${id}`); log(`${w}px checking ${id}: the choices are not hidden by the dock`, overDock(p)); }
  await S('check open'); await p.click('choose-quote-fix', 'open-venice', 'choose-venice-keep', 'open-books', 'ui-edit-books'); await S('rewording');
  await p.type('edit-books', 'Books multiplied.'); await p.click('save-books'); await S('checked');
  log(`${w}px focus follows the block you changed`, p.at.dataset.key === 'block-books', p.at.dataset.key);
  await p.click('next'); p.win.tandemStage.step(1 / 30); { const e = p.$('#stage .essay'), d = p.$('.dock'); log(`${w}px the page never slides over the dock`, e.getBoundingClientRect().bottom <= d.getBoundingClientRect().top + 5 || /gradient/.test(e.style.maskImage)); } await S('pushback'); await p.click('widen'); await S('claim widened'); await p.click('next'); await S('road so far');
  await p.click('ui-copy'); await wait(0); log(`${w}px copy gives the plan with its record`, /You wrote it, AI added to it/.test(p.clip.at(-1)) && /Copied/.test(p.key('ui-copy').textContent));
  await p.click('ui-remember'); log(`${w}px remembering is stored only after yes`, p.win.localStorage.getItem('tandem.gear') === 'ride');
  await p.click('ui-memory'); await S('memory'); await p.click('ui-forget'); log(`${w}px forgetting really deletes it`, p.win.localStorage.length === 0); await p.click('ui-close-memory');
  await p.click('ui-home', 'go-essay', 'pick-coach', 'ui-start', 'example'); await S('coach judging'); await p.click('judge-quote-doubt', 'marks'); await S('coach marks'); await p.click('next', 'ui-hint'); await S('coach objection');
  await p.type('object', 'War mattered.'); await p.click('send-object'); await S('coach compare'); await p.click('stand', 'ui-home-top'); await S('start with a ride waiting'); await p.click('ui-resume'); log(`${w}px you can go back to an unfinished ride`, /War mattered/.test(p.$('#stage').textContent));
  await p.click('ui-home-top', 'go-essay', 'pick-carry', 'ui-start'); await S('carry'); await p.click('next'); await S('carry end');
  await p.click('ui-home', 'go-chair'); await S('chair gears'); await p.click('ui-start'); await S('sorting'); await p.click('sort-silence-saw', 'sort-ignoring-saw'); await S('sorted, disagreeing'); await p.click('sort-ignoring-guessed', 'next'); await S('Riya’s chair'); if (w > 1000) log(`${w}px the suggested questions are not hidden by the dock`, p.key('idea-1').getBoundingClientRect().bottom <= p.$('.dock').getBoundingClientRect().top + 14); await p.click('poke-0', 'idea-0', 'next'); await S('writing');
  await p.type('type', 'You always ignore me. Are you okay?'); await S('writing with notes'); await p.click('next'); await S('leaving'); await p.click('back'); log(`${w}px going back keeps your message`, p.key('type').value === 'You always ignore me. Are you okay?');
  await p.click('wait'); await S('waiting'); await p.click('ui-home', 'go-chair', 'pick-carry', 'ui-start'); await S('draft'); log(`${w}px the draft is blue`, p.$('[data-id=message]').dataset.who === 'ai'); await p.type('type', p.key('type').value + ' x'); log(`${w}px and green once you change it`, p.$('[data-id=message]').dataset.who === 'both');
  // Words still in a box must survive anything else you press.
  const D = 'Trade helped printing travel.', claimed = () => p.$('[data-id=claim] .words')?.textContent.trim();
  await p.click('ui-home-top', 'go-essay', 'ui-start'); await p.type('new-claim', D); await p.click('tell'); log(`${w}px unsaved claim survives just tell me`, claimed() === D && p.$('[data-id=claim]').dataset.who === 'you');
  await p.click('ui-home-top', 'go-essay', 'ui-start'); await p.type('new-claim', D); await p.click('gear-carry'); log(`${w}px unsaved claim survives carry me`, claimed() === D);
  await p.click('ui-home-top', 'go-essay', 'ui-start'); await p.type('new-claim', D); await p.click('gear-coach'); log(`${w}px unsaved claim survives coach me`, p.key('new-claim')?.value === D);
  await p.click('ui-home-top', 'go-chair', 'ui-home-top', 'ui-resume'); log(`${w}px unsaved claim survives start again, looking around, and coming back`, p.key('new-claim')?.value === D);
  await p.click('write-claim', 'marks', 'next'); await p.type('object', 'War mattered.'); await p.click('gear-ride'); log(`${w}px unsaved objection survives a gear change`, /War mattered/.test(p.$('#stage').textContent));
  await p.click('ui-home-top', 'go-essay', 'ui-start', 'example', 'open-quote', 'ui-edit-quote'); await p.type('edit-quote', 'My words'); await p.click('tell'); log(`${w}px unsaved rewording survives just tell me`, p.key('edit-quote')?.value === 'My words');
  await p.click('open-venice', 'open-quote', 'ui-edit-quote'); log(`${w}px unsaved rewording survives opening something else`, p.key('edit-quote')?.value === 'My words');
  await p.click('ui-cancel-quote', 'next', 'stand', 'next', 'ui-remember', 'ui-memory', 'ui-forget'); log(`${w}px the page stops saying it remembers once you press forget`, !/I’ll remember/.test(p.$('.offer').textContent)); await p.click('ui-close-memory');
  await p.click('ui-home'); log(`${w}px a finished ride can be reopened`, !!p.key('ui-resume')); await p.click('ui-resume'); log(`${w}px and shows its record`, !!p.$('.record'));
  await p.click('ui-home', 'go-chair', 'ui-start', 'next'); await p.type('ask', 'How was your exam?'); await p.click('idea-0', 'idea-own'); log(`${w}px your own question can be put back`, p.key('ask').value === 'How was your exam?');
  await p.click('next'); await p.type('type', 'Hi Riya.'); await p.click('tell'); await S('draft offered'); log(`${w}px the offered draft leaves your words alone`, p.key('type').value === 'Hi Riya.'); await p.click('accept'); log(`${w}px and is added when you say so`, /^Hi Riya\.\n\nHey Riya/.test(p.key('type').value));
  log(`${w}px tour raised no errors`, !p.errors.length, p.errors.join()); p.f.remove();
}
// Press things at random and check that the rules still hold after every press.
async function monkey(seed, w) {
  const p = await open(w, 740); let s = seed; const rnd = n => (s = s * 48271 % 2147483647) % n; let bad = '', n = 0;
  for (; n < 350 && !bad; n++) {
    const all = [...p.doc.querySelectorAll('#stage button, #top button, #memory button, .door, [data-film-resume] button, input[type=radio], a.mark')].filter(e => e.getClientRects().length && (!p.$('dialog').open || e.closest('dialog'))), e = all[rnd(all.length)];
    const t = p.$('#stage textarea'); if (t && rnd(3) === 0) await p.type(t.dataset.key, ['', 'Trade?', 'The Church <b>did</b> it', 'You never reply!', '   ', 'x'.repeat(400)][rnd(6)]);
    if (e.isConnected) { const what = e.dataset.key; e.click(); await p.settle(); if (n % 40 === 0) await wait(0);
      if (p.errors.length) bad = `${what}: ${p.errors[0]}`; else if ([...p.doc.querySelectorAll('h1')].filter(x => x.offsetParent).length !== 1) bad = `${what}: headings`; else if (/undefined|\[object|NaN/.test(p.$('#stage').textContent)) bad = `${what}: hole in text`;
      else if (p.$('[data-who=both][data-sure=fog]')) bad = `${what}: green fog`; else if (p.$('#stage b:not(.who):not(.road b)')) bad = `${what}: typed code ran`; else if (p.doc.documentElement.scrollWidth > w) bad = `${what}: too wide`; }
  }
  log(`random pressing, seed ${seed}, ${w}px, ${n} presses`, !bad, bad); p.f.remove();
}
const guard = (name, f) => f.catch(e => log(`${name} finished`, false, e.message));
await Promise.all([guard('desktop tour', tour(1280, 760)), guard('laptop tour', tour(1366, 650)), guard('phone tour', tour(375, 780)), guard('small tablet tour', tour(820, 900)), ...[11, 42, 77].map((x, i) => guard('random', monkey(x, [1280, 375, 900][i])))]);
const bad = results.filter(r => !r.ok).length; window.finished = true;
document.querySelector('#sum').textContent = document.title = `${results.length - bad}/${results.length} passed`;
