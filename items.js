'use strict';
/* Items & berries browser: searchable lists from PokéAPI with an inline detail panel. */
(function () {
    const { $, esc, toast, fetchJSON } = window.Dex;
    const API = 'https://pokeapi.co/api/v2/';
    const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';
    const PAGE = 120;
    const lists = { items: null, berries: null };
    let tab = 'items', shown = PAGE, started = false;

    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const sprite = (name, t) => `${SPRITE}${t === 'berries' ? name + '-berry' : name}.png`;
    const grid = $('it-grid');

    async function ensure(t) {
        if (lists[t]) return lists[t];
        const d = await fetchJSON(`${API}${t === 'berries' ? 'berry' : 'item'}?limit=3000`);
        lists[t] = d.results.map(r => r.name);
        return lists[t];
    }

    async function paint() {
        const status = $('it-status');
        status.textContent = 'Loading…';
        let names;
        try { names = await ensure(tab); }
        catch { status.textContent = 'The bag needs an internet connection.'; grid.innerHTML = ''; $('it-more').hidden = true; return; }
        const q = $('it-search').value.trim().toLowerCase().replace(/\s+/g, '-');
        const hits = q ? names.filter(n => n.includes(q)) : names;
        status.textContent = `SHOWING ${Math.min(shown, hits.length)} / ${hits.length} ${tab.toUpperCase()}`;
        grid.innerHTML = hits.slice(0, shown).map(n =>
            `<button type="button" class="it-btn" data-name="${esc(n)}" title="${esc(nice(n))}"><img loading="lazy" crossorigin="anonymous" width="48" height="48" src="${sprite(n, tab)}" alt=""><span>${esc(nice(n))}${tab === 'berries' ? ' Berry' : ''}</span></button>`).join('');
        $('it-more').hidden = hits.length <= shown;
    }

    grid.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('missing'); }, true);

    const entry = (arr, key = 'short_effect') => (arr.find(x => x.language.name === 'en') || {})[key] || '';
    const flavor = d => { const f = d.flavor_text_entries.filter(x => x.language.name === 'en'); return f.length ? f[f.length - 1].text.replace(/[\n\f]+/g, ' ') : ''; };

    async function detail(name) {
        const box = $('it-detail');
        box.hidden = false;
        box.innerHTML = '<p class="pf-wait">Loading…</p>';
        box.scrollIntoView({ block: 'nearest', behavior: window.Dex.reduceMotion ? 'auto' : 'smooth' });
        try {
            if (tab === 'berries') {
                const [b, it] = await Promise.all([fetchJSON(`${API}berry/${name}`), fetchJSON(`${API}item/${name}-berry`).catch(() => null)]);
                const flavors = b.flavors.filter(f => f.potency > 0);
                box.innerHTML = `<img crossorigin="anonymous" src="${sprite(name, 'berries')}" alt="" width="96" height="96"><div><h3>${esc(nice(name))} Berry</h3>` +
                    (it ? `<p>${esc(entry(it.effect_entries) || flavor(it))}</p>` : '') +
                    `<ul class="pf-facts"><li><b>GROWTH</b> ${b.growth_time} h · up to ${b.max_harvest} berries</li><li><b>SIZE</b> ${b.size / 10} cm · ${esc(b.firmness.name.replace(/-/g, ' '))}</li>` +
                    `<li><b>NAT. GIFT</b> <span class="tag t-${b.natural_gift_type.name}">${b.natural_gift_type.name.toUpperCase()}</span> power ${b.natural_gift_power}</li>` +
                    `<li><b>FLAVOURS</b> ${flavors.length ? flavors.map(f => `${esc(f.flavor.name)} ${f.potency}`).join(' · ') : 'none'}</li></ul></div>`;
            } else {
                const d = await fetchJSON(`${API}item/${name}`);
                box.innerHTML = `<img crossorigin="anonymous" src="${sprite(name, 'items')}" alt="" width="96" height="96"><div><h3>${esc(nice(name))}</h3>` +
                    `<p>${esc(entry(d.effect_entries) || flavor(d) || 'No description recorded.')}</p>` +
                    `<ul class="pf-facts"><li><b>CATEGORY</b> ${esc(d.category.name.replace(/-/g, ' '))}</li><li><b>COST</b> ${d.cost ? '₽' + d.cost : '—'}</li>` +
                    (d.attributes.length ? `<li><b>TAGS</b> ${d.attributes.map(a => esc(a.name.replace(/-/g, ' '))).join(', ')}</li>` : '') + `</ul></div>`;
            }
        } catch { box.innerHTML = '<p class="pf-wait">Details unavailable. Check your internet connection.</p>'; }
    }

    grid.addEventListener('click', e => { const b = e.target.closest('.it-btn'); if (b) detail(b.dataset.name); });
    $('it-more').addEventListener('click', () => { shown += PAGE; paint(); });
    let timer;
    $('it-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { shown = PAGE; paint(); }, 120); });
    $('it-tabs').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || b.dataset.tab === tab) return;
        tab = b.dataset.tab; shown = PAGE;
        $('it-tabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
        $('it-search').placeholder = `Search ${tab}…`;
        $('it-detail').hidden = true;
        paint();
    });
    new IntersectionObserver((en, io) => { if (en.some(x => x.isIntersecting) && !started) { started = true; io.disconnect(); paint(); } }, { rootMargin: '500px' }).observe($('items'));
})();
