// The online version has no database. Each visitor's work stays in their own browser, behind the same addresses the server uses at home.
import { history, wishes } from './garden/rules.js';
const KEY = 'tandem-work', KEEP = 500, fail = (status, message) => Object.assign(Error(message), { status });
export function makeStore(box, { now = Date.now, id = () => crypto.randomUUID() } = {}) {
  const read = () => { try { const v = JSON.parse(box.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = l => { try { box.setItem(KEY, JSON.stringify(l)); } catch { throw fail(507, 'This browser has no room left to save, or is set not to. Delete some older work and try again.'); } };
  const newest = l => [...l].sort((a, b) => b.changed - a.changed);
  const work = v => { const title = typeof v?.title === 'string' ? v.title.trim() : ''; if (!title || title.length > 200) throw fail(400, 'A title of 1 to 200 characters is needed.'); if (!v.data || typeof v.data !== 'object') throw fail(400, 'There is nothing to save.'); return { title, data: v.data }; };
  const garden = l => newest(l).find(w => w.room === 'garden' && w.data?.kind === 'garden');
  return {
    owns: url => /^\/api\/(work|garden)(\/|$)/.test(url),
    call(method, url, body) {
      const l = read(), wid = url.match(/^\/api\/work\/([0-9a-f-]{36})$/)?.[1], t = now();
      if (url === '/api/garden') {
        const mine = garden(l), rest = newest(l.filter(w => w.room !== 'garden'));
        if (method === 'GET') return { events: history(rest.slice(0, KEEP)), wishes: wishes(mine?.data.wishes) || {}, capped: rest.length > KEEP };
        const v = wishes(body?.wishes); if (!v) throw fail(400, 'That isn’t a wish this garden knows.'); const data = { kind: 'garden', wishes: v };
        write(mine ? l.map(w => w === mine ? { ...w, data, changed: t } : w) : [...l, { id: id(), room: 'garden', title: 'What I want to keep growing', data, made: t, changed: t }]); return { wishes: v };
      }
      if (!wid && method === 'GET') return newest(l).slice(0, KEEP).map(({ data, ...w }) => ({ ...w, note: data?.kind === 'note' ? 1 : 0 }));
      if (!wid && method === 'POST') { const w = { id: id(), room: body.room, ...work(body), made: t, changed: t }; write([...l, w]); return { id: w.id }; }
      const was = l.find(w => w.id === wid); if (!was) throw fail(404, 'That isn’t here any more.');
      if (method === 'GET') return was;
      if (method === 'PUT') { write(l.map(w => w === was ? { ...w, ...work(body), changed: t } : w)); return { id: wid }; }
      write(l.filter(w => w !== was)); return null;
    },
  };
}
