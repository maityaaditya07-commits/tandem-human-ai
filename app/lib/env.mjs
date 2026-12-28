import fs from 'node:fs';
export function parseEnv(text) {
  const out = {};
  for (const l of text.split(/\r?\n/)) { const m = l.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/); if (m) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2'); }
  return out;
}
// Settings from the .env file, with real environment variables taking priority.
export function loadEnv(file) { let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch { /* no file yet */ } const e = parseEnv(t); for (const k of ['NVIDIA_API_KEY', 'NVIDIA_MODEL', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'PORT']) if (process.env[k]) e[k] = process.env[k]; return e; }
