'use strict';
/* Move tutor / TM planner: how one Pokémon learns each move (level-up, TM/HM, egg, tutor), from the newest game it appears in. */
(function () {
    const { $, esc, fetchJSON } = window.Dex;
    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const sel = $('tu-mon');
    const fill = () => { const cur = sel.value; sel.innerHTML = window.Dex.sortedAll().map(p => `<option value="${p.id}">#${p.id} ${esc(p.name)}</option>`).join(''); sel.value = cur || '25'; };
    fill(); document.addEventListener('dex:gen', fill);
    const METHODS = [['level-up', 'LEVEL-UP'], ['machine', 'TM / HM'], ['egg', 'EGG MOVES'], ['tutor', 'MOVE TUTOR']];
    async function load() {
        const st = $('tu-status'), out = $('tu-out'); st.textContent = 'Loading…'; out.innerHTML = '';
        try {
            const d = await fetchJSON(`https://pokeapi.co/api/v2/pokemon/${sel.value}`);
            const vgId = u => +u.split('/').filter(Boolean).pop();
            let top = 0;
            (d.moves || []).forEach(m => m.version_group_details.forEach(v => { top = Math.max(top, vgId(v.version_group.url)); }));
            const by = {};
            (d.moves || []).forEach(m => m.version_group_details.filter(v => vgId(v.version_group.url) === top).forEach(v => {
                (by[v.move_learn_method.name] ||= []).push({ name: m.move.name, lv: v.level_learned_at });
            }));
            const total = Object.values(by).reduce((a, l) => a + l.length, 0);
            $('tu-count').textContent = `${total} MOVES`;
            st.textContent = `${window.Dex.mon(+sel.value).name} · learnset from the most recent game it appears in`;
            out.innerHTML = METHODS.filter(([k]) => by[k]?.length).map(([k, label]) => {
                const list = by[k].sort((a, b) => a.lv - b.lv || a.name.localeCompare(b.name));
                return `<h3 class="lb-h">${label} (${list.length})</h3><div class="mv-list">${list.map(m => `<button type="button" class="mv-btn" data-move="${esc(m.name)}">${k === 'level-up' ? `<small>LV ${m.lv || '—'}</small> ` : ''}${esc(nice(m.name))}</button>`).join('')}</div>`;
            }).join('') || '<p class="empty">No moves recorded.</p>';
        } catch { st.textContent = 'The planner needs an internet connection.'; }
    }
    sel.addEventListener('change', load);
    let done = false;
    const start = () => { if (!done) { done = true; load(); } };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { start(); o.disconnect(); } }, { rootMargin: '300px' }).observe($('tutor'));
    else start();
})();
