'use strict';
/* Moves database: search, filter by type / class, and see which Pokémon learn each move. */
(function () {
    const { $, esc, fetchJSON, pad, art } = window.Dex;
    const API = 'https://pokeapi.co/api/v2/';
    const TYPES = window.Dex.types.ORDER;
    const PAGE = 100;
    let all = null, shown = PAGE, started = false, type = '';
    const memo = new Map();
    const get = url => { if (!memo.has(url)) memo.set(url, fetchJSON(url).catch(e => { memo.delete(url); throw e; })); return memo.get(url); };
    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    $('mv-types').innerHTML = '<button class="chip on" data-type="" aria-pressed="true">ALL</button>' +
        TYPES.map(t => `<button class="chip t-${t}" data-type="${t}" aria-pressed="false">${t.toUpperCase()}</button>`).join('');

    async function paint() {
        const status = $('mv-status');
        status.textContent = 'Loading…';
        try {
            if (!all) all = (await get(`${API}move?limit=2000`)).results.map(r => r.name);
            let names = all;
            const q = $('mv-search').value.trim().toLowerCase().replace(/\s+/g, '-');
            if (q) names = names.filter(n => n.includes(q));
            if (type) { const set = new Set((await get(`${API}type/${type}`)).moves.map(m => m.name)); names = names.filter(n => set.has(n)); }
            const cls = $('mv-class').value;
            if (cls) { const set = new Set((await get(`${API}move-damage-class/${cls}`)).moves.map(m => m.name)); names = names.filter(n => set.has(n)); }
            $('mv-count').textContent = `${names.length} MOVES`;
            status.textContent = `SHOWING ${Math.min(shown, names.length)} / ${names.length}`;
            $('mv-list').innerHTML = names.slice(0, shown).map(n => `<button type="button" class="mv-btn" data-name="${esc(n)}">${esc(nice(n))}</button>`).join('') || '<p class="empty">No moves match.</p>';
            $('mv-more').hidden = names.length <= shown;
        } catch { status.textContent = 'The move list needs an internet connection.'; $('mv-list').innerHTML = ''; $('mv-more').hidden = true; }
    }

    async function detail(name, showAll) {
        const box = $('mv-detail');
        box.hidden = false;
        if (!showAll) { box.innerHTML = '<p class="pf-wait">Loading…</p>'; box.scrollIntoView({ block: 'nearest', behavior: window.Dex.reduceMotion ? 'auto' : 'smooth' }); }
        try {
            const m = await get(`${API}move/${name}`);
            const eff = ((m.effect_entries.find(x => x.language.name === 'en') || {}).short_effect || '').replace('$effect_chance', m.effect_chance ?? '');
            const learners = m.learned_by_pokemon.map(p => ({ id: +p.url.match(/pokemon\/(\d+)\//)[1], slug: p.name })).filter(p => p.id <= 1025).sort((a, b) => a.id - b.id);
            const list = showAll ? learners : learners.slice(0, 48);
            box.innerHTML = `<h3>${esc(nice(name))} <span class="tag t-${m.type.name}">${m.type.name.toUpperCase()}</span> <span class="tag mv-class">${m.damage_class.name.toUpperCase()}</span></h3>` +
                `<p>${esc(eff || 'No description recorded.')}</p>` +
                `<ul class="mv-stats"><li><b>POWER</b> ${m.power ?? '—'}</li><li><b>ACCURACY</b> ${m.accuracy ? m.accuracy + '%' : '—'}</li><li><b>PP</b> ${m.pp ?? '—'}</li><li><b>PRIORITY</b> ${m.priority}</li></ul>` +
                `<h4 class="sub">LEARNED BY ${learners.length} POKÉMON</h4>` +
                (learners.length ? `<div class="mv-learners">${list.map(p => { const mon = window.Dex.mon(p.id, p.slug); return `<button type="button" class="pick-btn" data-open="${p.id}" title="${esc(mon.name)}"><img loading="lazy" crossorigin="anonymous" width="48" height="48" src="${art(p.id)}" alt="">${pad(p.id)} ${esc(mon.name)}</button>`; }).join('')}</div>` +
                    (learners.length > list.length ? `<button type="button" class="btn-sm" id="mv-all" data-name="${esc(name)}">SHOW ALL ${learners.length}</button>` : '') : '<p class="pf-wait">No Pokémon learn this move.</p>');
        } catch { box.innerHTML = '<p class="pf-wait">Details unavailable. Check your internet connection.</p>'; }
    }

    $('mv-list').addEventListener('click', e => { const b = e.target.closest('.mv-btn'); if (b) detail(b.dataset.name); });
    $('mv-detail').addEventListener('click', e => { const b = e.target.closest('#mv-all'); if (b) detail(b.dataset.name, true); });
    $('mv-more').addEventListener('click', () => { shown += PAGE; paint(); });
    $('mv-class').addEventListener('change', () => { shown = PAGE; paint(); });
    $('mv-types').addEventListener('click', e => {
        const b = e.target.closest('.chip'); if (!b) return;
        type = b.dataset.type === type ? '' : b.dataset.type; shown = PAGE;
        $('mv-types').querySelectorAll('.chip').forEach(c => { const on = c.dataset.type === type; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
        paint();
    });
    let timer;
    $('mv-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { shown = PAGE; paint(); }, 150); });
    new IntersectionObserver((en, io) => { if (en.some(x => x.isIntersecting) && !started) { started = true; io.disconnect(); paint(); } }, { rootMargin: '500px' }).observe($('moves'));
})();
