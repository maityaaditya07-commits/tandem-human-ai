// Runs before the first paint: remembers "Pause motion", and lets a house open into its room.
(() => {
  const root = document.documentElement; try { if (localStorage.getItem('still') === 'yes') root.dataset.still = 'yes'; } catch { /* storage may be off */ }
  const quiet = () => root.dataset.still || matchMedia('(prefers-reduced-motion: reduce)').matches;
  addEventListener('pagereveal', e => {
    if (!e.viewTransition) return; if (quiet()) return e.viewTransition.skipTransition();
    const from = globalThis.navigation?.activation?.from?.url, room = from && new URL(from).pathname.split('/')[1];
    const el = location.pathname === '/' ? document.querySelector(`[data-room="${CSS.escape(room || 'none')}"]`) : document.querySelector('main'); if (!el) return;
    el.style.viewTransitionName = 'room'; e.viewTransition.finished.finally(() => { el.style.viewTransitionName = ''; });
  });
  addEventListener('pageswap', e => { if (!e.viewTransition || location.pathname === '/') return; const m = document.querySelector('main'); if (m) m.style.viewTransitionName = 'room'; });
})();
