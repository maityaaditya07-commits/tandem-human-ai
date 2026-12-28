// The tandem: where every joint is for a given pedal angle and gear, and how to draw it.
// Drawing goes through a "pen", so the app (clean lines) and the sketches (wobbly lines) share one bike.
export const BIKE = {
  thigh: 88, shin: 92, crank: 24, wheel: 70,
  rear: { x: 120, y: 280 }, front: { x: 540, y: 280 },
};
const AI_HIP = { x: 212, y: 142 }, YOU_HIP = { x: 372, y: 142 };
const AI_CRANK = { x: 244, y: 288 }, YOU_CRANK = { x: 404, y: 288 };

// Two bones between a and b; the joint bends towards +x (forwards).
export function joint(a, b, l1, l2) {
  const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 0.001;
  const reach = Math.min(dist, l1 + l2);
  const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const ux = dx / dist, uy = dy / dist;
  return { x: a.x + ux * along + uy * out, y: a.y + uy * along - ux * out };
}

function rider(hip, crank, angle, pedalling) {
  const legs = [0, Math.PI].map((off, i) => {
    const foot = pedalling
      ? { x: crank.x + BIKE.crank * Math.cos(angle + off), y: crank.y + BIKE.crank * Math.sin(angle + off) }
      : { x: hip.x + 112 + i * 16, y: hip.y + 74 - i * 12 };
    return { foot, knee: joint(hip, foot, BIKE.thigh, BIKE.shin) };
  });
  const lean = pedalling ? 34 : 4;
  const shoulder = { x: hip.x + lean, y: hip.y - 78 };
  return { hip, crank, legs, shoulder, head: { x: shoulder.x + 10, y: shoulder.y - 32 },
    hand: { x: hip.x + 92, y: hip.y - 12 }, pedalling };
}

// gear: carry (you rest), ride (both), coach (AI rests), alone (the AI has got off)
export function pose(angle, gear) {
  return {
    angle, gear,
    you: rider(YOU_HIP, YOU_CRANK, angle, gear !== 'carry'),
    ai: gear === 'alone' ? null : rider(AI_HIP, AI_CRANK, angle, gear !== 'coach'),
  };
}

export const INK = { you: '#FFE53D', ai: '#7FD4F7', both: '#7FBE3B', key: '#000000' };

export function drawBike(pen, p) {
  const { rear, front, wheel } = BIKE, k = INK.key, out = [];
  const seat = h => ({ x: h.x - 4, y: h.y + 16 });
  const aiSeat = seat(AI_HIP), youSeat = seat(YOU_HIP), bar = { x: 474, y: 138 };
  for (const w of [rear, front]) {
    out.push(pen.circle(w, wheel, { stroke: k, width: 7 }));
    for (let i = 0; i < 4; i++) {
      const a = p.angle * 0.6 + i * Math.PI / 4, c = Math.cos(a) * (wheel - 4), s = Math.sin(a) * (wheel - 4);
      out.push(pen.line({ x: w.x - c, y: w.y - s }, { x: w.x + c, y: w.y + s }, { stroke: k, width: 1.5 }));
    }
  }
  const leg = (r, l, fill) => out.push(pen.path([r.hip, l.knee, l.foot], { stroke: k, width: 27 }), pen.path([r.hip, l.knee, l.foot], { stroke: fill, width: 19 }),
    pen.path([{ x: l.foot.x - 8, y: l.foot.y + 6 }, { x: l.foot.x + 18, y: l.foot.y + 6 }], { stroke: k, width: 10 }));
  // far legs first, then the frame, then near legs, so the frame sits between them
  if (p.ai) leg(p.ai, p.ai.legs[1], INK.ai);
  leg(p.you, p.you.legs[1], INK.you);
  const tubes = [[rear, aiSeat], [aiSeat, youSeat], [aiSeat, AI_CRANK], [rear, AI_CRANK], [AI_CRANK, YOU_CRANK], [AI_CRANK, youSeat],
    [youSeat, YOU_CRANK], [YOU_CRANK, { x: 496, y: 186 }], [youSeat, { x: 484, y: 160 }], [bar, front]];
  for (const [a, b] of tubes) out.push(pen.line(a, b, { stroke: k, width: 7 }));
  out.push(pen.path([{ x: 460, y: 128 }, bar, { x: 488, y: 128 }], { stroke: k, width: 8 }));
  out.push(pen.path([youSeat, { x: youSeat.x + 26, y: youSeat.y - 30 }, { x: youSeat.x - 60, y: youSeat.y - 32 }], { stroke: k, width: 5 }));
  for (const s of [aiSeat, youSeat]) out.push(pen.line({ x: s.x - 20, y: s.y - 2 }, { x: s.x + 22, y: s.y - 2 }, { stroke: k, width: 11 }));
  for (const c of [AI_CRANK, YOU_CRANK]) {
    out.push(pen.circle(c, 13, { stroke: k, width: 5, fill: '#fff' }));
    const cx = Math.cos(p.angle) * BIKE.crank, sy = Math.sin(p.angle) * BIKE.crank;
    out.push(pen.line({ x: c.x - cx, y: c.y - sy }, { x: c.x + cx, y: c.y + sy }, { stroke: k, width: 5 }));
  }
  const body = (r, fill, round) => {
    leg(r, r.legs[0], fill);
    out.push(pen.path([r.hip, r.shoulder], { stroke: k, width: 46 }), pen.path([r.hip, r.shoulder], { stroke: fill, width: 38 }));
    const elbow = joint(r.shoulder, r.hand, 48, 52);
    const low = { x: elbow.x - 4, y: Math.max(elbow.y, r.shoulder.y + 26) };
    out.push(pen.path([{ x: r.shoulder.x, y: r.shoulder.y + 8 }, low, r.hand], { stroke: k, width: 19 }),
      pen.path([{ x: r.shoulder.x, y: r.shoulder.y + 8 }, low, r.hand], { stroke: fill, width: 11 }));
    out.push(round ? pen.circle(r.head, 27, { stroke: k, width: 4.5, fill }) : pen.box(r.head, 25, 9, { stroke: k, width: 4.5, fill }));
    out.push(pen.dot({ x: r.head.x + 12, y: r.head.y - 3 }, 3.4, k));
  };
  if (p.ai) body(p.ai, INK.ai, false);
  body(p.you, INK.you, true);
  return out.join('');
}

const n = v => Math.round(v * 10) / 10;
export const cleanPen = {
  line: (a, b, o) => cleanPen.path([a, b], o),
  path: (pts, o) => `<polyline points="${pts.map(p => `${n(p.x)},${n(p.y)}`).join(' ')}" fill="${o.fill || 'none'}" stroke="${o.stroke}" stroke-width="${o.width}" stroke-linecap="round" stroke-linejoin="round"/>`,
  circle: (c, r, o) => `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${r}" fill="${o.fill || 'none'}" stroke="${o.stroke}" stroke-width="${o.width}"/>`,
  box: (c, r, rad, o) => `<rect x="${n(c.x - r)}" y="${n(c.y - r)}" width="${r * 2}" height="${r * 2}" rx="${rad}" fill="${o.fill || 'none'}" stroke="${o.stroke}" stroke-width="${o.width}"/>`,
  dot: (c, r, fill) => `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${r}" fill="${fill}"/>`,
};
export const bikeSvg = (p, attrs = '') => `<svg viewBox="30 -10 600 370" ${attrs}>${drawBike(cleanPen, p)}</svg>`;
