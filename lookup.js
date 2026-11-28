'use strict';
/* Move and ability pages: click any move or ability in a profile to read what it does and who has it. */
(function () {
    const { $, esc, fetchJSON, pad, art } = window.Dex;
    const API = 'https://pokeapi.co/api/v2/';
    const dlg = $('lookup'), body = $('lookup-body');
    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const cache = new Map();
    const get = url => { if (!cache.has(url)) cache.set(url, fetchJSON(url).catch(e => { cache.delete(url); throw e; })); return cache.get(url); };
    const local = names => { const l = window.Dex.lang?.() || 'en'; if (l === 'en') return ''; const n = names.find(x => x.language.name === l) || (l === 'ja' ? names.find(x => x.language.name === 'ja-Hrkt') : null); return n ? n.name : ''; };
    const effect = (entries, chance) => ((entries.find(x => x.language.name === 'en') || {}).short_effect || '').replace('$effect_chance', chance ?? '');
    const grid = (list, cap) => list.slice(0, cap).map(p => { const mon = window.Dex.mon(p.id, p.slug); return `<button type="button" class="pick-btn" data-open="${p.id}" title="${esc(mon.name)}"><img loading="lazy" crossorigin="anonymous" width="48" height="48" src="${art(p.id)}" alt="">${pad(p.id)} ${esc(mon.name)}</button>`; }).join('');
    const ids = arr => arr.map(p => ({ id: +p.url.match(/pokemon\/(\d+)\//)[1], slug: p.name })).filter(p => p.id <= 1025).sort((a, b) => a.id - b.id);

    function show(html) { body.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
    function more(list, name, kind) {
        return list.length > 60 ? `<button type="button" class="btn-sm" data-all="${kind}:${esc(name)}">SHOW ALL ${list.length}</button>` : '';
    }

    async function move(name, all) {
        if (!all) show('<p class="pf-wait">Loading move…</p>');
        try {
            const m = await get(`${API}move/${name}`);
            const learners = ids(m.learned_by_pokemon), lc = local(m.names);
            show(`<h3 class="lk-h">${esc(nice(name))}${lc ? ` <small lang="${window.Dex.lang()}">${esc(lc)}</small>` : ''}</h3>` +
                `<div class="tags"><span class="tag t-${m.type.name}">${m.type.name.toUpperCase()}</span> <span class="tag mv-class">${m.damage_class.name.toUpperCase()}</span></div>` +
                `<p>${esc(effect(m.effect_entries, m.effect_chance) || 'No description recorded.')}</p>` +
                `<ul class="mv-stats"><li><b>POWER</b> ${m.power ?? '—'}</li><li><b>ACCURACY</b> ${m.accuracy ? m.accuracy + '%' : '—'}</li><li><b>PP</b> ${m.pp ?? '—'}</li><li><b>PRIORITY</b> ${m.priority}</li></ul>` +
                `<h4 class="sub">LEARNED BY ${learners.length} POKÉMON</h4><div class="mv-learners">${grid(learners, all ? 2000 : 60)}</div>${all ? '' : more(learners, name, 'move')}`);
        } catch { show('<p class="pf-wait">Details unavailable. Check your internet connection.</p>'); }
    }
    async function ability(name, all) {
        if (!all) show('<p class="pf-wait">Loading ability…</p>');
        try {
            const a = await get(`${API}ability/${name}`);
            const mons = ids(a.pokemon.map(x => x.pokemon)), lc = local(a.names);
            const hidden = new Set(a.pokemon.filter(x => x.is_hidden).map(x => x.pokemon.name));
            const eff = (a.effect_entries.find(x => x.language.name === 'en') || {}).short_effect || (a.flavor_text_entries.find(x => x.language.name === 'en') || {}).flavor_text || 'No description recorded.';
            show(`<h3 class="lk-h">${esc(nice(name))}${lc ? ` <small lang="${window.Dex.lang()}">${esc(lc)}</small>` : ''}</h3>` +
                `<p>${esc(eff.replace(/[\n\f]+/g, ' '))}</p>` +
                `<h4 class="sub">${mons.length} POKÉMON CAN HAVE IT${hidden.size ? ` · ${[...hidden].length} AS A HIDDEN ABILITY ✦` : ''}</h4><div class="mv-learners">${grid(mons, all ? 2000 : 60)}</div>${all ? '' : more(mons, name, 'ability')}`);
        } catch { show('<p class="pf-wait">Details unavailable. Check your internet connection.</p>'); }
    }
    window.Dex.showMove = move; window.Dex.showAbility = ability;

    document.addEventListener('click', e => {
        const m = e.target.closest('[data-move]'), a = e.target.closest('[data-ability]'), all = e.target.closest('[data-all]');
        if (m) move(m.dataset.move);
        else if (a) ability(a.dataset.ability);
        else if (all && dlg.contains(all)) { const [k, n] = all.dataset.all.split(':'); (k === 'move' ? move : ability)(n, true); }
        else if (e.target.closest('[data-open]') && dlg.open && dlg.contains(e.target)) dlg.close();
    });
    $('lookup-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();
