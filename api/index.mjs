// The online version's only server code: AI replies and Wikipedia checks. It keeps no work; that stays in each visitor's browser.
import { makeApp } from '../app/lib/app.mjs'; import { makeAi } from '../app/lib/ai.mjs'; import { makeSources } from '../app/lib/sources.mjs';
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL, none = { ok: () => true, list: () => [], all: () => [], garden: () => null, get: () => null, add() { throw Error('nothing is stored here'); }, put: () => false, del: () => false };
const app = makeApp({ db: none, root: '/', online: true, ai: makeAi(process.env, fetch, { timeout: 25000, online: true }), sources: makeSources(fetch, { contact: site ? `https://${site}` : '' }) });
export default async function handler(q, r) {
  let body = ''; if (q.method !== 'GET' && q.method !== 'HEAD') for await (const c of q) { body += c; if (body.length > 250_000) break; }
  const u = new URL(q.url, 'http://x'), p = u.searchParams.get('p'), url = (p ? `/api/${p}` : u.pathname).replace(/\/$/, '');
  const o = /^\/api\/(work|garden)/.test(url) ? { status: 404, headers: { 'content-type': 'application/json' }, body: '{"error":"Work is kept in your own browser here."}' } : await app({ method: q.method, url, headers: q.headers, body });
  r.writeHead(o.status, o.headers).end(o.body);
}
