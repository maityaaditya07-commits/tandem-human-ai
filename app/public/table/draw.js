// The table seen from above: people round the edge, the plan's lines as plates, and a thread from each wish to the line that carries it.
const NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2;
const s = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) if (v != null) e.setAttribute(k, v); e.append(...kids); return e; };
export function place(n, lines, w) {
  const wide = w >= 620, height = wide ? 510 : n < 6 && lines < 5 ? 500 : 640, cx = w / 2, cy = height / 2 - 8, rx = Math.min(w / 2 - 50, 470), ry = height / 2 - 66;
  // even steps along the edge itself, not equal angles, so seats don't crowd at the ends of a long table
  const N = 720, pt = i => [cx + Math.cos(i / N * TAU - TAU / 4) * rx, cy + Math.sin(i / N * TAU - TAU / 4) * ry], len = [0]; for (let i = 1; i <= N; i++) { const [a, b] = pt(i - 1), [c, d] = pt(i); len.push(len[i - 1] + Math.hypot(c - a, d - b)); }
  const seats = Array.from({ length: n }, (_, k) => { const want = len[N] * k / n; let i = len.findIndex(l => l >= want); if (i < 0) i = 0; const [x, y] = pt(i); return { x, y }; });
  const cols = wide ? lines <= 4 ? Math.max(1, lines) : Math.ceil(lines / 2) : 2, rows = Math.max(1, Math.ceil(lines / cols)), gx = wide ? Math.min(150, (rx - 60) * 1.7 / cols) : 74, gy = wide ? 96 : 76;
  // plates are staggered, so a thread to one doesn't hide behind another
  const plates = Array.from({ length: lines }, (_, i) => { const r = Math.floor(i / cols), inRow = Math.min(cols, lines - r * cols); const c = i % cols, stagger = inRow > 1 ? (c % 2 ? 1 : -1) * (wide ? 20 : 11) : 0; return { x: cx + (c - (inRow - 1) / 2) * gx, y: cy + (r - (rows - 1) / 2) * gy + stagger }; });
  return { height, cx, cy, rx, ry, seats, plates };
}
export function drawTable(t, w, { seat, share, settled, look, seen }) {
  const p = place(t.people.length, t.open ? t.lines.length : 0, w), g = s('svg', { class: 'round', viewBox: `0 0 ${w} ${p.height}`, width: w, height: p.height, 'aria-hidden': 'true', 'data-settled': settled ? 'yes' : null });
  g.append(s('ellipse', { class: 'shade', cx: p.cx, cy: p.cy + 15, rx: p.rx - 48, ry: p.ry - 44 }), s('ellipse', { class: 'top', cx: p.cx, cy: p.cy, rx: p.rx - 48, ry: p.ry - 44 }), settled ? s('ellipse', { class: 'flood', cx: p.cx, cy: p.cy, rx: p.rx - 51, ry: p.ry - 47, style: `transform-origin:${p.cx}px ${p.cy}px` }) : '');
  if (t.open) t.people.forEach((who, i) => t.lines.forEach((l, j) => l.serves.forEach(x => { if (t.wishes.find(v => v.id === x.wish)?.who !== who.id || x.ok === false) return; const a = p.seats[i], b = p.plates[j], mx = (a.x + b.x) / 2 + (p.cx - (a.x + b.x) / 2) * 0.25, my = (a.y + b.y) / 2 + (p.cy - (a.y + b.y) / 2) * 0.25; g.append(s('path', { class: 'thread', 'data-ok': x.ok === true ? 'yes' : 'claimed', pathLength: x.ok === true ? 1 : null, 'data-new': seen && !seen.has(`${l.id}${x.wish}${x.ok}`) ? 'yes' : null, 'data-off': look && look !== who.id ? 'yes' : null, d: `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}` })); })));
  if (t.open) t.lines.forEach((l, j) => { const q = p.plates[j], e = s('text', { x: q.x, y: q.y + 8 }); e.textContent = j + 1; g.append(s('g', { class: 'plate', 'data-by': l.by }, s('circle', { cx: q.x, cy: q.y, r: 21 }), e)); });
  t.people.forEach((who, i) => {
    const q = p.seats[i], st = seat(who.id), a = t.answers[who.id], out = t.open && st !== 'silent' && st !== 'passed' && t.lines.length && !share(who.id).lines, name = s('text', { class: 'name', x: q.x, y: q.y + 50 }); name.textContent = who.name.length > 11 ? `${who.name.slice(0, 10)}…` : who.name;
    g.append(s('g', { class: 'who', 'data-seat': st, 'data-out': out ? 'yes' : null, 'data-yes': a ? a.yes ? 'yes' : 'no' : null, 'data-look': look === who.id ? 'yes' : null, style: `--i:${i}` }, s('circle', { class: 'body', cx: q.x, cy: q.y, r: 29 }), st === 'silent' ? '' : s('g', {}, s('circle', { class: 'eye', cx: q.x - 9, cy: q.y - 3, r: 3.6 }), s('circle', { class: 'eye', cx: q.x + 9, cy: q.y - 3, r: 3.6 }), s('path', { class: 'mouth', d: a?.yes ? `M${q.x - 9} ${q.y + 9} Q${q.x} ${q.y + 18} ${q.x + 9} ${q.y + 9}` : out ? `M${q.x - 8} ${q.y + 14} Q${q.x} ${q.y + 6} ${q.x + 8} ${q.y + 14}` : `M${q.x - 7} ${q.y + 11} H${q.x + 7}` })), name));
  });
  return g;
}
