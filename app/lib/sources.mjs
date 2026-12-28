// Fetches real pages from Wikipedia and finds the sentences closest to a claim.
// A passage can only come from here, so nothing can be called a source unless it was fetched.
export class SourceError extends Error {
  constructor(wait) { super(wait ? `Wikipedia is asking for a pause, so nothing was checked. Try again in ${wait} seconds.` : 'Wikipedia can’t be reached, so nothing was checked. Try again.'); this.code = wait ? 'library_busy' : 'no_library'; }
}

const API = 'https://en.wikipedia.org/w/api.php', HOME = 'https://en.wikipedia.org/wiki/';
const COMMON = new Set('a an the and or but if of in on at to for from by with as is are was were be been being it its this that these those there their they them he she his her we our you your i not no so than then when while which who whom what how why all any some most more much many very can could may might will would should do does did has have had into over about after before between also only just one because through during such other each both up out never ever always every really quite often usually make makes made people thing things'.split(' '));
const same = w => w.replace(/[iy][sz](e|ed|es|ing|ation|ations)$/, 'iz').replace(/our(s|ed|ing)?$/, 'or'); // crystallised = crystallized, colour = color
const stem = w => w.length > 4 ? same(w).replace(/(ies|ing|ed|es|s|e)$/, '') : w;
export const keywords = t => (t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) || []).filter(w => !COMMON.has(w) && (w.length > 1 || /\d/.test(w)));

const cutter = new Intl.Segmenter('en', { granularity: 'sentence' });
export function sentences(text) {
  return text.split('\n').filter(l => l.trim() && !/^\s*=+.*=+\s*$/.test(l)).flatMap(line => {
    const out = [];
    for (const { segment } of cutter.segment(line)) { // glue pieces split after an initial or a short abbreviation
      if (out.length && (/\b(\p{Lu}|c|ca|St|Dr|Mr|Mrs|Ms|vs|e\.g|i\.e)\.\s*$/u.test(out.at(-1)))) out[out.length - 1] += segment; else out.push(segment);
    }
    return out.map(s => s.trim());
  }).filter(s => s.length > 20 && s.length <= 600);
}

export function rank(claim, pages, max = 5) {
  const want = new Set(keywords(claim).map(stem)); if (!want.size) return [];
  const all = pages.flatMap((p, i) => { const title = new Set(keywords(p.title).map(stem)); return sentences(p.text).map(text => ({ page: i, title, text, has: new Set(keywords(text).map(stem)) })); });
  const seen = new Map(); for (const s of all) for (const w of want) if (s.has.has(w)) seen.set(w, (seen.get(w) || 0) + 1);
  const weight = w => Math.log(1 + all.length / (seen.get(w) || all.length)) * (/\d/.test(w) ? 1.6 : 1);
  const total = [...want].reduce((n, w) => n + weight(w), 0) || 1;
  for (const s of all) { let n = 0, hits = 0; for (const w of want) if (s.has.has(w)) { n += weight(w); hits++; } else if (s.title.has(w)) n += weight(w) * 0.5; s.score = hits ? n / total : 0; s.hits = hits; }
  const taken = {}, out = [];
  for (const s of all.filter(s => s.score > 0.2 && s.hits >= Math.min(2, want.size)).sort((a, b) => b.score - a.score)) {
    if ((taken[s.page] = (taken[s.page] || 0) + 1) > 3) continue;
    out.push({ title: pages[s.page].title, url: pages[s.page].url, text: s.text }); if (out.length === max) break;
  }
  return out;
}

// Wikipedia allows an app without contact details about 10 requests a minute, so each search
// asks for the pages and their full text in one request, and requests go one at a time.
export function makeSources(doFetch = fetch, { timeout = 15000, keep = 40, contact = '', sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  const cache = new Map(), agent = `TandemRoom/1.0 (${contact || 'local student prototype'})`; let queue = Promise.resolve();
  async function ask(q) {
    const url = `${API}?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrlimit: '4', gsrsearch: q, prop: 'cirrusdoc|info', cdincludes: 'text', inprop: 'url' })}`;
    let slips = 0; const slip = async why => { console.warn(`Wikipedia: ${why}`); if (slips++) throw new SourceError(); await sleep(800); }; // one dropped request isn't an outage
    for (let again = false; ;) {
      let r; try { r = await doFetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': agent } }); } catch (e) { await slip(e?.cause?.code || e?.name || 'no answer'); continue; }
      if (r.status === 429) { const wait = Math.max(1, Math.ceil(Number(r.headers.get('retry-after')) || 10)); if (again || wait > 12) throw new SourceError(wait); await sleep(wait * 1000); again = true; continue; }
      let v; try { v = r.ok && await r.json(); } catch { v = null; } if (!v || v.error) { await slip(v?.error?.code || `status ${r.status}`); continue; }
      return (v.query?.pages || []).sort((a, b) => a.index - b.index).map(p => ({ title: p.title, url: p.canonicalurl, text: p.cirrusdoc?.[0]?.source?.text })).filter(p => typeof p.text === 'string' && p.url?.startsWith(HOME));
    }
  }
  async function pages(q) {
    if (cache.has(q)) return cache.get(q);
    const mine = queue.then(() => cache.get(q) || ask(q)); queue = mine.catch(() => {});
    const v = await mine; cache.set(q, v); if (cache.size > keep) cache.delete(cache.keys().next().value); return v;
  }
  // Narrow search first. A single passage for a short claim is often a chance match, so then look wider and rank everything together.
  async function find(claim, hint = '') {
    const own = keywords(claim).slice(0, 12), got = new Map(); let best = [];
    for (const q of new Set([keywords(hint).slice(0, 10).join(' '), own.join(' '), own.join(' OR ')])) { if (!q) continue; for (const p of await pages(q)) got.set(p.url, p); best = rank(claim, [...got.values()]); if (best.length > 1 || best.length && own.length > 3) break; }
    return best;
  }
  return { find };
}
