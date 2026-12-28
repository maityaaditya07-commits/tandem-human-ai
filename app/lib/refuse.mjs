// Input checks shared by every room. A Refuse is always shown to the person as it is written.
export class Refuse extends Error { constructor(status, message) { super(message); this.status = status; } }

export function words(v, what, max = 600, min = 1) {
  const t = typeof v === 'string' ? v.trim() : '';
  if (t.length < min) throw new Refuse(400, `${what} is missing.`);
  if (t.length > max) throw new Refuse(400, `${what} is too long. Keep it under ${max} characters.`);
  return t;
}
export const maybe = (v, what, max) => v === undefined || v === null || v === '' ? '' : words(v, what, max);
export function many(v, what, max, each) {
  if (!Array.isArray(v)) throw new Refuse(400, `${what} is missing.`);
  if (v.length > max) throw new Refuse(400, `${what}: ${max} at most.`);
  return v.map(each);
}
// For replies from the AI: a short, non-empty string.
export const short = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
