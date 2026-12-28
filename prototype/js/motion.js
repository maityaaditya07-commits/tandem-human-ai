// All movement runs on this one clock, so it can be stopped, stepped or skipped.
let manual = null;            // when set, time only moves when told to (used to record the video)
const running = new Set();
const now = () => manual ?? performance.now();
const calm = () => manual === null && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ease = t => 1 - (1 - t) ** 3;
function tick() {
  const t = now();
  for (const a of [...running]) {
    const p = Math.min(1, Math.max(0, (t - a.from) / a.ms));
    a.fn(ease(p));
    if (p === 1) { running.delete(a); a.done(); }
  }
  if (running.size && manual === null) requestAnimationFrame(tick);
}
export function animate(ms, fn, delay = 0) {
  if (calm()) { fn(1); return Promise.resolve(); }
  return new Promise(done => {
    const idle = !running.size;
    running.add({ from: now() + delay, ms, fn, done }); fn(0);
    if (idle && manual === null) requestAnimationFrame(tick);
  });
}
export const clock = {
  take() { manual = performance.now(); },
  step(ms) { manual += ms; tick(); },
  release() { manual = null; if (running.size) requestAnimationFrame(tick); },
  busy: () => running.size > 0,
};
