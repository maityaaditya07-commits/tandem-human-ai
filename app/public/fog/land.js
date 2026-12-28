// The terrain, drawn like stacked paper: each claim is a hill, and what is known about it sets its height and colour.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const noise = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function place(n, w) {
  const wide = w >= 720, r = wide ? Math.min(118, w / (n + 1.6) * 0.72) : Math.min(100, w * 0.27);
  if (wide) return { height: 560, spots: Array.from({ length: n }, (_, i) => ({ x: r * 1.12 + 10 + (w - 2.24 * r - 20) * i / (n - 1), y: i % 2 ? 415 + noise(i) * 24 : 205 + noise(i + 9) * 24, r: r * (0.92 + noise(i + 3) * 0.08) })) };
  const step = 168; return { height: 130 + n * step, spots: Array.from({ length: n }, (_, i) => ({ x: i % 2 ? w - r * 1.14 - 8 : r * 1.14 + 8, y: 170 + i * step, r: r * (0.92 + noise(i + 3) * 0.08) })) };
}
const LOOK = { fog: { h: 1, fill: ['#D4D4D4', '#E2E2E2'], fog: 1 }, thin: { h: 1, fill: ['#D4D4D4', '#E2E2E2'], fog: 0.62 }, found: { h: 2, fill: ['#4FB6E3', '#7FD4F7', '#B5E6FB'], fog: 0 }, solid: { h: 3, fill: ['#5E9A24', '#7FBE3B', '#A3D668', '#CBEB9F'], fog: 0 }, broken: { h: 1, fill: ['#fff', '#fff'], fog: 0, cracks: 1 }, yours: { h: 2, fill: ['#E5C400', '#FFE53D', '#FFF19A'], fog: 0 }, left: { h: 0, fill: ['#fff'], fog: 0 } };
const LIFT = 17, SQUASH = 0.62;

export function makeLand(canvas, calm) {
  const g = canvas.getContext('2d'); let W = 0, H = 0, spots = [], states = [], live = [], me = null, trip = null, t = 0, last = 0, dirty = true;
  const blob = (s, i, k, dy) => { const pts = Array.from({ length: 11 }, (_, j) => { const a = j / 11 * TAU, q = s.r * k * (0.84 + noise(i * 31 + j) * 0.26); return [s.x + Math.cos(a) * q, s.y + Math.sin(a) * q * SQUASH - dy]; }); g.beginPath(); const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...mid(pts.at(-1), pts[0])); pts.forEach((p, j) => g.quadraticCurveTo(...p, ...mid(p, pts[(j + 1) % 11]))); g.closePath(); };
  const neck = (a, b, dy) => { g.beginPath(); g.moveTo(a.x, a.y - dy); const mx = (a.x + b.x) / 2; g.bezierCurveTo(mx, a.y - dy, mx, b.y - dy, b.x, b.y - dy); };
  const road = (i, k) => { const a = spots[i], b = spots[i + 1], mx = (a.x + b.x) / 2, u = 1 - k, z = (p, q, r, s) => u * u * u * p + 3 * u * u * k * q + 3 * u * k * k * r + k * k * k * s; return [z(a.x, mx, mx, b.x), z(a.y, a.y, b.y, b.y)]; };
  const height = i => live[i]?.h ?? 1, top = i => clamp(height(i), 0, 3) * LIFT;

  function land() {
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#000';
    for (let l = 0; l < 4; l++) {
      const dy = l * LIFT, on = spots.map((s, i) => [s, i, l === 0 ? 1 : clamp(height(i) - l + 1)]).filter(x => x[2] > 0.02), size = k => (1 - l * 0.22) * (l ? 0.55 + 0.45 * k : 1);
      for (const under of [LIFT * 0.75, 0]) { if (!l) for (let i = 0; i < spots.length - 1; i++) { g.lineWidth = 62; g.strokeStyle = '#000'; neck(spots[i], spots[i + 1], dy - under); g.stroke(); } for (const [s, i, k] of on) { blob(s, i, size(k), dy - under); g.lineWidth = 9; g.fillStyle = '#000'; g.fill(); g.stroke(); } }
      if (!l) for (let i = 0; i < spots.length - 1; i++) { g.lineWidth = 53; g.strokeStyle = '#EDEDED'; neck(spots[i], spots[i + 1], 0); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#000'; g.setLineDash([2, 15]); neck(spots[i], spots[i + 1], 0); g.stroke(); g.setLineDash([]); } g.strokeStyle = '#000';
      for (const [s, i, k] of on) { const f = LOOK[states[i]].fill; blob(s, i, size(k), dy); g.fillStyle = f[Math.min(l, f.length - 1)]; g.fill(); if (LOOK[states[i]].cracks && l === 1) crack(s, i, dy); }
    }
  }
  function crack(s, i, dy) { g.lineWidth = 5; for (let c = 0; c < 4; c++) { g.beginPath(); let a = noise(i + c) + c * TAU / 4, x = s.x, y = s.y - dy; g.moveTo(x, y); for (let k = 1; k < 5; k++) { a += (noise(i * 7 + c * 5 + k) - 0.5) * 1.3; x += Math.cos(a) * s.r * 0.17; y += Math.sin(a) * s.r * 0.17 * SQUASH; g.lineTo(x, y); } g.stroke(); } }
  function fog() {
    spots.forEach((s, i) => {
      const f = live[i].fog; if (f < 0.12) return; // the last wisps would only be outlines
      const n = 9, away = 1 - f, puffs = Array.from({ length: n }, (_, j) => { const a = j / n * TAU + noise(i + j) * 0.7, d = s.r * (0.52 + noise(i * 3 + j) * 0.25) * (1 + away * (LOOK[states[i]].fog ? 0.35 : 1.5)); return [s.x + Math.cos(a) * d + Math.sin(t * 0.5 + j * 2 + i) * 7, s.y - LIFT * 1.6 + Math.sin(a) * d * SQUASH + Math.cos(t * 0.4 + j) * 4, s.r * (0.3 + noise(i * 5 + j) * 0.17) * clamp(f * 1.25)]; });
      if (f > 0.85) puffs.push([s.x, s.y - LIFT * 1.6, s.r * 0.5]);
      g.fillStyle = '#000'; for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.fill(); } g.fillStyle = '#fff'; for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    });
  }
  function person(x, y, going) {
    const k = 1.05, b = going ? Math.abs(Math.sin(t * 11)) * 5 : 0, s = going ? Math.sin(t * 11) * 9 : 4; y -= b; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000';
    g.lineWidth = 7; g.beginPath(); g.moveTo(0, -22); g.lineTo(-s, 0); g.moveTo(0, -22); g.lineTo(s, 0); g.stroke();
    g.lineWidth = 5; g.fillStyle = '#FFE53D'; g.beginPath(); g.roundRect(-11, -50, 22, 31, 9); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -62, 11, 0, TAU); g.fill(); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(11, -40); g.lineTo(22, -30); g.lineTo(22, 2); g.stroke(); g.restore();
  }
  function where() {
    if (trip) { const p = clamp((t - trip.from) / trip.time), n = trip.path.length - 1, q = p * n, i = Math.min(n - 1, Math.floor(q)), a = trip.path[i], b = trip.path[i + 1]; if (p >= 1) { const done = trip.done; me = trip.to; trip = null; queueMicrotask(done); } else return [a[0] + (b[0] - a[0]) * (q - i), a[1] + (b[1] - a[1]) * (q - i) - 6, true]; }
    if (me == null) return null; return [spots[me].x + spots[me].r * 0.12, spots[me].y - top(me) + spots[me].r * 0.3, false];
  }
  function draw(dt) {
    t += dt; let moving = false; live.forEach((v, i) => { const to = LOOK[states[i]], k = calm.matches ? 1 : 1 - Math.exp(-dt * 3.4); for (const p of ['h', 'fog']) { const d = to[p] - v[p]; if (Math.abs(d) > 0.004) moving = true; v[p] += d * k; } });
    g.clearRect(0, 0, W, H); land(); const p = where(); fog(); if (p) person(...p); dirty = false; return moving || !!trip;
  }
  let alive = true; (function loop(ms) { if (!alive) return; const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; if (!document.hidden && spots.length && (dirty || !calm.matches || trip)) draw(dt); requestAnimationFrame(loop); })(0);
  return {
    size(w, n, low) { const p = place(n, w); if (low) { p.height = 300; p.spots = p.spots.map((s, i) => ({ x: w * (0.13 + i * 0.245), y: i % 2 ? 196 : 132, r: Math.min(98, w * 0.12) })); } const d = Math.min(devicePixelRatio || 1, 2); W = w; H = p.height; spots = p.spots; canvas.width = W * d; canvas.height = H * d; canvas.style.height = `${H}px`; g.setTransform(d, 0, 0, d, 0, 0); if (states.length === spots.length) draw(0); dirty = true; return p; },
    show(s) { states = s; if (live.length !== s.length) live = s.map(x => ({ h: LOOK[x].h, fog: LOOK[x].fog })); dirty = true; },
    stand(i) { me = i; dirty = true; },
    // Walks the road between hills, so far places take a little longer. Resolves on arrival, even if the page is hidden.
    walk(i) { return new Promise(done => {
      if (trip) { trip.done(); trip = null; } if (calm.matches || document.hidden || me === i) { me = i; dirty = true; return done(); }
      const from = me, path = []; if (from == null) path.push([spots[i].x - spots[i].r, spots[i].y + spots[i].r * 0.5], [spots[i].x, spots[i].y]); else { const dir = i > from ? 1 : -1; for (let a = from; a !== i; a += dir) for (let k = 0; k <= 10; k++) path.push(road(dir > 0 ? a : a - 1, dir > 0 ? k / 10 : 1 - k / 10)); }
      const time = from == null ? 0.7 : Math.min(2.2, 0.75 + 0.35 * Math.abs(i - from)); let over = false; const end = () => { if (over) return; over = true; me = i; trip = null; dirty = true; done(); }; trip = { path, to: i, from: t, time, done: end }; setTimeout(end, time * 1000 + 1200);
    }); },
    stop() { alive = false; },
  };
}
