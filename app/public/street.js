import { ROOMS } from '/rooms.js'; import { scene } from '/scenes.js'; import { makeWorld } from '/ride/js/world.js'; import { calm, stillButton, $, el, fill, api, say, online } from '/kit.js';
/* the street */
$('#street').append(...ROOMS.map((r, i) => { const b = el('button', { type: 'button', className: `house ${i % 2 ? 'ai' : 'you'}` }, el('span', { className: 'roof', ariaHidden: 'true' }), el('span', { className: 'window', ariaHidden: 'true' }, scene(r.id)), el('strong', { textContent: r.name }), el('span', { textContent: r.line }), el('em', { textContent: r.open ? 'Open' : `Opens in stage ${r.stage}` })); b.dataset.room = r.id; b.onclick = () => { if (r.open) { b.style.viewTransitionName = 'room'; location.href = r.open; } else openDoor(r); }; const li = el('li', {}, b); li.style.setProperty('--i', i); return li; }));
$('#ai').before(stillButton()); addEventListener('pageshow', () => document.querySelectorAll('.house').forEach(h => { h.style.viewTransitionName = ''; }));
function openDoor(r) {
  const note = el('textarea', { rows: 3, maxLength: 200, id: 'note' }), problem = el('p', { className: 'problem', role: 'alert' }), save = el('button', { type: 'submit', className: 'main', textContent: 'Save note' });
  const form = el('form', {}, el('label', { htmlFor: 'note', textContent: 'What should this room do for you? Leave a note.' }), note, problem, el('div', { className: 'row' }, save, el('button', { type: 'button', textContent: 'Close', onclick: () => $('#door').close() })));
  form.onsubmit = async e => { e.preventDefault(); if (!note.value.trim()) { problem.textContent = 'Write something first.'; return; } save.disabled = true; try { await api('POST', '/api/work', { room: r.id, title: note.value, data: { kind: 'note' } }); $('#door').close(); say('Note saved'); await notes(); } catch (x) { problem.textContent = x.message; } save.disabled = false; };
  fill($('#door'), el('h2', { id: 'door-h', textContent: r.name }), el('p', { textContent: r.more }), el('p', { className: 'stage', textContent: `This room is built in stage ${r.stage}.` }), form); $('#door').showModal();
}
/* saved notes */
async function notes() {
  let list; try { list = await api('GET', '/api/work'); } catch (x) { $('#none').hidden = false; $('#none').textContent = x.message; return; }
  $('#none').hidden = list.length > 0; $('#saved').replaceChildren(...list.map(w => { const room = ROOMS.find(r => r.id === w.room), name = room?.name, del = el('button', { type: 'button', textContent: 'Delete' }); del.setAttribute('aria-label', `Delete: ${w.title}`); del.onclick = async () => { try { await api('DELETE', `/api/work/${w.id}`); say('Deleted'); await notes(); $('#saved-h').focus(); } catch (x) { say(x.message); } }; return el('li', {}, el('b', { textContent: name }), room?.open && !w.note ? el('a', { href: `${room.open}?id=${w.id}`, textContent: w.title }) : el('span', { textContent: w.title }), del); }));
}
/* the ai connection */
let ai = null; const names = { nvidia: 'Nvidia Nemotron', gemini: 'Google Gemini' };
async function health() { const b = $('#ai'); try { ai = (await api('GET', '/api/health')).ai; b.textContent = ai.ready ? `AI key found: ${names[ai.provider]}` : online ? 'No AI connected' : 'Connect an AI'; b.dataset.ready = ai.ready; } catch (x) { b.textContent = 'Server not answering'; } }
$('#ai').onclick = async () => {
  await health(); const out = el('p', { className: 'result', role: 'status' }), test = el('button', { type: 'button', className: 'main', textContent: 'Test it now' });
  test.onclick = async () => { test.disabled = true; out.textContent = 'Asking…'; out.dataset.ok = ''; try { const r = await api('POST', '/api/ai/check', {}); out.textContent = `It answered “${r.reply}” in ${(r.ms / 1000).toFixed(1)} seconds.`; out.dataset.ok = 'yes'; } catch (x) { out.textContent = x.message; out.dataset.ok = 'no'; } test.disabled = false; };
  const steps = el('ol', {}, ...['Get a free key at build.nvidia.com (or aistudio.google.com for Gemini).', 'Copy the file app/.env.example and name the copy .env', 'Paste the key after NVIDIA_API_KEY= and save.', 'Stop the server and start it again.'].map(t => el('li', { textContent: t })));
  fill($('#link'), el('h2', { id: 'link-h', textContent: 'The AI connection' }), el('p', { textContent: ai?.ready ? `Using ${names[ai.provider]}, model ${ai.model}.` : online ? 'No AI is connected to this site yet. You can still use Tandem, Margin, Way Back, Round Table and Skill Garden. Your work is saved only in this browser.' : 'No key yet. The key stays on your computer and is never sent to this page.' }), ai?.ready || online ? null : steps, ai?.ready ? test : null, out, el('button', { type: 'button', textContent: 'Close', onclick: () => $('#link').close() })); $('#link').showModal();
};
/* the landscape */
const world = makeWorld($('#world'), $('#riders')); let t = 0, last = 0, cam = 500, angle = 0.7, mx = 0;
const size = () => { world.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 1.4)); draw(0); };
function draw(dt) { const v = calm.matches ? 0 : 60; t += dt; cam += v * dt; const k = Math.min(0.42, innerWidth / 1900), y = 0.93; angle += v * dt / (74 * k); world.draw({ cam, speed: v, angle, land: 1, hill: 0.5, night: 0, sunX: 0.9, sunY: 0.17, road: y, stripes: 0, near: 0, mx, my: 0, bike: 1, bikeSize: k, bikeX: innerWidth * 0.5, bikeY: innerHeight * y, gear: 'ride', ribbon: 0.9, goodbye: 0 }, t); }
const loop = ms => { const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; if (!document.hidden && !calm.matches) draw(dt); requestAnimationFrame(loop); };
addEventListener('resize', size); addEventListener('pointermove', e => { mx += ((e.clientX / innerWidth * 2 - 1) - mx) * 0.1; }, { passive: true });
$('#saved-h').tabIndex = -1; size(); requestAnimationFrame(loop); health(); notes();
