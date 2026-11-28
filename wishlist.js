'use strict';
/* Wishlist: mark Pokémon you want. Eggs and wild encounters favour them a little. */
(function () {
    const { $, store, esc, art, toast } = window.Dex;
    const set = new Set(store.get('archive-wish', []) || []);
    const save = () => store.set('archive-wish', [...set]);
    const caught = id => !!window.Dex.box?.has(id);
    window.Dex.wish = {
        has: id => set.has(id),
        ids: () => [...set],
        /* chance (default 25%) of choosing from wished, not-yet-caught Pokémon */
        pick(pool, chance = 0.25) {
            const w = pool.filter(p => set.has(p.id) && !caught(p.id));
            return w.length && Math.random() < chance ? w[Math.floor(Math.random() * w.length)] : null;
        },
        label: id => (set.has(id) ? '★ WISHED' : '☆ WISH')
    };
    const fav = $('favourites');
    const panel = document.createElement('div'); panel.className = 'eggs'; panel.id = 'wishlist'; fav?.appendChild(panel);
    function paint() {
        document.querySelectorAll('[data-wish]').forEach(b => { const on = set.has(+b.dataset.wish); b.textContent = window.Dex.wish.label(+b.dataset.wish); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); });
        if (!panel) return;
        panel.innerHTML = `<h3 class="lb-h">WISHLIST (${set.size})</h3><p class="st-note">Pokémon you want to catch or hatch. They show up a bit more often in the Catch game and as eggs until you own them.</p>` +
            (set.size ? `<div class="egg-row">${[...set].map(id => `<button type="button" class="egg ${caught(id) ? 'ready' : ''}" data-open="${id}" title="${esc(window.Dex.mon(id).name)}"><img width="56" height="56" loading="lazy" crossorigin="anonymous" src="${art(id)}" alt="${esc(window.Dex.mon(id).name)}"><span>${caught(id) ? '✔ CAUGHT' : esc(window.Dex.mon(id).name.toUpperCase())}</span></button>`).join('')}</div>` : '<p class="empty">Open a Pokémon and press ☆ WISH.</p>');
    }
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-wish]'); if (!b) return;
        const id = +b.dataset.wish;
        if (set.has(id)) set.delete(id); else set.add(id);
        save(); paint(); toast(set.has(id) ? `⭐ ${window.Dex.mon(id).name} added to your wishlist` : 'Removed from wishlist');
    });
    ['dex:catch', 'dex:gen', 'dex:open'].forEach(ev => document.addEventListener(ev, () => setTimeout(paint, 0)));
    paint();
})();
