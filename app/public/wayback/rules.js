// A plan to reach someone. Once you leave, the room is shut until it's time, then asks one question.
const two = n => String(n).padStart(2, '0');
export const stamp = ms => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`; };
export const DID = { call: 'You and X talked', visit: 'You and X talked', message: 'You wrote to X' };
export const DO = { call: 'Call', visit: 'Go and see', message: 'Write to' };
export const start = () => ({ kind: 'way', who: '', how: 'call', when: '', hope: '', opener: '', helped: false, suggested: null, from: null, left: null, word: null });
const at = s => new Date(s.when).getTime();
export function missing(s, now) { const m = []; if (!s.who.trim()) m.push('who'); if (!s.when || !(at(s) > now - 120_000)) m.push('when'); if (!s.opener.trim()) m.push('opener'); return m; }
export const leave = (s, now) => ({ ...s, left: now, until: Math.max(at(s), now) + 15 * 60_000 }), replan = s => ({ ...s, left: null }), back = (s, word) => ({ ...s, word, done: Date.now() });
export const phase = (s, now) => s.word !== null ? 'back' : !s.left ? 'planning' : now < s.until ? 'away' : 'ask';
export function calendar(s, now, uid) {
  const esc = t => t.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n'), local = s.when.replace(/[-:]/g, '') + '00', enc = new TextEncoder();
  const fold = l => { const out = []; let cur = ''; for (const c of l) { if (enc.encode(cur + c).length > 74) { out.push(cur); cur = ' '; } cur += c; } return [...out, cur].join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tandem//Way Back//EN', 'BEGIN:VEVENT', `UID:${uid}@tandem.local`, `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${local}`, 'DURATION:PT30M', `SUMMARY:${esc(`${DO[s.how]} ${s.who}`)}`, `DESCRIPTION:${esc(`Start with: ${s.opener}`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${DO[s.how]} ${s.who}`)}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
