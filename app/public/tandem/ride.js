// The road behind the piece. Each finished stretch is a line on the page, in the colour of whoever stands behind it,
// and the legs that move belong to whoever is working right now.
import { drawBike, pose, INK } from '/ride/js/bike.js'; import { canvasPen } from '/ride/js/world.js'; import { calm } from '/kit.js';
export function makeRide() {
  const cv = document.createElement('canvas'); cv.className = 'ride'; cv.setAttribute('aria-hidden', 'true'); const g = cv.getContext('2d'), H = 128; let W = 0, marks = [], who = 'rest', angle = 0.6, at = 0, spin = 0, last = 0, dirty = true;
  const want = () => 70 + (W - 190) * (1 - Math.exp(-marks.length / 5)), K = 0.27;
  function size() { const w = cv.parentElement?.clientWidth || 0, d = Math.min(devicePixelRatio || 1, 2); if (!w || w === W) return; W = w; cv.width = W * d; cv.height = H * d; cv.style.height = `${H}px`; g.setTransform(d, 0, 0, d, 0, 0); at = want(); draw(); }
  function draw() {
    g.clearRect(0, 0, W, H); const y = H - 16, end = at - 30; g.lineCap = 'butt'; g.lineWidth = 6; g.strokeStyle = '#000'; g.setLineDash([2, 14]); g.beginPath(); g.moveTo(at + 70, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#000'; g.fillRect(0, y - 9, Math.max(0, end + 4), 18); marks.forEach((c, i) => { const a = end * i / marks.length, b = end * (i + 1) / marks.length; g.fillStyle = INK[c]; g.fillRect(a + (i ? 2 : 0), y - 5, Math.max(0, b - a - 4), 10); });
    g.save(); g.translate(at - 330 * K + 24, y - 353 * K); g.scale(K, K); g.translate(0, Math.sin(angle * 2) * spin * 1.6); drawBike(canvasPen(g), pose(angle, who === 'ai' ? 'carry' : who === 'you' ? 'coach' : 'ride')); g.restore();
  }
  requestAnimationFrame(function loop(ms) {
    if (last && !cv.isConnected && W) { last = ms; requestAnimationFrame(loop); return; } const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; size();
    if (W && !document.hidden) { const to = want(), go = Math.abs(to - at) > 0.6, target = calm.matches ? 0 : who !== 'rest' || go ? 1 : 0; if (calm.matches) { if (at !== to) { at = to; dirty = true; } spin = 0; } else { spin += (target - spin) * Math.min(1, dt * 5); at += (to - at) * Math.min(1, dt * 2.4); angle += spin * dt * 6.5; } if (dirty || spin > 0.01 || go) draw(); dirty = false; }
    requestAnimationFrame(loop);
  });
  new ResizeObserver(size).observe(cv);
  return { el: cv, set(m, w) { if (m) marks = m; if (w) who = w; dirty = true; } };
}
