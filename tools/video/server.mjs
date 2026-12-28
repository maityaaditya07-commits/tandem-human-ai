// Records the walkthrough. Run: python3 timing.py out && node server.mjs, then open http://localhost:4187/_/film.html
// Frames land in tools/video/out. When the page title says "done": ./encode.sh out out ../../submission/tandem_walkthrough.mp4
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { resolve } from '../../prototype/server.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'out'); fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)).on('end', () => fs.writeFile(path.join(out, path.basename(u.searchParams.get('n') || 'x')), Buffer.concat(b), e => r.writeHead(e ? 500 : 200).end())); return; }
  const name = path.basename(u.pathname), f = u.pathname.startsWith('/_/') ? path.join(name === 'timing.json' ? out : here, name) : resolve(q.url);
  fs.readFile(f || '', (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }).end(b));
}).listen(4187, '127.0.0.1');
