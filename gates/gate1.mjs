// Gate 1: every fact used in the entry must have been found at its source,
// must have survived an independent attempt to refute it, and must link to a page that opens.
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { facts } = JSON.parse(fs.readFileSync(path.join(root, 'docs/facts.json'), 'utf8'));
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const words = s => s.trim().split(/\s+/).filter(Boolean).length;

const status = url => new Promise(done => execFile('curl',
  ['-sSL', '--max-time', '30', '-o', '/dev/null', '-w', '%{http_code}',
   '-A', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126 Safari/537.36', url],
  (err, out) => done((out || '000').trim())));

check('there are facts to check', facts.length > 0, `${facts.length} facts`);
check('fact ids are unique', new Set(facts.map(f => f.id)).size === facts.length);
for (const f of facts) {
  check(`${f.id} source was opened by the finder`, f.found?.opened_source === true && f.found?.verdict !== 'wrong' && f.found?.verdict !== 'unverifiable', f.found?.verdict);
  // If the first wording was refuted, only the corrected wording may be used, and only
  // with the passage from the source that supports it written down.
  const corrected = f.refutation?.survives === false && f.rejected_wording && f.wording !== f.rejected_wording && f.recheck?.excerpt?.length > 20;
  check(`${f.id} wording survived refutation, or was corrected and checked again`, f.refutation?.survives === true || corrected, f.refutation?.reason?.slice(0, 90));
  check(`${f.id} wording is short and plain`, f.wording && words(f.wording) <= 26, `${words(f.wording || '')} words`);
  check(`${f.id} names its source and link`, f.source && /^https:\/\//.test(f.url));
}
const urls = [...new Set(facts.map(f => f.url))];
const codes = await Promise.all(urls.map(status));
urls.forEach((u, i) => {
  // Some publishers answer scripts with 403 but open normally in a browser.
  // Those count only if someone opened the page in a real browser and recorded it.
  const viaBrowser = facts.some(f => f.url === u && f.opened_in_browser === true);
  check(`link opens: ${u}`, codes[i] === '200' || viaBrowser, `HTTP ${codes[i]}${viaBrowser ? ', opened in browser' : ''}`);
});

const failed = results.filter(r => !r.ok);
for (const r of results) if (!r.ok || process.argv.includes('-v')) console.log(r.ok ? 'pass' : 'FAIL', r.name, r.detail ? `(${r.detail})` : '');
console.log(`Gate 1: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
