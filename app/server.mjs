// node server.mjs, then open http://localhost:4180
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { loadEnv } from './lib/env.mjs'; import { makeAi } from './lib/ai.mjs'; import { openDb } from './lib/db.mjs'; import { makeSources } from './lib/sources.mjs'; import { makeApp } from './lib/app.mjs';
const root = import.meta.dirname, env = loadEnv(path.join(root, '.env')), ai = makeAi(env); fs.mkdirSync(path.join(root, 'data'), { recursive: true });
const app = makeApp({ db: openDb(path.join(root, 'data/tandem.db')), ai, root, sources: makeSources(fetch, { contact: env.WIKIPEDIA_CONTACT }) }), port = Number(env.PORT) || 4180;
http.createServer(async (q, r) => {
  let body = '', big = false; for await (const c of q) { if (body.length < 250_000) body += c; else big = true; } if (big) body = 'x'.repeat(250_001);
  const o = await app({ method: q.method, url: q.url, headers: q.headers, body }); r.writeHead(o.status, o.headers).end(q.method === 'HEAD' ? undefined : o.body);
}).listen(port, '127.0.0.1', () => { const s = ai.status(); console.log(`Tandem is running at http://localhost:${port}\nAI: ${s.ready ? `${s.provider}, ${s.model}` : s.note}`); });
