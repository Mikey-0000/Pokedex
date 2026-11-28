'use strict';
/* Abilities explorer: every ability in one searchable list. Tapping one opens the ability page from lookup.js. */
(function () {
    const { $, esc, fetchJSON } = window.Dex;
    let all = null, started = false;
    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    async function paint() {
        const st = $('ab-status');
        try {
            if (!all) { st.textContent = 'Loading…'; all = (await fetchJSON('https://pokeapi.co/api/v2/ability?limit=400')).results.map(r => r.name); }
            const q = $('ab-search').value.trim().toLowerCase().replace(/\s+/g, '-');
            const names = q ? all.filter(n => n.includes(q)) : all;
            $('ab-count').textContent = `${names.length} ABILITIES`;
            st.textContent = '';
            $('ab-list').innerHTML = names.map(n => `<button type="button" class="mv-btn" data-ability="${esc(n)}">${esc(nice(n))}</button>`).join('') || '<p class="empty">No abilities match.</p>';
        } catch { st.textContent = 'Abilities need an internet connection.'; }
    }
    let t; $('ab-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(paint, 150); });
    const start = () => { if (started) return; started = true; paint(); };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { start(); o.disconnect(); } }, { rootMargin: '300px' }).observe($('abilities'));
    else start();
})();
