// The whole server as one function: request in, response out. server.mjs only connects it to a port.
import fs from 'node:fs/promises'; import path from 'node:path'; import { randomUUID } from 'node:crypto'; import { AiError } from './ai.mjs'; import { KEEP } from './keep.mjs';
import { Refuse } from './refuse.mjs'; import { makeSources, SourceError } from './sources.mjs'; import { checkClaim } from './check.mjs'; import { tandem } from './rooms/tandem.mjs'; import { fog } from './rooms/fog.mjs'; import { chair } from './rooms/chair.mjs'; import { wayback } from './rooms/wayback.mjs'; import { council } from './rooms/council.mjs'; import { margin } from './rooms/margin.mjs'; import { table } from './rooms/table.mjs'; import { history, wishes } from '../public/garden/rules.js';
export const ROOMS = ['tandem', 'fog', 'chair', 'garden', 'council', 'margin', 'wayback', 'table'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
const LIMIT = 200_000, SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' };
// What each room can ask the server to do. A Map, so only what is listed here exists.
const ACTIONS = new Map(Object.entries({ check: checkClaim, 'tandem/line': tandem.line, 'tandem/view': tandem.view, 'fog/ask': fog.ask, 'chair/listen': chair.listen, 'wayback/opener': wayback.opener, 'council/voice': council.voice, 'council/answer': council.answer, 'margin/note': margin.note, 'table/hear': table.hear, 'table/draft': table.draft, 'table/room': table.room }));
export function makeApp({ db, ai, root, sources = makeSources(), perMinute = 20, online = false }) {
  const uses = new Map(), json = (status, v, headers = {}) => ({ status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers }, body: JSON.stringify(v) });
  const local = h => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h || '');
  const read = r => { if (r.body.length > LIMIT) throw new Refuse(413, 'That is too large to save.'); let v; try { v = JSON.parse(r.body || '{}'); } catch { throw new Refuse(400, 'That request could not be read.'); } if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Refuse(400, 'That request could not be read.'); return v; };
  const work = (v, needRoom) => { if (needRoom && !ROOMS.includes(v.room)) throw new Refuse(400, 'There is no such room.'); const title = typeof v.title === 'string' ? v.title.trim() : ''; if (!title || title.length > 200) throw new Refuse(400, 'A title of 1 to 200 characters is needed.'); if (!v.data || typeof v.data !== 'object') throw new Refuse(400, 'There is nothing to save.'); return { room: v.room, title, data: v.data }; };
  const spend = who => { const now = Date.now(), t = (uses.get(who) || []).filter(x => now - x < 60_000); if (t.length >= perMinute) throw new Refuse(429, 'That’s a lot of questions at once. Wait a minute.'); t.push(now); uses.set(who, t); if (uses.size > 5000) uses.clear(); };
  async function api(r, p, who) {
    const at = `${r.method} ${p}`, id = p.match(/^\/api\/work\/([0-9a-f-]{36})$/)?.[1];
    if (at === 'GET /api/health') return json(200, { ok: true, db: db.ok(), ai: ai.status() });
    if (at === 'POST /api/ai/check') { spend(who); const t = Date.now(), reply = await ai.ask({ system: 'You are a connection test.', user: 'Reply with exactly one word: ready', maxTokens: 20, temperature: 0.1 }); return json(200, { reply: reply.slice(0, 80), ms: Date.now() - t, ...ai.status() }); }
    const act = r.method === 'POST' && ACTIONS.get(p.slice(5)); if (act) { const body = read(r); spend(who); return json(200, await act(body, { ai, sources })); }
    if (p === '/api/garden') { // grown from this visitor's own work; no AI is involved
      const mine = db.garden(who);
      if (r.method === 'GET') { const all = db.all(who); return json(200, { events: history(all.slice(0, KEEP)), wishes: wishes(mine?.data.wishes) || {}, capped: all.length > KEEP }); }
      if (r.method === 'PUT') { const v = wishes(read(r).wishes); if (!v) throw new Refuse(400, 'That isn’t a wish this garden knows.'); const w = { title: 'What I want to keep growing', data: { kind: 'garden', wishes: v } }; if (mine) db.put(mine.id, who, w); else db.add(who, { id: randomUUID(), room: 'garden', ...w }); return json(200, { wishes: v }); }
    }
    if (at === 'GET /api/work') return json(200, db.list(who));
    if (at === 'POST /api/work') { const w = { id: randomUUID(), ...work(read(r), true) }; db.add(who, w); return json(201, { id: w.id }); }
    if (id) { const none = json(404, { error: 'That isn’t here any more.' }); if (r.method === 'GET') { const w = db.get(id, who); return w ? json(200, w) : none; } if (r.method === 'PUT') return db.put(id, who, work(read(r))) ? json(200, { id }) : none; if (r.method === 'DELETE') return db.del(id, who) ? { status: 204, headers: {}, body: '' } : none; }
    return json(404, { error: 'There is nothing at that address.' });
  }
  async function file(p) { // two public folders, and nothing else
    let q; try { q = decodeURIComponent(p); } catch { return null; } if (q.includes('\0') || q.split('/').some(s => s.startsWith('.'))) return null;
    const ride = q.startsWith('/ride/'), base = ride ? path.resolve(root, '../prototype') : path.join(root, 'public'); let f = path.join(base, ride ? q.slice(6) : q); if (q.endsWith('/')) f = path.join(f, 'index.html');
    if (!f.startsWith(base + path.sep) || !TYPES[path.extname(f)]) return null; try { return { status: 200, headers: { 'content-type': TYPES[path.extname(f)] }, body: await fs.readFile(f) }; } catch { return null; }
  }
  return async function handle(r) {
    const h = r.headers, seen = h.cookie?.match(/(?:^|;\s*)who=([0-9a-f-]{36})/)?.[1], who = seen || randomUUID(); let out;
    try {
      const from = h.origin?.replace(/^https?:\/\//, ''); if (online ? h.origin && from !== h.host : !local(h.host) || h.origin && !local(from)) throw new Refuse(403, 'This app only answers its own pages.');
      const p = r.url.split('?')[0]; out = p.startsWith('/api/') ? await api(r, p, online ? h['x-forwarded-for']?.split(',')[0].trim() || who : who) : r.method === 'GET' || r.method === 'HEAD' ? p === '/ride' ? { status: 302, headers: { location: '/ride/' }, body: '' } : await file(p) : null; out ||= json(404, { error: 'There is nothing at that address.' });
    } catch (e) { if (e instanceof Refuse) out = json(e.status, { error: e.message }); else if (e instanceof AiError) out = json(e.code === 'no_key' ? 503 : 502, { code: e.code, error: e.message }); else if (e instanceof SourceError) out = json(502, { code: e.code, error: e.message }); else { console.error(e); out = json(500, { error: 'Something went wrong on the server. Nothing was lost.' }); } }
    return { ...out, headers: { ...SAFE, ...out.headers, ...(seen ? {} : { 'set-cookie': `who=${who}; Path=/; HttpOnly; SameSite=Strict;${online ? ' Secure;' : ''} Max-Age=31536000` }) } };
  };
}
