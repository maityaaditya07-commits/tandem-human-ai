// One way to talk to either service. The key stays here; replies are checked here; failures keep their name.
export class AiError extends Error { constructor(code, message) { super(message); this.code = code; } }
const SAY = {
  no_key: 'No AI key yet. Copy app/.env.example to app/.env, add a key, and start the server again.',
  bad_key: 'The AI service refused the key. Check it in app/.env.', bad_model: 'The AI service doesn’t know that model. Check the model name in app/.env.',
  busy: 'The AI service is busy or your free limit is used up. Try again in a minute.', down: 'The AI service had a problem. Try again shortly.',
  offline: 'The server can’t reach the AI service. Check your internet connection.', slow: 'The AI took too long to answer. Try again.', bad_reply: 'The AI’s answer came back broken, so it isn’t shown. Try again.',
};
// Visitors to the online version can't change its settings, so it doesn't tell them to.
const ONLINE = { no_key: 'No AI is connected to this site yet.', bad_key: 'The AI service refused this site’s key.', bad_model: 'The AI service doesn’t know this site’s model.', offline: 'This site can’t reach the AI service right now.' };
const SERVICES = {
  nvidia: { url: 'https://integrate.api.nvidia.com/v1/chat/completions', model: 'nvidia/nemotron-3.5-lightning-30b-a3b', extra: { chat_template_kwargs: { enable_thinking: false } } },
  gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-flash-latest', extra: {} },
};
// The first complete {...} or [...] in a reply, ignoring thinking, fences and chatter.
export function parseJson(text) {
  const t = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  for (let i = 0; i < t.length; i++) if (t[i] === '{' || t[i] === '[') {
    let depth = 0, str = false;
    for (let j = i; j < t.length; j++) { const c = t[j]; if (str) { if (c === '\\') j++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{' || c === '[') depth++; else if ((c === '}' || c === ']') && --depth === 0) { try { return JSON.parse(t.slice(i, j + 1)); } catch { break; } } }
  }
  return null;
}
export function makeAi(env, doFetch = fetch, { wait = 1500, timeout = 45000, online = false } = {}) {
  const SAID = online ? { ...SAY, ...ONLINE } : SAY, fail = code => new AiError(code, SAID[code]);
  const provider = env.NVIDIA_API_KEY ? 'nvidia' : env.GEMINI_API_KEY ? 'gemini' : null, s = SERVICES[provider], key = env[`${provider?.toUpperCase()}_API_KEY`], model = env[`${provider?.toUpperCase()}_MODEL`] || s?.model;
  async function once({ system, user, maxTokens = 1200, temperature = 0.4 }) {
    let r; try { r = await doFetch(s.url, { method: 'POST', signal: AbortSignal.timeout(timeout), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ model, messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: user }], max_tokens: maxTokens, temperature, stream: false, ...s.extra }) }); }
    catch (e) { throw fail(e?.name === 'TimeoutError' ? 'slow' : 'offline'); }
    if (!r.ok) throw fail([401, 403].includes(r.status) ? 'bad_key' : r.status === 404 ? 'bad_model' : r.status === 429 ? 'busy' : 'down');
    let c; try { c = (await r.json()).choices?.[0]; } catch { throw fail('bad_reply'); }
    const text = c?.message?.content?.trim(); if (!text || c.finish_reason === 'length') throw fail('bad_reply'); return text;
  }
  async function ask(q) { if (!s) throw fail('no_key'); try { return await once(q); } catch (e) { if (!['busy', 'down'].includes(e.code)) throw e; await new Promise(d => setTimeout(d, wait)); return once(q); } }
  // check(value) returns true, or a sentence saying what is wrong. One second chance, with that sentence.
  async function json(q, check) { let user = q.user; for (let i = 0; i < 2; i++) { const v = parseJson(await ask({ ...q, user })), why = v === null ? 'the reply was not valid JSON' : check(v); if (why === true) return v; user = `${q.user}\n\nYour last reply was rejected: ${why}. Reply with only the corrected JSON.`; } throw fail('bad_reply'); }
  return { ask, json, status: () => ({ ready: !!s, provider, model: model || null, note: s ? null : SAID.no_key }) };
}
