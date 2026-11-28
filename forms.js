'use strict';
/* Alternate forms: Mega, Gigantamax, regional (Alolan, Galarian, Hisuian, Paldean) and other varieties, as a toggle in each profile. */
(function () {
    const { esc, fetchJSON } = window.Dex;
    const API = 'https://pokeapi.co/api/v2/';
    const cache = new Map();
    const get = u => { if (!cache.has(u)) cache.set(u, fetchJSON(u).catch(e => { cache.delete(u); throw e; })); return cache.get(u); };
    const bst = d => d.stats.reduce((a, s) => a + s.base_stat, 0);
    const label = (base, name) => {
        const rest = name.replace(base + '-', '');
        const map = { mega: 'MEGA', 'mega-x': 'MEGA X', 'mega-y': 'MEGA Y', gmax: 'GIGANTAMAX', alola: 'ALOLAN', galar: 'GALARIAN', hisui: 'HISUIAN', paldea: 'PALDEAN', primal: 'PRIMAL' };
        return map[rest] || rest.split('-').map(w => w.toUpperCase()).join(' ');
    };
    let token = 0;

    async function show(id) {
        const mine = ++token;
        const box = document.getElementById('details'); if (!box) return;
        try {
            const sp = await get(`${API}pokemon-species/${id}`);
            if (mine !== token) return;
            const vars = sp.varieties.filter(v => !v.is_default);
            const host = box.querySelector('.tags'); if (!host || !vars.length) return;
            const old = document.getElementById('pf-forms'); if (old) old.remove();
            const div = document.createElement('div'); div.id = 'pf-forms'; div.className = 'pf-forms'; div.dataset.for = id;
            div.innerHTML = `<small>FORMS</small><button type="button" class="chip on" data-form="" aria-pressed="true">BASE</button>` +
                vars.slice(0, 8).map(v => `<button type="button" class="chip" data-form="${esc(v.pokemon.name)}" aria-pressed="false">${esc(label(sp.name, v.pokemon.name))}</button>`).join('') + '<span class="pf-formnote" role="status"></span>';
            host.after(div);
            div.dataset.base = sp.name;
        } catch { /* offline: no forms row */ }
    }
    document.addEventListener('dex:open', e => { setTimeout(() => show(e.detail.id), 60); });

    document.addEventListener('click', async e => {
        const b = e.target.closest('[data-form]'); if (!b) return;
        const div = b.closest('#pf-forms'), id = +div.dataset.for, note = div.querySelector('.pf-formnote');
        div.querySelectorAll('[data-form]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        const img = document.getElementById('portrait'), tags = document.querySelector('#details .tags');
        const p = window.Dex.mon(id);
        if (!b.dataset.form) { img.src = window.Dex.art(id); tags.innerHTML = p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join(''); note.textContent = ''; return; }
        note.textContent = 'Loading…';
        try {
            const d = await get(`${API}pokemon/${b.dataset.form}`), base = await get(`${API}pokemon/${id}`);
            if (!document.contains(div)) return;
            const a = d.sprites?.other?.['official-artwork']?.front_default || d.sprites?.front_default;
            if (a) img.src = a;
            tags.innerHTML = d.types.map(t => `<span class="tag t-${t.type.name}">${t.type.name.toUpperCase()}</span>`).join('');
            const diff = bst(d) - bst(base);
            note.textContent = `BST ${bst(d)} (${diff >= 0 ? '+' : ''}${diff})`;
        } catch { note.textContent = 'Form unavailable offline.'; }
    });
})();
