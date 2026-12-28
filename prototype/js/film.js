// The scroll journey. ScrollCraft (vendor/) handles pinning and type; this file conducts the world, the ink and the fog.
import { FILM as F, START, GEARS, ESSAY, SURE, CHAIR, WHO } from './content.js';
import { esc } from './view.js';
import { makeWorld, lerp, clamp } from './world.js';
import { makeInk } from './ink.js';
import { canConfirm } from './language.js';

const inks = '<span class="ink ai" aria-hidden="true"></span><span class="ink you" aria-hidden="true"></span>';
const [venice, books, quote] = ESSAY.evidence, mq = q => globalThis.matchMedia?.(q) ?? { matches: false }, touch = mq('(hover: none)').matches;
const slab = (e, line, i) => `<article class="poster-card" data-tilt data-id="film-${e.id}" data-who="ai" data-sure="${e.sure}"><div class="slab" data-who="ai">${inks}<p class="words" data-voice="ai">${esc(e.text)}</p><p class="tags"><b class="who">${WHO.ai}</b><span>${SURE[e.sure]}</span></p></div><p class="says" data-voice="ai">${esc(line)}</p>${i === 2 ? `<button type="button" class="main" data-film="clear">${esc(quote.options[0].name)}</button>` : ''}</article>`;
export const filmHtml = () => `
  <section class="act hero" data-sc-act="pin" data-sc-span="2.3"><div data-sc-stage>
    <div class="hero-copy" data-sc-cue="0 0.62 0"><h1 tabindex="-1">${esc(START.rule)}</h1><p class="pour" data-voice="you">${esc(touch ? F.pourTouch : F.pour)}</p></div></div></section>
  <section class="act gearing" data-sc-act="pin" data-sc-span="4"><div data-sc-stage>
    <h2 class="small-title">${esc(F.gears.title)}</h2>
    ${['carry', 'ride', 'coach'].map((g, i) => `<p class="shout" data-gear-word="${g}" aria-hidden="${i ? 'true' : 'false'}"><strong>${esc(GEARS[g].name)}</strong><span>${esc(F.gears[g])}</span></p>`).join('')}
    <div class="lever" role="group" aria-label="${esc(F.gears.title)}"><i class="knob" aria-hidden="true"></i>${['carry', 'ride', 'coach'].map(g => `<button type="button" data-film="gear" data-g="${g}">${esc(GEARS[g].name)}</button>`).join('')}</div></div></section>
  <section class="act doubting" data-sc-act="pan" data-sc-span="4.4"><div data-sc-stage><div class="rail" data-sc-pan="0.02">
    <h2 class="rail-title">${esc(F.doubt.title)}</h2>${slab(venice, F.doubt.solid, 0)}${slab(books, F.doubt.dots, 1)}${slab(quote, F.doubt.fog, 2)}</div></div></section>
  <section class="act agreeing" data-sc-act="pin" data-sc-span="2.8"><div data-sc-stage><div class="press">
    <h2>${esc(F.agree.title)}</h2>
    <div class="plate" data-plate="none"><span class="ink you" aria-hidden="true"></span><span class="ink ai" aria-hidden="true"></span><label><span>${esc(F.agree.label)}</span><textarea rows="2" data-film-claim maxlength="120">${esc(F.agree.start)}</textarea></label><b class="who" data-film-who>${WHO.you}</b></div>
    <div class="press-row"><button type="button" class="hold" data-film="hold"><i aria-hidden="true"></i><span>${esc(F.agree.hold)}</span></button><button type="button" data-film="swap">${esc(F.agree.again)}</button></div>
    <p class="answer" data-voice="ai" role="status"></p></div></div></section>
  <section class="act night" data-sc-act="pin" data-sc-span="5"><div data-sc-stage>
    <canvas class="fogbank" aria-hidden="true"></canvas>
    <p class="said" data-sc-cue="0.02 0.24" data-voice="you">${esc(F.night.said)}</p><p class="said reply" data-sc-cue="0.2 0.42" data-voice="ai">${esc(F.night.no)}</p>
    <div class="behind" data-sc-cue="0.38 0.9 0.1"><h2 class="sweep" data-voice="ai">${esc(F.night.sweep)}</h2>${CHAIR.swap.guesses.map(g => `<p data-voice="ai">${esc(g)}</p>`).join('')}</div>
    <p class="only" data-sc-cue="0.66 1 0.16 0.1" data-voice="ai">${esc(F.night.back)}</p></div></section>
  <section class="act parting" data-sc-act="pin" data-sc-span="3.2"><div data-sc-stage>
    <p class="part" data-sc-cue="0.02 0.3">${esc(F.off.one)}</p><p class="part" data-sc-cue="0.26 0.56">${esc(F.off.two)}</p><h2 class="part seat" data-sc-cue="0.56 1 0.2 0.1">${esc(F.off.seat)}</h2></div></section>
  <section class="act choosing" id="choose" data-sc-act="flow"><h2>${esc(START.ask)}</h2>
    <div class="doors">${Object.entries(START.rides).map(([id, r]) => `<button type="button" class="door ${id}" data-tilt data-key="go-${id}" data-do="ui-ride" data-id="${id}"><strong>${esc(r.name)}</strong><span>${esc(r.line)}</span></button>`).join('')}</div>
    <p class="honest">${esc(START.honest)}</p><div data-film-resume></div></section>
  <nav class="film-road" aria-label="${esc(F.roadName)}">${F.road.map((n, i) => `<button type="button" data-film="scene" data-i="${i}"><i aria-hidden="true"></i><span>${esc(n)}</span></button>`).join('')}</nav>`;

const calm = mq('(prefers-reduced-motion: reduce)');
export function makeStage() {
  const $ = q => document.querySelector(q), film = $('#film'); film.innerHTML = filmHtml();
  const back = $('#world'), front = $('#riders'), wet = $('#ink'), world = makeWorld(back, front), ink = makeInk(wet), acts = [...film.querySelectorAll('.act')], fog = makeFog(film.querySelector('.fogbank'));
  if (!ink) document.documentElement.classList.add('no-ink');
  const sc = window.ScrollCraft.mount(film);
  const s = { cam: 400, speed: 0, angle: 0.7, land: 0, hill: 1, night: 0, sunX: 0.78, sunY: 0.3, road: 0.84, stripes: 1, near: 1, mx: 0, my: 0, bike: 1, bikeSize: 1, bikeX: 0, bikeY: 0, gear: 'ride', ribbon: 1, goodbye: 0, byeX: 0, blue: 0, yellow: 0, pour: 1 };
  let W = 0, H = 0, t = 0, page = 'start', manual = false, prev = 0, still = false, kick = 0, lastY = 0, wipe = 0, gearNow = 'ride', px = 0, py = 0, info = {}, hold = 0, holding = false, fresh = true, thrift = 1, slow = 0;
  const vhOf = e => { const r = e.getBoundingClientRect(); return { p: clamp(-r.top / Math.max(1, r.height - H)), seen: r.top < H && r.bottom > 0, r }; };
  const size = () => { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, W * H > 1.6e6 ? 1.1 : 1.4) * thrift; world.size(W, H, d); ink?.size(W, H, d); fog.size(W, H); fresh = true; };
  const ease = x => x * x * (3 - 2 * x), ramp = (p, a, b) => ease(clamp((p - a) / (b - a)));

  // What the world should look like at this point of the scroll
  function direct() {
    const g = { land: 1, hill: 1, night: 0, sunX: 0.78, sunY: 0.3, road: 0.84, stripes: 1, near: 1, bike: 1, bikeSize: Math.min(W / 1150, H / 640), bikeX: W * 0.5, ribbon: 1, goodbye: 0, blue: 0, yellow: 0, pour: 0, gear: 'ride' };
    if (page !== 'start') return ridden(g);
    const a = acts.map(vhOf), at = Math.max(0, a.findLastIndex(q => q.r.top <= H * 0.5)), p = a[at].p, small = W < 700;
    if (at === 0) { g.pour = 1 - ramp(p, 0.55, 0.8); g.land = 0.86 + 0.14 * p; g.hill = 0.62; g.bikeSize *= small ? 1.35 : 0.72; g.bikeX = W * (small ? 0.5 : 0.8); g.blue = g.yellow = ramp(p, 0.6, 1); g.near = 0.4; }
    if (at === 1) { const z = p < 0.33 ? 'carry' : p < 0.68 ? 'ride' : 'coach'; g.gear = z; g.bikeSize *= small ? 1.5 : 1.12; g.bikeX = W * (small ? 0.5 : 0.66); g.hill = 0.5; g.sunX = 0.2; g.blue = z === 'coach' ? 0 : 1; g.yellow = z === 'carry' ? 0 : 1; if (p > 0.95) g.blue = g.yellow = 0; }
    if (at === 2) { g.bikeSize *= small ? 0.7 : 0.46; g.bikeX = W * lerp(0.16, 0.84, p); g.hill = 0.8; g.sunX = lerp(0.9, 0.1, p); }
    if (at === 3) { g.bikeSize *= small ? 0.5 : 0.36; g.bikeX = W * (small ? 0.5 : 0.88); g.hill = 0.72; g.road = 0.9; g.sunX = 0.9; }
    if (at === 4) { g.night = ramp(p, 0, 0.1) * 1; g.bikeSize *= 0.5; g.bikeX = W * lerp(0.12, 0.3, p); g.sunX = 0.84; g.sunY = 0.2; g.hill = 0.9; g.near = 1; }
    if (at === 5) { g.night = 1 - ramp(p, 0.35, 0.95); const off = p > 0.3; g.gear = off ? 'alone' : 'ride'; g.goodbye = off ? 1 : 0; g.bikeSize *= small ? 1.1 : 0.8; g.bikeX = W * lerp(0.36, small ? 0.62 : 0.74, ramp(p, 0.3, 1)); g.byeX = W * lerp(0.3, small ? 0.12 : 0.14, ramp(p, 0.3, 1)); g.sunX = lerp(0.84, 0.5, p); g.hill = 0.8; g.ribbon = off ? 0 : 1; }
    if (at === 6) { g.gear = 'ride'; g.bikeSize *= small ? 0.7 : 0.42; g.bikeX = W * (0.82 + 0.05 * Math.sin(t * 0.4)); g.road = 0.92; g.hill = 0.55; }
    g.at = at; g.p = p; return g;
  }
  // During the rides the bike sits where the dock leaves room for it
  function ridden(g) {
    Object.assign(g, { hill: 0.42, road: 0.93, stripes: 0, near: 0, sunX: 0.93, sunY: 0.16, ribbon: 0.9, bike: 0 }); g.night = info.night ? 1 : 0;
    const box = $('.dock .bike, .leave .bike'); g.gear = info.gear || 'ride';
    if (box) { const r = box.getBoundingClientRect(); if (r.width) { g.bike = 1; g.bikeSize = r.width / 600; g.bikeX = r.left + r.width / 2; g.bikeY = r.top + r.width * 370 / 600 * 0.982; g.pin = true; } }
    if (info.end === 'leave') { g.goodbye = 1; g.byeX = Math.max(46, g.bikeX - g.bikeSize * 400); g.night = 0; g.ribbon = 0; g.hill = 0.7; g.road = g.bikeY / H; g.stripes = 1; }
    else { const road = $('.dock ~ .road'), dock = $('.dock'), sheet = $('#stage .essay, #stage .chair'); // the page slips behind the landscape instead of sliding over the bike
      if (dock && sheet) { const under = getComputedStyle(dock).position === 'sticky' ? sheet.getBoundingClientRect().bottom - dock.getBoundingClientRect().top : 0, m = under > 4 ? `linear-gradient(#000 calc(100% - ${under + 14}px), transparent calc(100% - ${under - 4}px))` : ''; if (sheet.style.maskImage !== m) { sheet.style.maskImage = m; sheet.style.maskClip = 'no-clip'; } }
      g.road = road ? road.getBoundingClientRect().top / H : 0.94; } return g;
  }
  function frame(dt) {
    t += dt; const g = direct(), k = fresh || calm.matches ? 1 : 1 - Math.exp(-dt * 6.5), q = 1 - Math.exp(-dt * (page === 'start' ? 5 : 9)), y = scrollY, dy = y - lastY; lastY = y;
    const moving = still || calm.matches ? 0 : 1, want = page === 'start' ? dy / Math.max(dt, 0.008) * 0.55 + 70 * moving : 26 * moving + kick; kick *= Math.exp(-dt * 2.2);
    s.speed += (clamp(want, -2400, 2400) - s.speed) * (1 - Math.exp(-dt * 5)); if (calm.matches) s.speed = 0; s.cam += s.speed * dt + (calm.matches ? dy * 0.4 : 0); if (s.cam < 0) s.cam += 42e4;
    for (const n of ['land', 'hill', 'night', 'sunX', 'sunY', 'road', 'stripes', 'near', 'bike', 'ribbon', 'pour']) s[n] += (g[n] - s[n]) * (n === 'road' && g.pin ? 1 : k);
    for (const n of ['bikeSize', 'bikeX']) s[n] += (g[n] - s[n]) * (g.pin ? 1 : q); s.goodbye += (g.goodbye - s.goodbye) * k; s.byeX += ((g.byeX ?? s.byeX) - s.byeX) * (g.goodbye && s.goodbye < 0.05 ? 1 : q);
    s.bikeY = g.pin ? g.bikeY : H * s.road; const inkRate = calm.matches || fresh ? 1 : 1 - Math.exp(-dt * 4.2); s.blue += (g.blue - s.blue) * inkRate; s.yellow += (g.yellow - s.yellow) * inkRate;
    s.gear = g.gear; s.angle += s.speed * dt / Math.max(30, 74 * s.bikeSize); s.mx += ((moving ? px : 0) - s.mx) * k; s.my += ((moving ? py : 0) - s.my) * k; s.tones = info.tones;
    document.documentElement.dataset.sky = s.night > 0.5 ? 'night' : 'day'; world.draw(s, t);
    if (ink) { ink.clockNow = t; if (wipe > 0) { wipe = Math.max(0, wipe - dt * 1.5); const e = ease(clamp(wipe)); ink.draw({ ...s, pour: 0, blue: e, yellow: e }, t, dt, W, H); wet.classList.toggle('over', wipe > 0); } else ink.draw({ ...s, pour: calm.matches || still ? 0 : s.pour }, t, dt, W, H); }
    if (page === 'start') scenes(g, dt); fresh = false;
  }
  const road = [...film.querySelectorAll('.film-road button')], words = [...film.querySelectorAll('[data-gear-word]')], knob = film.querySelector('.knob'), plate = film.querySelector('.plate'), claim = film.querySelector('[data-film-claim]'), answer = film.querySelector('.answer'), press = film.querySelector('.hold');
  function scenes(g, dt) {
    if (g.at === 1 && g.gear !== gearNow) { gearNow = g.gear; } if (g.at !== undefined) { road.forEach((b, i) => { b.classList.toggle('past', i < g.at); if (i === g.at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
    if (g.at === 1) { const n = { carry: 0, ride: 1, coach: 2 }[g.gear]; words.forEach((w, i) => { const on = i === n; w.setAttribute('aria-hidden', String(!on)); const a = w.a = (w.a ?? 0) + ((on ? 1 : 0) - (w.a ?? 0)) * (calm.matches ? 1 : 1 - Math.exp(-dt * 9)); w.style.opacity = a; w.style.transform = `translate3d(0, ${(i - n) * (1 - a) * 90}px, 0) rotate(${(i - n) * (1 - a) * -5}deg)`; }); knob.a = (knob.a ?? 0) + (n - (knob.a ?? 0)) * (calm.matches ? 1 : 1 - Math.exp(-dt * 11)); knob.style.transform = `translateX(${knob.a * 100}%)`; }
    if (holding && hold < 1) { hold = Math.min(1, hold + dt / 0.85); if (hold === 1) agreed(); } else if (!holding && hold > 0 && hold < 1) hold = Math.max(0, hold - dt * 3);
    plate.style.setProperty('--laid-you', hold); press.style.setProperty('--hold', hold); const lay = plate.dataset.plate === 'both' ? 1 : 0; plate.b = lay ? (plate.b ?? 0) + (1 - (plate.b ?? 0)) * (calm.matches ? 1 : 1 - Math.exp(-dt * 7)) : 0; plate.style.setProperty('--laid-ai', plate.b);
    if (g.at === 4) fog.draw(t, dt, clamp(s.night) * ramp(g.p, 0.3, 0.44), calm.matches); // clear while you both speak, then it rolls in
  }
  function agreed() { const ok = canConfirm(claim.value), r = plate.getBoundingClientRect(); plate.dataset.plate = ok ? 'both' : 'you'; plate.querySelector('[data-film-who]').textContent = ok ? WHO.both : WHO.you; press.querySelector('span').textContent = F.agree.held; answer.textContent = ok ? F.agree.yes : F.agree.no; answer.dataset.ok = ok; if (!calm.matches) ink?.burst(r.left + r.width / 2, r.top + r.height / 2, ok ? 'both' : 'you', 2.1); }
  function unsay() { hold = 0; holding = false; plate.dataset.plate = 'none'; plate.b = 0; plate.querySelector('[data-film-who]').textContent = WHO.you; press.querySelector('span').textContent = F.agree.hold; answer.textContent = ''; }
  const goto = (i, p = 0) => { const e = acts[i], r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - H) * p + (i === 6 ? 0 : 2), behavior: calm.matches ? 'instant' : 'smooth' }); };
  film.addEventListener('click', e => {
    const b = e.target.closest('[data-film]'); if (!b) return; const what = b.dataset.film;
    if (what === 'gear') goto(1, { carry: 0.14, ride: 0.5, coach: 0.84 }[b.dataset.g]); if (what === 'scene') goto(+b.dataset.i, [0, 0.12, 0.02, 0.4, 0.12, 0.05, 0][+b.dataset.i]);
    if (what === 'hold' && e.detail === 0 && hold < 1) { hold = 1; agreed(); } // keyboard and assistive tech: one press is enough
    if (what === 'swap') { const twist = canConfirm(claim.value); claim.value = twist ? F.agree.twist : F.agree.start; unsay(); b.textContent = twist ? F.agree.first : F.agree.again; }
    if (what === 'clear') { const c = b.closest('.poster-card'), r = c.getBoundingClientRect(), f = quote.options[0]; c.dataset.sure = f.sure; c.dataset.who = 'both'; c.querySelector('.slab').dataset.who = 'both'; c.querySelector('.words').textContent = f.text; c.querySelector('.who').textContent = WHO.both; c.querySelector('.tags span').textContent = SURE[f.sure]; c.querySelector('.says').textContent = F.doubt.done; c.querySelector('.says').tabIndex = -1; c.querySelector('.says').focus({ preventScroll: true }); b.remove(); if (!calm.matches) ink?.burst(r.left + r.width / 2, r.top + r.height * 0.35, 'both', 2); }
  });
  press.addEventListener('pointerdown', () => { if (hold < 1) holding = true; }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { holding = false; }); press.addEventListener('contextmenu', e => e.preventDefault());
  claim.addEventListener('input', unsay);
  addEventListener('pointermove', e => { px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; if (page === 'start' && s.pour > 0.05) ink?.move(e.clientX, e.clientY); fog.sweep(e.clientX, e.clientY); tilt(e); }, { passive: true });
  addEventListener('resize', size, { passive: true });
  // Cards lean towards you, and fog thins under the pointer
  let leaning = null; function tilt(e) { if (e.pointerType === 'touch' || calm.matches || still) return; const c = e.target.closest?.('[data-tilt], .gear-card, .block > .slab, .guess'); if (leaning && leaning !== c) { leaning.style.transform = ''; leaning = null; } if (!c || c.querySelector('textarea')) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 11}deg) translateZ(14px)`; c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`); leaning = c; }
  const loop = ms => { if (!manual) { const gap = ms - prev, dt = Math.min(0.05, gap / 1000 || 0.016); prev = ms; if (!document.hidden && gap < 250) slow = Math.max(0, slow + (gap > 24 ? 1 : -1)); if (slow > 45 && thrift > 0.5) { thrift -= 0.2; slow = 0; size(); } /* a slow machine gets fewer pixels, not fewer frames */ frame(dt); requestAnimationFrame(loop); } };
  size(); requestAnimationFrame(loop);
  return {
    film, canvases: [back, wet, front], fog,
    show(next, more = {}) { const changed = next !== page || more.end !== info.end; page = next; info = more; film.hidden = next !== 'start'; if (changed) { ink?.clear(); wipe = calm.matches ? 0 : 1; if (next === 'start') { sc.layout(); fresh = true; unsay(); } lastY = scrollY; } },
    kick(v = 700) { kick = v; }, burst: (x, y, w, z) => { if (!calm.matches && !still) ink?.burst(x, y, w, z); }, goto,
    still(v) { if (v !== undefined) still = v; return still; },
    manual(v) { manual = v; if (!v) { prev = performance.now(); requestAnimationFrame(loop); } }, step(dt) { if (page === 'start') sc.read(); frame(dt); }, state: s,
  };
}

// A bank of fog you can push aside. It always closes again.
function makeFog(cv) {
  const c = cv.getContext('2d'), G = 14; let w = 0, h = 0, nx = 0, ny = 0, a = null, lx = 0, ly = 0, tmp = document.createElement('canvas');
  return {
    size(W, H) { w = W; h = H; cv.width = W / 2; cv.height = H / 2; nx = Math.ceil(W / G) + 1; ny = Math.ceil(H / G) + 1; a = new Float32Array(nx * ny); tmp.width = nx; tmp.height = ny; },
    sweep(x, y) { if (!a || !cv.offsetParent) return; const r = cv.getBoundingClientRect(), X = x - r.left, Y = y - r.top, n = Math.min(8, 1 + Math.hypot(X - lx, Y - ly) / 40 | 0); for (let q = 1; q <= n; q++) { const cx = lx + (X - lx) * q / n, cy = ly + (Y - ly) * q / n, R = 120; for (let j = Math.max(0, (cy - R) / G | 0); j < Math.min(ny, (cy + R) / G + 1); j++) for (let i = Math.max(0, (cx - R) / G | 0); i < Math.min(nx, (cx + R) / G + 1); i++) { const d = Math.hypot(i * G - cx, j * G - cy) / R; if (d < 1) a[j * nx + i] = Math.max(a[j * nx + i], (1 - d * d) * 1.05); } } lx = X; ly = Y; },
    draw(t, dt, night, calmly) {
      const g = tmp.getContext('2d'), im = g.createImageData(nx, ny), keep = Math.exp(-dt * 0.62);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; a[k] = Math.max(0, a[k] * keep - dt * 0.035); const x = i * G, y = j * G, m = calmly ? 0 : t, v = 0.62 + 0.2 * Math.sin(x * 0.006 + m * 0.5 + Math.sin(y * 0.011 + m * 0.3)) + 0.16 * Math.sin(y * 0.013 - m * 0.4 + x * 0.004), yb = Math.min(1, Math.max(0, (y / h - 0.14) * 5)) * Math.min(1, Math.max(0, (0.86 - y / h) * 6)), o = k * 4; im.data[o] = 150 + v * 60; im.data[o + 1] = 205 + v * 34; im.data[o + 2] = 240; im.data[o + 3] = 255 * Math.min(1, v * 1.28) * yb * night * (1 - Math.min(1, a[k])); }
      g.putImageData(im, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(tmp, 0, 0, nx * G / 2, ny * G / 2);
    },
  };
}
