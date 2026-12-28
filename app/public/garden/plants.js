// Draws one plant. Every flower is one thing that happened: yellow is yours, blue is the AI's, green is both.
const NS = 'http://www.w3.org/2000/svg', FILL = { you: 'var(--you)', ai: 'var(--ai)', both: 'var(--both)' };
export const SHOWN = 22; // the newest flowers; the list beside the plant always has all of them
const s = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); e.append(...kids); return e; };
const noise = n => { const x = Math.sin(n * 91.7 + 4.1) * 43758.5; return x - Math.floor(x); };
const FLOWER = [ // four plants, four kinds of flower
  () => Array.from({ length: 6 }, (_, i) => s('ellipse', { cx: 0, cy: -11, rx: 6.5, ry: 10, transform: `rotate(${i * 60})` })),
  () => [s('path', { d: 'M0 -20 L6 -6 L20 -6 L9 4 L13 18 L0 9 L-13 18 L-9 4 L-20 -6 L-6 -6 Z' })],
  () => [s('path', { d: 'M-15 -14 L-7 -4 L0 -19 L7 -4 L15 -14 L13 9 Q0 19 -13 9 Z' })],
  () => [[-9, -6], [9, -6], [0, 9]].map(([cx, cy]) => s('circle', { cx, cy, r: 10.5 })),
];
const tall = n => n ? 92 + Math.min(n, SHOWN) * 11.5 : 0;
// How much height the tallest plant needs, so all four stand on the same ground without empty sky.
export const room = counts => Math.max(150, 100 + Math.max(...counts.map(tall)));
export function plant(p, kind, open, sky) {
  const all = p.events, shown = all.slice(-SHOWN), n = shown.length, h = tall(n), thirsty = p.state === 'thirsty', W = 260, H = 400, base = 344;
  const top = thirsty ? [W / 2 + 84, base - h * 0.66] : [W / 2 + (kind % 2 ? 12 : -12), base - h], bend = thirsty ? [W / 2 - 8, base - h * 1.16] : [W / 2 + (kind % 2 ? -26 : 26), base - h * 0.55];
  const on = t => [0, 1].map(i => (1 - t) ** 2 * [W / 2, base][i] + 2 * (1 - t) * t * bend[i] + t * t * top[i]);
  const g = s('g', { class: 'plant' });
  if (p.state === 'handed' && n) for (const x of [-48, 0, 48]) g.append(s('path', { class: 'frame', d: `M${W / 2 + x} ${base} V${base - h - 22}` })), x === 0 && [0.3, 0.62, 0.94].forEach(k => g.append(s('path', { class: 'frame', d: `M${W / 2 - 62} ${base - h * k} H${W / 2 + 62}` })));
  if (n) g.append(s('path', { class: 'stem', pathLength: 1, d: `M${W / 2} ${base} Q${bend} ${top}` }));
  shown.forEach((e, i) => {
    const t = n === 1 ? 1 : 0.24 + 0.76 * i / (n - 1), [x, y] = on(t), side = i % 2 ? 1 : -1, last = i === n - 1, reach = last ? 0 : 25 + noise(i + kind * 7) * 21, fx = x + side * reach, fy = last ? y : y - 10 + (thirsty ? 24 : 0);
    if (!last) g.append(s('path', { class: 'twig', d: `M${x} ${y} Q${x + side * reach * 0.6} ${y} ${fx} ${fy}`, 'data-e': e.id }));
    const f = s('g', { class: 'bloom', 'data-e': e.id, 'data-who': e.who, transform: `translate(${fx} ${fy}) rotate(${noise(i) * 50 - 25 + (thirsty ? 60 * side : 0)}) scale(${last ? 1.15 : 0.92})` }, s('g', { class: 'pop', style: `--i:${i}`, fill: FILL[e.who] }, ...FLOWER[kind](), s('circle', { class: 'eye', r: 4.5 }))); f.append(s('title', {})); f.lastChild.textContent = e.what; f.addEventListener('click', () => open(e.id)); g.append(f);
  });
  if (!n) g.append(s('ellipse', { class: 'seed', cx: W / 2, cy: base - 14, rx: 8, ry: 11, transform: `rotate(24 ${W / 2} ${base - 14})` }));
  const pot = s('g', { class: 'pot' }, s('path', { d: `M${W / 2 - 58} ${base} H${W / 2 + 58} L${W / 2 + 43} ${base + 50} H${W / 2 - 43} Z` }), s('rect', { x: W / 2 - 66, y: base - 8, width: 132, height: 20, rx: 5 }));
  return s('svg', { class: 'pic', viewBox: `0 ${H - sky} ${W} ${sky}`, 'aria-hidden': 'true', 'data-state': p.state, style: `--sway:${kind * -1.3}s` }, g, pot);
}
