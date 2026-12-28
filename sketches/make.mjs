// Draws the concept sketches as SVG with live text, in a hand-drawn line.
// The bike comes from the prototype's own geometry, so sketch and app always agree.
import fs from 'node:fs';
import path from 'node:path';
import { drawBike, pose, INK } from '../prototype/js/bike.js';

const here = path.dirname(new URL(import.meta.url).pathname);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
const f = v => Math.round(v * 10) / 10;

// A wobbly line: sample along it and nudge each sample, twice over for that second pass of the pen.
function wobble(pts, amount, closed) {
  const p = closed ? [...pts, pts[0]] : pts, out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.round(len / 38));
    for (let s = i ? 1 : 0; s <= steps; s++) out.push({ x: a.x + (b.x - a.x) * s / steps + rnd() * amount, y: a.y + (b.y - a.y) * s / steps + rnd() * amount });
  }
  if (closed) { // start half way along a side, so every corner is rounded alike
    const q = out.slice(0, -1), m = (a, b) => `${f((a.x + b.x) / 2)} ${f((a.y + b.y) / 2)}`;
    return `M${m(q.at(-1), q[0])}` + q.map((c, i) => `Q${f(c.x)} ${f(c.y)} ${m(c, q[(i + 1) % q.length])}`).join('') + 'Z';
  }
  let d = `M${f(out[0].x)} ${f(out[0].y)}`;
  for (let i = 1; i < out.length - 1; i++) d += `Q${f(out[i].x)} ${f(out[i].y)} ${f((out[i].x + out[i + 1].x) / 2)} ${f((out[i].y + out[i + 1].y) / 2)}`;
  return d + `L${f(out.at(-1).x)} ${f(out.at(-1).y)}`;
}
const stroke = (d, o) => `<path d="${d}" fill="${o.fill || 'none'}" stroke="${o.stroke || 'none'}" stroke-width="${o.width || 0}" stroke-linecap="round" stroke-linejoin="round"/>`;
const round = (c, r) => Array.from({ length: 14 }, (_, i) => ({ x: c.x + r * Math.cos(i / 14 * 6.283), y: c.y + r * Math.sin(i / 14 * 6.283) }));
const rough = {
  path: (pts, o) => {
    const main = stroke(wobble(pts, o.width > 15 ? 1.2 : 2.4), o);
    return o.width < 9 ? main + stroke(wobble(pts, 3), { ...o, width: o.width * 0.45 }) : main;
  },
  line: (a, b, o) => rough.path([a, b], o),
  circle: (c, r, o) => (o.fill ? stroke(wobble(round(c, r), 1, true), { fill: o.fill }) : '') + stroke(wobble(round(c, r), r * 0.05, true), o) + (r > 20 ? stroke(wobble(round(c, r), r * 0.07, true), { ...o, width: o.width * 0.4, fill: 'none' }) : ''),
  box: (c, r, rad, o) => rect(c.x - r, c.y - r, r * 2, r * 2, o),
  dot: (c, r, fill) => `<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${r}" fill="${fill}"/>`,
};
const corners = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
const rect = (x, y, w, h, o) => (o.fill ? stroke(wobble(corners(x, y, w, h), 3, true), { fill: o.fill }) : '')
  + (o.stroke ? stroke(wobble(corners(x, y, w, h), 3, true), { stroke: o.stroke, width: o.width }) + stroke(wobble(corners(x, y, w, h), 4, true), { stroke: o.stroke, width: o.width * 0.4 }) : '');
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="${o.ai ? 'Tandem Linear' : 'Tandem Casual'}" font-size="${o.size || 22}" font-weight="${o.bold ? 700 : 400}" text-anchor="${o.at || 'start'}" fill="#000">${s}</text>`;
const pen = (pts, width = 3) => rough.path(pts, { stroke: '#000', width });
const scribble = (x, y, w, lines, gap = 16) => Array.from({ length: lines }, (_, i) => pen([{ x, y: y + i * gap }, { x: x + w * (i === lines - 1 ? 0.62 : 1), y: y + i * gap }], 2.2)).join('');

// The overprint: yellow, then blue slightly out of register, and green where they cross.
function ink(x, y, w, h, who, sure = 'solid') {
  const you = rect(x, y, w, h, { fill: INK.you }), dx = 7, dy = 6;
  if (who === 'you' && sure !== 'fog') return you;
  if (sure === 'dots') {
    let d = who === 'both' ? you : '';
    for (let r = 0; r * 11 < h - 4; r++) for (let c = 0; c * 11 < w - 4; c++) d += rough.dot({ x: x + 6 + c * 11 + (r % 2) * 5.5 + rnd(), y: y + 7 + r * 11 + rnd() }, 3.5, who === 'both' ? INK.both : INK.ai);
    return d;
  }
  if (sure === 'fog') {
    const mist = who === 'you' ? '#FFF1A0' : '#CBEAF8', puffs = Math.round(w / Math.min(26, h * 0.5)); let d = '';
    for (let i = 0; i < puffs; i++) d += stroke(wobble(round({ x: x + 14 + i * (w - 28) / (puffs - 1), y: y + h / 2 + rnd() * h * 0.35 }, h * (0.4 + rnd() * 0.16)), 3, true), { fill: mist });
    return d;
  }
  if (who === 'ai') return rect(x, y, w, h, { fill: INK.ai });
  return you + rect(x + dx, y + dy, w, h, { fill: INK.ai }) + rect(x + dx, y + dy, w - dx, h - dy, { fill: INK.both });
}
const bike = (gear, angle, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${drawBike(rough, pose(angle, gear))}</g>`;
const chair = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})">${fill ? rect(2, 48, 56, 16, { fill }) + rect(2, 0, 14, 60, { fill }) : ''}${pen([{ x: 2, y: 0 }, { x: 4, y: 112 }], 5)}${pen([{ x: 3, y: 60 }, { x: 60, y: 60 }, { x: 60, y: 112 }], 5)}</g>`;
const save = (name, w, h, body) => {
  fs.writeFileSync(path.join(here, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);
};

// The bike on its own, for the front page
seed = 5;
save('0-bike', 600, 372, bike('ride', 0.7, -30, 12, 1));

// 1. The rule
seed = 11;
save('1-rule', 900, 300, [
  ink(20, 40, 210, 90, 'you'), text(125, 92, 'You', { size: 30, at: 'middle', bold: 1 }),
  ink(300, 40, 210, 90, 'ai'), text(405, 92, 'AI', { size: 30, at: 'middle', bold: 1, ai: 1 }),
  ink(590, 40, 250, 90, 'both'), text(715, 94, 'Both', { size: 30, at: 'middle', bold: 1 }),
  pen([{ x: 252, y: 85 }, { x: 278, y: 85 }], 4), pen([{ x: 265, y: 72 }, { x: 265, y: 98 }], 4),
  pen([{ x: 534, y: 78 }, { x: 562, y: 78 }], 4), pen([{ x: 534, y: 94 }, { x: 562, y: 94 }], 4),
  ink(20, 190, 210, 62, 'ai'), text(125, 228, 'Source found', { size: 23, at: 'middle', ai: 1 }),
  ink(300, 190, 230, 62, 'ai', 'dots'), text(415, 283, 'Estimates differ', { size: 23, at: 'middle', ai: 1 }),
  ink(605, 190, 230, 62, 'ai', 'fog'), text(720, 228, 'Not confirmed', { size: 23, at: 'middle', ai: 1 }),
].join(''));

// 2. The gears
seed = 23;
save('2-gears', 1500, 400, ['carry', 'ride', 'coach'].map((g, i) => bike(g, 0.7 + i * 0.6, i * 500 - 10, 0, 0.8)
  + text(i * 500 + 254, 340, ['Carry me', 'Ride with me', 'Coach me'][i], { size: 34, bold: 1, at: 'middle' })
  + text(i * 500 + 254, 378, ['AI pedals', 'Both pedal', 'You pedal'][i], { size: 25, at: 'middle' })).join(''));

// 3. The shared page
seed = 37;
const note = (x, y, s, to) => text(x, y, s, { size: 23 }) + pen([to[0], to[1]], 2.4) + pen([{ x: to[1].x + (to[0].x > to[1].x ? 13 : -13), y: to[1].y - 8 }, to[1], { x: to[1].x + (to[0].x > to[1].x ? 13 : -13), y: to[1].y + 8 }], 2.4);
save('3-page', 1220, 700, [
  rect(20, 20, 860, 650, { stroke: '#000', width: 4 }),
  pen([{ x: 24, y: 82 }, { x: 876, y: 82 }], 2.5),
  ...[0, 1, 2].map(i => rect(330 + i * 82, 38, 70, 28, { stroke: '#000', width: 2.5, fill: '#fff' })), pen([{ x: 433, y: 52 }, { x: 443, y: 60 }, { x: 462, y: 43 }], 4),
  ink(60, 112, 760, 84, 'both'), scribble(92, 146, 560, 2, 22),
  ink(60, 232, 235, 130, 'ai'), scribble(82, 268, 180, 4, 21),
  ink(322, 232, 235, 130, 'both', 'dots'), scribble(344, 268, 180, 4, 21),
  ink(604, 240, 212, 112, 'ai', 'fog'), scribble(625, 268, 180, 4, 21),
  bike('ride', 0.9, 70, 384, 0.52),
  rect(425, 420, 395, 116, { fill: INK.ai }), scribble(450, 456, 330, 3, 22),
  rect(425, 552, 150, 38, { fill: '#000', stroke: '#000', width: 2.5 }), rect(592, 552, 150, 38, { stroke: '#000', width: 2.5 }),
  rect(40, 612, 230, 34, { fill: INK.you }), rect(270, 612, 200, 34, { fill: INK.ai }), rect(470, 612, 130, 34, { fill: INK.both }), text(155, 636, 'You', { size: 20, at: 'middle' }), text(370, 636, 'AI', { size: 20, at: 'middle', ai: 1 }), text(535, 636, 'Both', { size: 20, at: 'middle' }),
  pen([{ x: 610, y: 630 }, { x: 640, y: 630 }], 3), pen([{ x: 665, y: 630 }, { x: 695, y: 630 }], 3), pen([{ x: 720, y: 630 }, { x: 750, y: 630 }], 3), pen([{ x: 775, y: 630 }, { x: 805, y: 630 }], 3),
  note(930, 60, 'Change gear anytime', [{ x: 922, y: 53 }, { x: 590, y: 53 }]),
  note(930, 162, 'Both said yes', [{ x: 922, y: 155 }, { x: 838, y: 155 }]),
  note(930, 305, 'Fog: not confirmed', [{ x: 922, y: 298 }, { x: 836, y: 298 }]),
  note(930, 485, 'AI speaks, no scroll', [{ x: 922, y: 478 }, { x: 830, y: 478 }]),
  note(930, 636, 'Who rode each stretch', [{ x: 922, y: 629 }, { x: 822, y: 629 }]),
].join(''));

// 4 and 5. The journeys, as storyboards
const W = 300, frames = (list, draw) => list.map((cap, i) => {
  const x = 14 + i * (W + 30);
  return rect(x, 14, W, 220, { stroke: '#000', width: 4 }) + draw[i](x) + text(x + W / 2, 276, cap, { size: 25, at: 'middle' })
    + (i < list.length - 1 ? pen([{ x: x + W + 7, y: 124 }, { x: x + W + 23, y: 124 }], 4) : '');
}).join('');
seed = 41;
save('4-journey-essay', 1660, 300, frames(['You claim', 'AI brings evidence', 'You clear fog', 'AI pushes back', 'Shared, and shown'], [
  x => ink(x + 30, 60, 240, 60, 'you') + scribble(x + 48, 84, 190, 2, 20) + pen([{ x: x + 214, y: 196 }, { x: x + 250, y: 150 }], 9) + pen([{ x: x + 206, y: 206 }, { x: x + 214, y: 196 }], 4),
  x => ink(x + 30, 34, 240, 40, 'you') + scribble(x + 44, 54, 180, 1) + ink(x + 30, 96, 240, 32, 'ai') + ink(x + 30, 140, 240, 32, 'ai', 'dots') + ink(x + 30, 184, 240, 32, 'ai', 'fog'),
  x => ink(x + 24, 74, 200, 84, 'ai', 'fog') + scribble(x + 48, 104, 120, 2, 20) + rough.circle({ x: x + 196, y: 122 }, 48, { stroke: '#000', width: 6 }) + pen([{ x: x + 230, y: 158 }, { x: x + 270, y: 202 }], 11),
  x => ink(x + 24, 56, 150, 56, 'you') + scribble(x + 38, 78, 110, 2, 18) + ink(x + 126, 138, 150, 56, 'ai') + scribble(x + 140, 160, 110, 2, 18) + pen([{ x: x + 150, y: 134 }, { x: x + 138, y: 118 }], 4),
  x => ink(x + 24, 44, 240, 56, 'both') + scribble(x + 42, 66, 180, 2, 18) + rect(x + 24, 168, 90, 28, { fill: INK.you }) + rect(x + 114, 168, 70, 28, { fill: INK.ai }) + rect(x + 184, 168, 88, 28, { fill: INK.both }),
]));
seed = 53;
const head = (x, y, r, fill) => rough.circle({ x, y }, r, { stroke: '#000', width: 4, fill });
save('5-journey-chair', 1660, 300, frames(['“Tell me I’m right.”', 'Saw, or guessed?', 'Only Riya knows', 'Ask her', 'AI gets off'], [
  x => head(x + 62, 108, 28, INK.you) + rough.path([{ x: x + 62, y: 164 }, { x: x + 62, y: 200 }], { stroke: '#000', width: 50 }) + rough.path([{ x: x + 62, y: 164 }, { x: x + 62, y: 200 }], { stroke: INK.you, width: 42 }) + rect(x + 110, 44, 160, 82, { fill: INK.you, stroke: '#000', width: 3 }) + scribble(x + 128, 70, 122, 3, 18),
  x => ink(x + 28, 52, 240, 56, 'both') + scribble(x + 48, 80, 170, 1) + ink(x + 28, 136, 240, 64, 'you', 'fog') + scribble(x + 58, 168, 150, 1),
  x => chair(x + 50, 108, 1, INK.you) + `<g transform="translate(${x + 250} 0) scale(-1 1)">${chair(0, 108, 1)}</g>` + ink(x + 150, 36, 130, 50, 'ai', 'fog') + pen([{ x: x + 92, y: 92 }, { x: x + 118, y: 66 }, { x: x + 146, y: 72 }], 4) + pen([{ x: x + 134, y: 60 }, { x: x + 146, y: 72 }, { x: x + 132, y: 82 }], 4),
  x => rect(x + 34, 48, 232, 130, { fill: INK.you, stroke: '#000', width: 3 }) + scribble(x + 56, 84, 180, 3, 24) + text(x + 226, 160, '?', { size: 44, bold: 1 }),
  x => bike('alone', 0.9, x + 6, 74, 0.45),
]));
console.log(fs.readdirSync(here).filter(n => n.endsWith('.svg')).join('\n'));
