'use strict';
/* Stat-range filter. PokéAPI has no bulk stats, so stats are fetched once per Pokémon (a few at a time) and cached on this device. */
(function () {
    const { $, store, state, data } = window.Dex;
    const KEYS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
    let cache = store.get('archive-stats', {}) || {};
    let saveT = 0;
    const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => store.set('archive-stats', cache), 400); };
    const value = (id, k) => { const s = cache[id]; if (!s) return null; return k === 'bst' ? s.reduce((a, b) => a + b, 0) : s[KEYS.indexOf(k)]; };
    window.Dex.stats = { value, has: id => !!cache[id] };
    window.Dex.stats.record = (id, d) => { if (d?.stats && !cache[id]) { cache[id] = KEYS.map(k => d.stats.find(s => s.stat.name === k)?.base_stat ?? 0); persist(); } };

    let loading = false;
    async function ensure(ids, onProgress) {
        const todo = ids.filter(id => !cache[id]); let done = 0;
        if (!todo.length) return true;
        const queue = [...todo];
        const worker = async () => {
            while (queue.length) {
                const id = queue.shift();
                try { const d = await window.Dex.getPokemon(id); window.Dex.stats.record(id, d); } catch { /* skip */ }
                onProgress?.(++done, todo.length);
            }
        };
        await Promise.all(Array.from({ length: 6 }, worker));
        persist();
        return todo.every(id => cache[id]);
    }
    window.Dex.stats.ensure = ensure;

    const sel = $('sf-stat'), min = $('sf-min'), max = $('sf-max'), msg = $('sf-msg');
    async function apply() {
        const k = sel.value;
        if (!k) { state.stat = null; msg.textContent = ''; return window.Dex.render(); }
        if (loading) return;
        const ids = data.map(p => p.id);
        const missing = ids.filter(id => !cache[id]).length;
        if (missing) {
            loading = true; msg.textContent = `Loading stats… 0 / ${missing}`;
            const ok = await ensure(ids, (d, t) => { msg.textContent = `Loading stats… ${d} / ${t}`; });
            loading = false;
            if (!ok) msg.textContent = 'Some stats could not load (offline?). Showing what we have.';
            else msg.textContent = '';
        } else msg.textContent = '';
        state.stat = { k, min: +min.value || 0, max: max.value === '' ? 9999 : +max.value };
        window.Dex.render();
    }
    sel.addEventListener('change', apply);
    let t; [min, max].forEach(i => i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { if (state.stat) { state.stat.min = +min.value || 0; state.stat.max = max.value === '' ? 9999 : +max.value; window.Dex.render(); } }, 250); }));
    document.addEventListener('dex:gen', () => { if (sel.value) { sel.value = ''; state.stat = null; msg.textContent = ''; } });
})();
