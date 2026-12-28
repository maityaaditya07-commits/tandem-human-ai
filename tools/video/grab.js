// Turn the live page in a frame into a picture. The world, the ink and the riders are real canvases, copied as they are;
// the page on top is cloned, frozen and drawn through an SVG.
const b64 = async u => { const a = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
export async function camera(src, W, H) {
  const f = Object.assign(document.createElement('iframe'), { width: W, height: H, src }); f.style.border = 0; document.body.append(f); await new Promise(r => f.onload = r);
  const win = f.contentWindow, doc = f.contentDocument; await doc.fonts.ready;
  let css = ''; for (const u of ['/vendor/scrollcraft.css', '/css/tandem.css', '/css/film.css']) css += await (await fetch(u)).text();
  css = css.replace(/url\(\.\.\/fonts[^)]+\)/, `url(data:font/woff2;base64,${await b64('/fonts/recursive-latin.woff2')})`).replace(/:focus-visible/g, '.shown-focus').replace(/(^|[\s,}])html(?=[\s{,])/g, '$1.root').replace(/html(?=\[)/g, '.root').replace(/(^|[\s,}])body(?=[[:])/g, '$1.body') + '.root{background:none!important;font:400 18px/1.45 Recursive,sans-serif;color:#000}.body{line-height:1.45}.root *{transition:none!important}';
  const ser = new XMLSerializer(), sheet = Object.assign(document.createElement('canvas'), { width: W, height: H }); let sheetScale = 0;
  async function page(scale) { // the HTML layer only, on a clear ground
    const live = doc.body, y0 = win.scrollY, copy = live.cloneNode(true), both = q => [[...live.querySelectorAll(q)], [...copy.querySelectorAll(q)]], root = document.createElement('div'), body = document.createElement('div'); body.className = 'body';
    let [a, b] = both('textarea'); a.forEach((t, i) => { b[i].textContent = t.value; if (t.offsetHeight) b[i].style.height = t.offsetHeight + 'px'; });
    [a, b] = both('input'); a.forEach((t, i) => { t.checked ? b[i].setAttribute('checked', '') : b[i].removeAttribute('checked'); });
    [a, b] = both('.act'); a.forEach((t, i) => { const r = t.getBoundingClientRect(); b[i].style.height = r.height + 'px'; if (r.bottom <= 0 || r.top >= H) b[i].innerHTML = ''; else { const s0 = t.querySelector('.sc-stage'), s1 = b[i].querySelector('.sc-stage'); if (s0) s1.style.cssText += `;position:absolute;left:0;right:0;top:${s0.getBoundingClientRect().top - r.top}px;height:${H}px`; const c0 = t.querySelector('canvas'), c1 = b[i].querySelector('canvas'); if (c0) { const m = document.createElement('img'); m.className = c0.className; m.src = c0.toDataURL(); c1.replaceWith(m); } } });
    const pin = q => { const l = live.querySelector(q), k = copy.querySelector(q); if (!l || !k || !l.offsetHeight) return; const r = l.getBoundingClientRect(), hold = document.createElement('div'); hold.style.cssText = `height:${win.getComputedStyle(l).position === 'fixed' ? 0 : r.height}px;flex:none`; k.replaceWith(hold); k.style.cssText += `;position:absolute;left:0;right:0;width:${W}px;top:${r.top + y0}px;height:${r.height}px;bottom:auto`; body.append(k); };
    if (live.dataset.page === 'start') pin('.film-road'); if (win.getComputedStyle(live.querySelector('#top')).position === 'fixed') pin('#top'); pin('.dock'); pin('.road:not(.big)');
    copy.querySelectorAll('script, noscript, #live, dialog, .layer, [hidden]').forEach(e => e.remove());
    root.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); root.className = 'root sc-ready'; root.dataset.sky = doc.documentElement.dataset.sky; root.style.cssText = `width:${W}px;height:${H}px;overflow:hidden;position:relative`;
    body.dataset.page = live.dataset.page; body.style.cssText = `position:absolute;top:${-y0}px;left:0;width:${W}px;min-height:${H}px;display:flex;flex-direction:column;isolation:auto`; body.prepend(...copy.childNodes); root.append(body);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${ser.serializeToString(root)}</div></foreignObject></svg>`;
    const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(Error('frame would not draw')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    if (sheetScale !== scale) { sheet.width = W * scale; sheet.height = H * scale; sheetScale = scale; } const c = sheet.getContext('2d'); c.clearRect(0, 0, sheet.width, sheet.height); c.drawImage(img, 0, 0, sheet.width, sheet.height);
  }
  async function draw(cx, x, y, w, h, again = true) {
    if (again) await page(w / W); const [world, ink, riders] = win.tandemStage.canvases, over = ink.classList.contains('over');
    const wet = () => { cx.globalCompositeOperation = 'multiply'; cx.drawImage(ink, x, y, w, h); cx.globalCompositeOperation = 'source-over'; };
    cx.drawImage(world, x, y, w, h); if (!over) wet(); cx.drawImage(riders, x, y, w, h); cx.drawImage(sheet, x, y, w, h); if (over) wet();
  }
  const key = k => { const e = doc.querySelector(`[data-key="${k}"]`); if (!e) throw Error('no ' + k); return e; };
  return { f, win, doc, draw, key, W, H, clock: win.tandemClock, stage: win.tandemStage };
}
export const save = async (cv, n, type = 'image/png', q) => { const bin = atob(cv.toDataURL(type, q).split(',')[1]); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); await fetch('/?n=' + n, { method: 'POST', body: a }); };
