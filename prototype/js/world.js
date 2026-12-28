// The landscape the whole site rides through. Two spot inks, overprinted: where a yellow hill crosses a blue one it prints green.
// Everything is a function of distance travelled, time and pointer, so any frame can be drawn again exactly.
import { drawBike, pose, INK } from './bike.js';
const { sin, cos, PI, max, min, abs, floor } = Math;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const hash = n => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };
const ridge = (x, k) => sin(x * 0.0021 + k * 2.1) * 0.5 + sin(x * 0.0047 + k * 5.3) * 0.28 + sin(x * 0.0113 + k) * 0.12;

function dots(ctx, colour, r, gap) {
  const c = document.createElement('canvas'); c.width = c.height = gap * 2; const g = c.getContext('2d'); g.fillStyle = colour;
  for (const [x, y] of [[0.5, 0.5], [1.5, 1.5]]) { g.beginPath(); g.arc(x * gap, y * gap, r, 0, 7); g.fill(); }
  return ctx.createPattern(c, 'repeat');
}
// The bike drawing speaks to a "pen"; this one draws on a canvas, and can print its key line in white at night.
export function canvasPen(ctx, key = '#000') {
  const col = c => c === '#000000' || c === '#000' ? key : c, pen = {
    path(p, o) { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } ctx.strokeStyle = col(o.stroke); ctx.lineWidth = o.width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); return ''; },
    line: (a, b, o) => pen.path([a, b], o),
    circle(c, r, o) { ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); if (o.fill) { ctx.fillStyle = o.fill === '#fff' && key !== '#000' ? '#0B1220' : o.fill; ctx.fill(); } ctx.strokeStyle = col(o.stroke); ctx.lineWidth = o.width; ctx.stroke(); return ''; },
    box(c, r, rad, o) { ctx.beginPath(); ctx.roundRect(c.x - r, c.y - r, r * 2, r * 2, rad); ctx.fillStyle = o.fill; ctx.fill(); ctx.strokeStyle = col(o.stroke); ctx.lineWidth = o.width; ctx.stroke(); return ''; },
    dot(c, r) { ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.fillStyle = '#000'; ctx.fill(); return ''; },
  };
  return pen;
}

export function makeWorld(back, front) {
  const b = back.getContext('2d'), f = front.getContext('2d'); let W = 0, H = 0, D = 1, pat = {};
  const world = {
    size(w, h, dpr) { W = w; H = h; D = dpr; for (const c of [back, front]) { c.width = w * dpr; c.height = h * dpr; } pat = { blue: dots(b, INK.ai, 2.6, 7), yellow: dots(b, INK.you, 2.8, 7), key: dots(b, '#000', 0.9, 6), night: dots(b, '#16294A', 2.4, 7) }; },
    draw(s, t) {
      b.setTransform(D, 0, 0, D, 0, 0); f.setTransform(D, 0, 0, D, 0, 0); f.clearRect(0, 0, W, H);
      sky(s, t); hills(s, t); ground(s, t); figures(s, t);
    },
  };
  function sky(s, t) {
    const n = s.night; b.globalCompositeOperation = 'source-over';
    b.fillStyle = `rgb(${lerp(255, 9, n)},${lerp(255, 14, n)},${lerp(255, 30, n)})`; b.fillRect(0, 0, W, H);
    if (n > 0.02) { b.globalAlpha = n; for (let i = 0; i < 90; i++) { const x = (hash(i) * W * 1.3 - s.cam * 0.02 * (1 + hash(i + 9))) % W, y = hash(i + 50) * H * 0.6, r = 0.8 + hash(i + 7) * 1.5 + sin(t * 2 + i) * 0.4; b.fillStyle = i % 5 ? '#BFE6F8' : INK.you; b.beginPath(); b.arc((x + W) % W, y, max(0.3, r), 0, 7); b.fill(); } b.globalAlpha = 1; }
    if (s.land < 0.02) return;
    // sun by day, moon by night: a halftone disc, then a flat one, slightly out of register
    const R = min(W, H) * 0.15 * s.land, x = W * s.sunX + s.mx * -18, y = lerp(H * 1.1, H * s.sunY, s.land) + s.my * -12;
    b.globalAlpha = 1; b.fillStyle = n > 0.5 ? '#FFF6BF' : INK.you; b.beginPath(); b.arc(x, y, R, 0, 7); b.fill();
    b.save(); b.translate(x, y); b.rotate(t * 0.05); b.strokeStyle = n > 0.5 ? 'rgba(255,246,191,.25)' : INK.you; b.lineWidth = 5; b.lineCap = 'round';
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, k = 1.22 + 0.05 * sin(t * 2 + i); b.beginPath(); b.moveTo(cos(a) * R * k, sin(a) * R * k); b.lineTo(cos(a) * R * (k + 0.2), sin(a) * R * (k + 0.2)); b.stroke(); } b.restore();
    // clouds
    for (let i = 0; i < 6; i++) { const w = 150 + hash(i) * 190, span = W + w * 2, cx = span - ((s.cam * (0.05 + hash(i + 3) * 0.05) + t * (5 + i) + hash(i + 1) * span) % span) - w, cy = H * (0.1 + hash(i + 5) * 0.32); b.fillStyle = n > 0.5 ? pat.night : pat.blue; b.beginPath(); for (const [dx, dy, r] of [[0.22, 0.6, 0.18], [0.42, 0.42, 0.25], [0.64, 0.5, 0.21], [0.82, 0.64, 0.15]]) { b.moveTo(cx + w * (dx + r), cy + w * 0.36 * dy); b.arc(cx + w * dx, cy + w * 0.36 * dy, w * r * 0.62, 0, 7); } b.globalAlpha = s.land; b.fill(); b.globalAlpha = 1; }
  }
  const LAYERS = [ // speed, height, colour, dotted
    [0.06, 0.40, 'ai', 1], [0.13, 0.31, 'you', 1], [0.24, 0.25, 'ai', 0], [0.42, 0.16, 'you', 0]];
  const NIGHT = ['#12223F', '#16294A', '#0F1B33', '#0B1426'];
  function hills(s, t) {
    if (s.land < 0.02) return; const y0 = H * s.road, n = s.night;
    LAYERS.forEach(([v, h, ink, dotted], i) => {
      const off = s.cam * v + i * 900 + s.mx * (i + 1) * 7, top = x => y0 - H * h * s.land * s.hill * (0.62 + 0.42 * ridge(x + off, i));
      const shape = dy => { b.beginPath(); b.moveTo(-10, y0 + 4); for (let x = -10; x <= W + 24; x += 24) b.lineTo(x, top(x) + dy); b.lineTo(W + 24, y0 + 4); b.closePath(); };
      if (n < 0.98) { b.globalAlpha = 1 - n; b.globalCompositeOperation = 'multiply'; shape(0); b.fillStyle = dotted ? (ink === 'ai' ? pat.blue : pat.yellow) : INK[ink]; b.fill(); b.globalCompositeOperation = 'source-over'; }
      if (n > 0.02) { b.globalAlpha = n; shape(0); b.fillStyle = NIGHT[i]; b.fill(); }
      b.globalAlpha = 1;
      if (i >= 1) props(s, t, i, v, off, top);
    });
  }
  // trees, houses, windmills: placed by distance, so they come round again but never flicker
  function props(s, t, i, v, off, top) {
    const gap = [0, 330, 250, 300][i], k = [0, 0.42, 0.62, 0.95][i] * clamp(W / 1200, 0.62, 1.1) * s.land, n = s.night, line = n > 0.5 ? '#2B4470' : '#000';
    for (let c = floor(off / gap) - 1; c * gap < off + W + gap; c++) {
      const h = hash(c * 3.7 + i * 11), x = c * gap + h * gap * 0.6 - off, y = top(x) + 3; if (h < 0.2) continue;
      b.save(); b.translate(x, y); b.scale(k, k); b.lineWidth = 4; b.strokeStyle = line; b.lineJoin = b.lineCap = 'round';
      if (h > 0.84) { // windmill
        b.fillStyle = n > 0.5 ? '#1B3158' : '#fff'; b.beginPath(); b.moveTo(-15, 0); b.lineTo(-9, -92); b.lineTo(9, -92); b.lineTo(15, 0); b.closePath(); b.fill(); b.stroke();
        b.translate(0, -90); b.rotate(t * 0.7 + c + s.cam * 0.002); for (let q = 0; q < 4; q++) { b.rotate(PI / 2); b.beginPath(); b.moveTo(0, 0); b.lineTo(0, -58); b.stroke(); b.fillStyle = q % 2 ? INK.you : INK.ai; if (n > 0.5) b.fillStyle = '#2B4470'; b.fillRect(2, -56, 13, 42); b.strokeRect(2, -56, 13, 42); }
      } else if (h > 0.6) { // houses, with lights on after dark
        const w = 46 + hash(c) * 26, hh = 38 + hash(c + 1) * 34; b.fillStyle = n > 0.5 ? '#1B3158' : '#fff'; b.fillRect(-w / 2, -hh, w, hh); b.strokeRect(-w / 2, -hh, w, hh);
        b.fillStyle = n > 0.5 ? '#223B68' : hash(c + 2) > 0.5 ? INK.ai : INK.you; b.beginPath(); b.moveTo(-w / 2 - 7, -hh); b.lineTo(0, -hh - 32); b.lineTo(w / 2 + 7, -hh); b.closePath(); b.fill(); b.stroke();
        b.fillStyle = n > 0.5 ? (hash(c + 4) > 0.35 ? INK.you : '#0B1426') : '#000'; b.fillRect(-w * 0.28, -hh * 0.72, 11, 14); b.fillRect(w * 0.1, -hh * 0.72, 11, 14);
      } else { // trees sway with speed
        const sway = sin(t * 1.6 + c) * 0.04 - clamp(s.speed / 2600, -0.14, 0.14), r = 21 + hash(c + 8) * 17; b.rotate(sway);
        b.beginPath(); b.moveTo(0, 0); b.lineTo(0, -40); b.stroke(); b.beginPath(); b.arc(0, -40 - r * 0.7, r, 0, 7); b.fillStyle = n > 0.5 ? '#1B3158' : hash(c + 6) > 0.5 ? INK.both : INK.ai; b.fill(); b.stroke();
      }
      b.restore();
    }
  }
  function ground(s) {
    const y = H * s.road, n = s.night; b.globalAlpha = s.land;
    b.fillStyle = n > 0.5 ? '#070C18' : '#fff'; b.fillRect(0, y, W, H - y);
    // the painted road: bars that come towards you, in the ink of whoever rode there
    const deep = H - y, tones = s.tones || ['you', 'ai', 'both'];
    if (deep > 34 && s.stripes > 0.01) { const seg = 420, o = s.cam % (seg * tones.length); b.globalAlpha = s.land * s.stripes * (1 - n * 0.85); for (let i = -1; i * seg < W * 2 + seg * 3; i++) { const x = i * seg - (o % seg), who = tones[((floor(s.cam / seg) + i) % tones.length + tones.length) % tones.length]; b.fillStyle = INK[who]; b.beginPath(); b.moveTo(x, y + 6); b.lineTo(x + seg, y + 6); const spread = 1.7, cx = W / 2; b.lineTo(cx + (x + seg - cx) * spread, H); b.lineTo(cx + (x - cx) * spread, H); b.closePath(); b.fill(); }
      b.globalAlpha = s.land * (1 - n); b.fillStyle = '#fff'; for (let i = -1; i * 150 < W + 300; i++) { const x = i * 150 - (s.cam * 1.35 % 150); b.fillRect(x, y + deep * 0.46, 80, max(4, deep * 0.05)); } }
    b.globalAlpha = s.land; b.fillStyle = n > 0.5 ? '#4B6CA8' : '#000'; b.fillRect(0, y - 2, W, 6); b.globalAlpha = 1;
    // posts and grass right by the lens, faster than the road
    if (s.near > 0.01) { b.globalAlpha = s.near * s.land; b.strokeStyle = b.fillStyle = n > 0.5 ? '#02050C' : '#000'; for (let i = -1; i * 520 < W + 1040; i++) { const c = floor(s.cam * 1.7 / 520) + i, x = i * 520 - (s.cam * 1.7 % 520) + hash(c) * 260; b.lineWidth = 5; b.lineCap = 'round'; for (let q = 0; q < 7; q++) { b.beginPath(); b.moveTo(x + q * 9, H + 6); b.quadraticCurveTo(x + q * 9 - 5, H - 30 - hash(c + q) * 30, x + q * 9 - 24 - s.speed * 0.01 + hash(q) * 30, H - 44 - hash(c * q + 1) * 46); b.stroke(); } } b.globalAlpha = 1; }
  }
  function figures(s, t) {
    if (s.bike < 0.02) return; const k = s.bikeSize * s.bike, n = s.night, key = n > 0.5 ? '#E8F4FF' : '#000', bob = sin(s.angle * 2) * 2.2 * clamp(abs(s.speed) / 300);
    const wheelY = 350, x = s.bikeX - 330 * k, y = s.bikeY - (wheelY + 3) * k;
    // two ribbons of ink off the back wheel, and green where they cross
    if (s.ribbon > 0.02) { const by = s.bikeY - 34 * k, len = min(s.bikeX, W) + 60, x0 = x + 120 * k; f.lineCap = 'round'; f.globalCompositeOperation = 'multiply'; for (const [ink, ph] of [['ai', 0], ['you', 2.1]]) { f.strokeStyle = INK[ink]; f.lineWidth = 17 * k; f.globalAlpha = s.ribbon; f.beginPath(); for (let d = 0; d <= len; d += 14) { const px = x0 - d, py = by + sin(d * 0.013 - s.cam * 0.012 + ph) * (8 + d * 0.06) * k - d * 0.02; d ? f.lineTo(px, py) : f.moveTo(px, py); } f.stroke(); } f.globalAlpha = 1; f.globalCompositeOperation = 'source-over'; }
    // headlight after dark
    if (n > 0.1) { const lx = x + 490 * k, ly = y + 150 * k, g = f.createLinearGradient(lx, ly, lx + 620 * k, ly + 120 * k); g.addColorStop(0, `rgba(255,229,61,${0.55 * n})`); g.addColorStop(1, 'rgba(255,229,61,0)'); f.fillStyle = g; f.beginPath(); f.moveTo(lx, ly); f.lineTo(lx + 640 * k, ly + 20 * k); f.lineTo(lx + 560 * k, s.bikeY); f.lineTo(lx + 30 * k, ly + 20 * k); f.closePath(); f.fill(); }
    f.save(); f.translate(x + 330 * k, y + 280 * k); f.rotate(clamp(s.speed / 9000, -0.05, 0.05)); f.scale(k, k); f.translate(-330, -280 + bob); drawBike(canvasPen(f, key), pose(s.angle, s.gear)); f.restore();
    if (s.goodbye > 0.01) wave(s, t, key);
  }
  // The AI once it has got off: standing at the roadside, waving, getting further behind.
  function wave(s, t, key) {
    const k = s.bikeSize * 0.95, x = s.byeX, y = s.bikeY, pen = canvasPen(f, key), limb = (p, w = 19) => { pen.path(p, { stroke: '#000', width: w + 8 }); pen.path(p, { stroke: INK.ai, width: w }); };
    f.save(); f.globalAlpha = clamp(s.goodbye * 2); f.translate(x, y); f.scale(k, k); const a = sin(t * 7) * 0.32;
    limb([{ x: -13, y: -96 }, { x: -16, y: -6 }]); limb([{ x: 13, y: -96 }, { x: 17, y: -6 }]); limb([{ x: 0, y: -110 }, { x: 0, y: -176 }], 38);
    limb([{ x: -10, y: -170 }, { x: -30, y: -112 }], 11); limb([{ x: 12, y: -170 }, { x: 44, y: -196 }, { x: 44 + sin(a) * 46, y: -196 - cos(a) * 46 }], 11);
    pen.box({ x: 4, y: -222 }, 25, 9, { stroke: '#000', width: 4.5, fill: INK.ai }); pen.dot({ x: 16, y: -225 }, 3.4); f.restore();
  }
  return world;
}
