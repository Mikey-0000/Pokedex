'use strict';
/* Daycare: leave two Pokémon from your box here. Every couple of days they leave an egg of their baby form, which can inherit a move from a parent. */
(function () {
    const { $, store, esc, art, toast, fetchJSON } = window.Dex;
    const anchor = $('eggs'); if (!anchor) return;
    const API = 'https://pokeapi.co/api/v2/';
    const ymd = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const nice = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    let st = store.get('archive-daycare', null) || { a: 0, b: 0, days: 0, last: ymd(new Date()), warm: 0, made: 0 };
    const save = () => store.set('archive-daycare', st);
    const panel = document.createElement('div'); panel.className = 'eggs'; panel.id = 'daycare'; anchor.after(panel);
    const NEED = 2;

    async function basic(id) {
        let sp = await fetchJSON(`${API}pokemon-species/${id}`);
        for (let i = 0; i < 4 && sp.evolves_from_species; i++) sp = await fetchJSON(sp.evolves_from_species.url);
        return sp.id;
    }
    async function inheritedMove(id) {
        try {
            const d = await fetchJSON(`${API}pokemon/${id}`);
            const vg = u => +u.split('/').filter(Boolean).pop();
            const top = Math.max(0, ...(d.moves || []).flatMap(m => m.version_group_details.map(v => vg(v.version_group.url))));
            const pool = (d.moves || []).filter(m => m.version_group_details.some(v => vg(v.version_group.url) === top && v.move_learn_method.name === 'level-up' && v.level_learned_at > 1)).map(m => m.move.name);
            return pool.length ? nice(pool[Math.floor(Math.random() * pool.length)]) : '';
        } catch { return ''; }
    }
    let making = false;
    async function produce() {
        if (making || !st.a || !st.b || st.days < NEED || window.Dex.eggFull?.()) return;
        making = true;
        try {
            const parent = Math.random() < 0.5 ? st.a : st.b;
            const [id, move] = await Promise.all([basic(parent), inheritedMove(parent)]);
            const egg = { id, left: 2 + Math.floor(Math.random() * 2), shiny: Math.random() < 1 / 64, move, parents: `${window.Dex.mon(st.a).name} & ${window.Dex.mon(st.b).name}` };
            if (window.Dex.eggAdd?.(egg)) { st.days -= NEED; st.made++; save(); toast(`🥚 The daycare has an egg for you${move ? ` (it may know ${move})` : ''}!`, 5000); paint(); }
        } catch { /* offline: try again later */ }
        making = false;
    }
    function addDays(n) { if (st.a && st.b) { st.days = Math.min(6, st.days + n); save(); paint(); produce(); } }
    const today = ymd(new Date());
    if (st.last !== today) { const gap = Math.max(1, Math.min(6, Math.round((new Date(today.replace(/-/g, '/')) - new Date(st.last.replace(/-/g, '/'))) / 864e5))); st.last = today; save(); addDays(gap); }
    const play = () => { if (!(st.a && st.b)) return; st.warm++; if (st.warm >= 4) { st.warm = 0; addDays(1); } else save(); };
    document.addEventListener('dex:battle', play);
    document.addEventListener('dex:catch', e => { if (!e.detail?.traded) play(); });

    function paint() {
        const ids = window.Dex.box?.ids || [];
        const opt = (sel) => `<option value="0">— EMPTY —</option>` + ids.map(id => `<option value="${id}"${id === sel ? ' selected' : ''}>#${id} ${esc(window.Dex.mon(id).name)}</option>`).join('');
        const slot = (k, id) => `<label class="dc-slot">${id ? `<img width="64" height="64" loading="lazy" crossorigin="anonymous" src="${art(id)}" alt="">` : '<i aria-hidden="true">＋</i>'}<select data-dc="${k}" aria-label="Daycare Pokémon ${k.toUpperCase()}">${opt(id)}</select></label>`;
        panel.innerHTML = `<h3 class="lb-h">DAYCARE</h3><p class="st-note">Leave two Pokémon from your box here. Every ${NEED} days they leave an egg of the baby form, and it can inherit a move. Visiting on new days or playing battles and catches counts.</p>` +
            `<div class="dc-row">${slot('a', st.a)}${slot('b', st.b)}</div>` +
            `<p class="st-note" role="status">${st.a && st.b ? `Days together: ${Math.min(st.days, NEED)} / ${NEED}${window.Dex.eggFull?.() && st.days >= NEED ? ' — your egg slots are full, hatch one first' : ''} · eggs made: ${st.made}` : 'Pick two Pokémon from your box.'}</p>`;
    }
    panel.addEventListener('change', e => { const k = e.target.dataset.dc; if (!k) return; st[k] = +e.target.value; if (st.a && st.b && st.a === st.b) { st[k] = 0; toast('Pick two different Pokémon.'); } save(); paint(); });
    ['dex:catch', 'dex:hatch'].forEach(ev => document.addEventListener(ev, () => { paint(); produce(); }));
    paint(); produce();
})();
