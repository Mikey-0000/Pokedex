'use strict';
/* Bag: items found while catching and hatching. Use them for better catch odds, faster eggs or a better encounter. */
(function () {
    const { $, store, toast } = window.Dex;
    const ITEMS = {
        great: { name: 'Great Ball', icon: '🔵', desc: 'Next throw is 1.5× as likely to catch', use: () => (act = { mult: 1.5, add: 0, label: 'GREAT BALL' }) },
        razz: { name: 'Razz Berry', icon: '🍓', desc: 'Next throw gets +20% catch chance', use: () => (act = { mult: 1, add: 0.2, label: 'RAZZ BERRY' }) },
        incubator: { name: 'Incubator', icon: '🔥', desc: 'Warms every egg by one day', use: () => { window.Dex.eggWarm?.(1); } },
        lure: { name: 'Lure', icon: '🪤', desc: 'Next wild Pokémon is one you still need', use: () => { lure = true; } }
    };
    let bag = Object.assign({ great: 1, razz: 1, incubator: 0, lure: 0 }, store.get('archive-bag', {}) || {});
    let act = null, lure = false;
    const save = () => store.set('archive-bag', bag);
    window.Dex.bag = {
        count: k => bag[k] | 0,
        give(k, n = 1) { bag[k] = (bag[k] | 0) + n; save(); paint(); toast(`🎒 Found ${n} × ${ITEMS[k].name}!`); },
        /* called by the catch game on every throw */
        takeBoost() { const a = act; act = null; paint(); return a; },
        get boost() { return act; },
        takeLure() { const l = lure; lure = false; paint(); return l; }
    };
    const anchor = $('daycare') || $('eggs') || $('box'); if (!anchor) return;
    const panel = document.createElement('div'); panel.className = 'eggs'; panel.id = 'bag'; anchor.after(panel);
    function paint() {
        panel.innerHTML = `<h3 class="lb-h">BAG</h3><p class="st-note">Items drop when you catch Pokémon or hatch eggs (and from daily stars). Use one before a throw.${act ? ` <b>Active: ${act.label}</b>` : ''}${lure ? ' <b>Active: LURE</b>' : ''}</p><div class="egg-row">` +
            Object.entries(ITEMS).map(([k, it]) => `<button type="button" class="egg bag-it" data-bag="${k}" title="${it.desc}" ${(bag[k] | 0) < 1 ? 'disabled' : ''}><i aria-hidden="true">${it.icon}</i><span>${it.name.toUpperCase()}</span><small>× ${bag[k] | 0}</small></button>`).join('') + '</div>';
    }
    panel.addEventListener('click', e => {
        const b = e.target.closest('[data-bag]'); if (!b) return;
        const k = b.dataset.bag, it = ITEMS[k];
        if ((bag[k] | 0) < 1) return;
        if ((k === 'great' || k === 'razz') && act) return toast('A boost is already active — throw first.');
        if (k === 'lure' && lure) return toast('A lure is already active.');
        bag[k]--; it.use(); save(); paint(); toast(`🎒 Used ${it.name}.`);
    });
    const drop = (p, pool) => { if (Math.random() < p) window.Dex.bag.give(pool[Math.floor(Math.random() * pool.length)]); };
    document.addEventListener('dex:catch', e => { if (!e.detail?.traded) drop(0.35, ['great', 'razz', 'razz', 'lure']); });
    document.addEventListener('dex:hatch', () => drop(0.6, ['incubator', 'great', 'lure']));
    document.addEventListener('dex:elite', () => window.Dex.bag.give('great', 2));
    paint();
})();
