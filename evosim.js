'use strict';
/* Evolution lab: pick a family, tap through its stages and see the stats, types and new level-up moves change. */
(function () {
    const { $, esc, art, fetchJSON } = window.Dex;
    const API = 'https://pokeapi.co/api/v2/';
    const STATS = [['hp', 'HP'], ['attack', 'ATK'], ['defense', 'DEF'], ['special-attack', 'SPA'], ['special-defense', 'SPD'], ['speed', 'SPE']];
    const sel = $('es-mon'), memo = new Map();
    const get = u => { if (!memo.has(u)) memo.set(u, fetchJSON(u).catch(e => { memo.delete(u); throw e; })); return memo.get(u); };
    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const idOf = u => +u.split('/').filter(Boolean).pop();
    const fill = () => { const cur = sel.value; sel.innerHTML = window.Dex.sortedAll().map(p => `<option value="${p.id}">#${p.id} ${esc(p.name)}</option>`).join(''); sel.value = cur || '4'; };
    fill(); document.addEventListener('dex:gen', fill);
    let stages = [], at = 0;

    function flat(n, parent, out) {
        const id = idOf(n.species.url);
        out.push({ id, name: n.species.name, parent, how: n.evolution_details?.[0] });
        n.evolves_to.forEach(k => flat(k, id, out));
        return out;
    }
    const how = d => {
        if (!d) return '';
        const bits = [];
        if (d.min_level) bits.push(`Level ${d.min_level}`);
        if (d.item) bits.push(`Use ${nice(d.item.name)}`);
        if (d.trigger?.name === 'trade') bits.push('Trade');
        if (d.min_happiness) bits.push('High friendship');
        if (d.known_move) bits.push(`Know ${nice(d.known_move.name)}`);
        if (d.time_of_day) bits.push(`At ${d.time_of_day}`);
        if (d.location) bits.push(`At ${nice(d.location.name)}`);
        return bits.join(' + ') || nice(d.trigger?.name || 'Special');
    };
    const learn = d => {
        const vg = u => idOf(u);
        const top = Math.max(0, ...(d.moves || []).flatMap(m => m.version_group_details.map(v => vg(v.version_group.url))));
        const out = new Map();
        (d.moves || []).forEach(m => m.version_group_details.forEach(v => { if (vg(v.version_group.url) === top && v.move_learn_method.name === 'level-up') out.set(m.move.name, v.level_learned_at); }));
        return out;
    };

    async function load() {
        const st = $('es-status'); st.textContent = 'Loading…'; $('es-out').innerHTML = ''; $('es-chain').innerHTML = '';
        try {
            const sp = await get(`${API}pokemon-species/${sel.value}`);
            const chain = await get(sp.evolution_chain.url);
            stages = flat(chain.chain, 0, []);
            at = Math.max(0, stages.findIndex(s => s.id === +sel.value));
            $('es-count').textContent = `${stages.length} STAGE${stages.length === 1 ? '' : 'S'}`;
            st.textContent = stages.length === 1 ? 'This Pokémon does not evolve.' : 'Tap a stage to compare it with the one it evolves from.';
            await show();
        } catch { st.textContent = 'The lab needs an internet connection.'; }
    }
    async function show() {
        $('es-chain').innerHTML = stages.map((s, i) => `<button type="button" class="es-st${i === at ? ' on' : ''}" role="tab" aria-selected="${i === at}" data-es="${i}"><img width="64" height="64" loading="lazy" crossorigin="anonymous" src="${art(s.id)}" alt=""><span>${esc(nice(s.name))}</span></button>`).join('<i class="es-arrow" aria-hidden="true">→</i>');
        const s = stages[at], par = stages.find(x => x.id === s.parent);
        $('es-out').innerHTML = '<p class="pf-wait">Loading stage…</p>';
        try {
            const [d, pd] = await Promise.all([get(`${API}pokemon/${s.id}`), par ? get(`${API}pokemon/${par.id}`) : null]);
            if (stages[at] !== s) return;
            const bst = x => x.stats.reduce((a, t) => a + t.base_stat, 0);
            const base = k => d.stats.find(t => t.stat.name === k)?.base_stat ?? 0, pbase = k => pd ? (pd.stats.find(t => t.stat.name === k)?.base_stat ?? 0) : 0;
            const bars = STATS.map(([k, l]) => { const v = base(k), dv = pd ? v - pbase(k) : 0; return `<li><b>${l}</b><span class="es-bar"><i style="width:${Math.min(100, v / 2)}%"></i></span><em>${v}</em>${pd ? `<small class="${dv > 0 ? 'up' : dv < 0 ? 'dn' : ''}">${dv > 0 ? '+' : ''}${dv}</small>` : ''}</li>`; }).join('');
            const mine = learn(d), prev = pd ? learn(pd) : new Map();
            const fresh = [...mine].filter(([n]) => !prev.has(n)).sort((a, b) => a[1] - b[1]).slice(0, 12);
            const types = d.types.map(t => `<span class="tag t-${t.type.name}">${t.type.name.toUpperCase()}</span>`).join(' ');
            $('es-out').innerHTML = `<div class="es-card"><img width="160" height="160" crossorigin="anonymous" src="${art(s.id)}" alt="${esc(nice(s.name))}"><div><h3 class="lb-h">${esc(nice(s.name).toUpperCase())}</h3><div class="tags">${types}</div>` +
                (par ? `<p class="goals-note">Evolves from ${esc(nice(par.name))}: <b>${esc(how(s.how))}</b> · total ${bst(d)} (${bst(d) - bst(pd) >= 0 ? '+' : ''}${bst(d) - bst(pd)})</p>` : `<p class="goals-note">Base form · total ${bst(d)}</p>`) +
                `<ul class="es-stats">${bars}</ul></div></div>` +
                `<h3 class="lb-h">${par ? 'NEW MOVES AT THIS STAGE' : 'LEVEL-UP MOVES'}</h3><div class="mv-list">${fresh.map(([n, lv]) => `<button type="button" class="mv-btn" data-move="${esc(n)}"><small>LV ${lv || '—'}</small> ${esc(nice(n))}</button>`).join('') || '<p class="empty">No new level-up moves recorded.</p>'}</div>`;
        } catch { $('es-out').innerHTML = '<p class="pf-wait">Stage data unavailable offline.</p>'; }
    }
    $('es-chain').addEventListener('click', e => { const b = e.target.closest('[data-es]'); if (b) { at = +b.dataset.es; show(); } });
    sel.addEventListener('change', load);
    let done = false; const start = () => { if (!done) { done = true; load(); } };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { start(); o.disconnect(); } }, { rootMargin: '300px' }).observe($('evosim')); else start();
})();
