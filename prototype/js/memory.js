// One remembered thing, kept only if the person says yes, in their own browser.
import { GEARS } from './content.js';
const KEY = 'tandem.gear';
export function memory(store) {
  return {
    gear() { try { const g = store.getItem(KEY); return Object.hasOwn(GEARS, g ?? '') ? g : null; } catch { return null; } },
    remember(g) { try { store.setItem(KEY, g); return true; } catch { return false; } },
    forget() { try { store.removeItem(KEY); } catch { /* nothing was kept */ } },
  };
}
