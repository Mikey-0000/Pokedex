'use strict';
/* Living Dex: tick off every Pokémon you own, per region. Box catches count automatically; opened profiles count as "seen". */
(function () {
    const { $, store, art, pad, esc, toast } = window.Dex;
    const GENS = window.Dex.GENS;
    const TOTAL = GENS[GENS.length - 1].to;
    const own = new Set(store.get('archive-living', []).filter(n => Number.isInteger(n) && n >= 1 && n <= TOTAL));
    const seen = new Set(store.get('archive-seen', []).filter(n => Number.isInteger(n) && n >= 1 && n <= TOTAL));
    const boxSet = () => new Set(store.get('archive-box', []) || []);
    let gen = 1;

    const save = () => { store.set('archive-living', [...own]); store.set('archive-seen', [...seen]); };
    const owned = id => own.has(id) || boxSet().has(id);
    const count = (g, bx) => { let n = 0; for (let id = g.from; id <= g.to; id++) if (own.has(id) || bx.has(id)) n++; return n; };

    window.Dex.living = {
        see(id) { if (!seen.has(id)) { seen.add(id); save(); } },
        caught: owned,
        total() { const bx = boxSet(); return GENS.reduce((s, g) => s + count(g, bx), 0); },
        seenCount: () => seen.size,
        byGen() { const bx = boxSet(); return GENS.map(g => ({ g, n: count(g, bx), of: g.to - g.from + 1 })); }
    };

    function paintTabs() {
        const bx = boxSet();
        $('lv-gens').innerHTML = GENS.map(g => {
            const n = count(g, bx), of = g.to - g.from + 1, pct = Math.round((n / of) * 100);
            return `<button type="button" class="lv-gen${g.n === gen ? ' on' : ''}${n === of ? ' done' : ''}" data-g="${g.n}" aria-pressed="${g.n === gen}"><b>${g.roman}</b><span>${g.name}</span><i style="--p:${pct}%"></i><small>${n}/${of}</small></button>`;
        }).join('');
        const t = window.Dex.living.total();
        $('lv-total').textContent = `${t} / ${TOTAL}`;
        $('lv-bar').style.width = (t / TOTAL * 100).toFixed(1) + '%';
    }

    function paintGrid() {
        const g = GENS[gen - 1], bx = boxSet();
        const cells = [];
        for (let id = g.from; id <= g.to; id++) {
            const has = own.has(id) || bx.has(id), s = seen.has(id);
            const name = window.Dex.all.has(id) ? window.Dex.mon(id).name : `No.${pad(id)}`;
            cells.push(`<button type="button" class="lv-cell${has ? ' own' : s ? ' seen' : ''}" data-id="${id}" aria-pressed="${has}" title="${esc(name)}${has ? ' — owned' : s ? ' — seen' : ''}"><img loading="lazy" crossorigin="anonymous" width="72" height="72" src="${art(id)}" alt=""><span>${pad(id)}</span>${has ? '<em aria-hidden="true">✔</em>' : ''}</button>`);
        }
        $('lv-grid').innerHTML = cells.join('');
        const n = count(g, bx), of = g.to - g.from + 1;
        $('lv-sub').textContent = `${g.name} · ${n} of ${of} owned${n === of ? ' — COMPLETE! ★' : ''}`;
    }
    const paint = () => { paintTabs(); paintGrid(); };

    $('lv-gens').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { gen = +b.dataset.g; paint(); } });
    $('lv-grid').addEventListener('click', e => {
        const c = e.target.closest('[data-id]'); if (!c) return;
        const id = +c.dataset.id;
        if (boxSet().has(id)) { toast('Caught in the Catch game — it stays in your Box.'); return; }
        if (own.has(id)) own.delete(id); else { own.add(id); seen.add(id); window.Dex.sound?.play('ok'); }
        save(); paint();
        const g = GENS[gen - 1];
        if (count(g, boxSet()) === g.to - g.from + 1) toast(`★ ${g.name} Living Dex complete!`, 4000);
        document.dispatchEvent(new CustomEvent('dex:living'));
    });
    $('lv-all').addEventListener('click', () => { const g = GENS[gen - 1]; for (let id = g.from; id <= g.to; id++) { own.add(id); seen.add(id); } save(); paint(); document.dispatchEvent(new CustomEvent('dex:living')); });
    $('lv-none').addEventListener('click', () => { const g = GENS[gen - 1]; if (!confirm(`Clear all ticks in ${g.name}? Pokémon caught in the Catch game stay.`)) return; for (let id = g.from; id <= g.to; id++) own.delete(id); save(); paint(); document.dispatchEvent(new CustomEvent('dex:living')); });
    document.addEventListener('dex:catch', paint);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) paint(); }, { rootMargin: '300px' }).observe($('living'));
    paintTabs();
})();
