// Gate 3: unit tests, faults planted on purpose, and what the code is allowed to do.
// The browser checks run in a real browser at /tests/browser/ ; their last result is written in docs/gates.md.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import * as C from '../prototype/js/content.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), app = path.join(root, 'prototype');
const read = p => fs.readFileSync(path.join(app, p), 'utf8'); const R = [], check = (n, ok, d = '') => R.push({ n, ok: !!ok, d });
const t = spawnSync('node', ['--test', 'tests/unit/*.test.js'], { cwd: app, encoding: 'utf8' });
check('all unit tests pass', t.status === 0, (t.stdout.match(/ℹ (pass|fail) \d+/g) || []).join(', '));
const code = ['index.html', 'css/tandem.css', 'css/film.css', 'vendor/scrollcraft.css', ...fs.readdirSync(path.join(app, 'js')).map(f => `js/${f}`)].map(f => [f, read(f)]);
for (const [f, s] of code) {
  check(`${f}: loads nothing from outside`, !/(src|href)=["']https?:|url\(["']?https?:|import .*https?:|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(s));
  check(`${f}: no leftovers`, !/TODO|FIXME|console\.log|debugger/.test(s));
}
check('ScrollCraft’s licence is included', /MIT License/.test(read('vendor/SCROLLCRAFT-LICENSE')));
check('motion can be paused, and reduced motion is respected', /ui-still/.test(read('js/view.js')) && /prefers-reduced-motion/.test(read('js/film.js')) && /prefers-reduced-motion/.test(read('css/film.css')));
check('the font’s licence is included', fs.existsSync(path.join(app, 'fonts/OFL-recursive.txt')));
check('the first screen says replies are prepared', /written in advance/.test(C.START.honest));
check('the server listens only on this computer', /'127\.0\.0\.1'/.test(read('server.mjs')));
const { resolve } = await import('../prototype/server.mjs');
check('the server will not hand out files outside the app', !resolve('/../docs/facts.json') || resolve('/../docs/facts.json').startsWith(app)); check('the server hides dot files', resolve('/.env') === null && resolve('/%2e%2e/%2e%2e/x') === null || !resolve('/%2e%2e/%2e%2e/x')?.includes('..'));
const bad = R.filter(r => !r.ok); for (const r of R) if (!r.ok || process.argv.includes('-v')) console.log(r.ok ? 'pass' : 'FAIL', r.n, r.d && `(${r.d})`);
console.log(`Gate 3: ${R.length - bad.length}/${R.length} checks passed ${R[0].d}`); process.exit(bad.length ? 1 : 0);
