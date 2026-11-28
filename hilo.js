'use strict';
/* Higher or Lower — compare a stat of two Pokémon; keep the streak alive. */
(function () {
    const { $, data, art, esc, pad, store, toast } = window.Dex;
    const STATS = [['hp', 'HP'], ['attack', 'ATTACK'], ['defense', 'DEFENSE'], ['special-attack', 'SP. ATK'], ['special-defense', 'SP. DEF'], ['speed', 'SPEED']];
    let streak = 0, best = +store.get('archive-hilo', 0) || 0, a = null, b = null, stat = STATS[0], busy = false;
    const pick = () => data[Math.floor(Math.random() * data.length)].id;
    const val = (d, k) => d.stats.find(s => s.stat.name === k)?.base_stat ?? 0;
    const card = (id, d, hide) => {
        const p = window.Dex.mon(id);
        return `<img crossorigin="anonymous" width="160" height="160" src="${art(id)}" alt="${esc(p.name)}"><b>${esc(p.name.toUpperCase())}</b><span class="hl-val">${hide ? '???' : val(d, stat[0])}</span>`;
    };
    const score = () => { $('hl-score').textContent = `STREAK ${streak} · BEST ${best}`; };
    async function round(tries = 0) {
        busy = true; $('hl-up').disabled = $('hl-down').disabled = true; $('hl-msg').textContent = 'Loading stats…';
        try {
            const ida = b ? b.id : pick(); let idb = pick(); while (idb === ida) idb = pick();
            const [da, db] = await Promise.all([b ? b.d : window.Dex.getPokemon(ida), window.Dex.getPokemon(idb)]);
            a = { id: ida, d: da }; b = { id: idb, d: db };
            stat = STATS[Math.floor(Math.random() * STATS.length)];
            if (val(da, stat[0]) === val(db, stat[0]) && tries < 10) return round(tries + 1);
            $('hl-stat').textContent = stat[1];
            $('hl-a').innerHTML = card(a.id, a.d); $('hl-b').innerHTML = card(b.id, b.d, true);
            $('hl-msg').textContent = `Is ${window.Dex.mon(b.id).name}'s ${stat[1]} higher or lower?`;
            $('hl-up').disabled = $('hl-down').disabled = false;
        } catch { b = null; $('hl-msg').textContent = 'Needs an internet connection — tap HIGHER to retry.'; $('hl-up').disabled = false; $('hl-down').disabled = true; $('hl-up').onclick = () => { $('hl-up').onclick = null; round(); }; }
        busy = false;
    }
    async function guess(up) {
        if (busy || !a || !b) return;
        busy = true; $('hl-up').disabled = $('hl-down').disabled = true;
        $('hl-b').innerHTML = card(b.id, b.d);
        const ok = (val(b.d, stat[0]) > val(a.d, stat[0])) === up;
        $('hl-b').classList.add(ok ? 'win' : 'lose');
        window.Dex.sound?.play(ok ? 'ok' : 'no');
        if (ok) { streak++; if (streak > best) { best = streak; store.set('archive-hilo', best); } $('hl-msg').textContent = 'Correct! ✔'; }
        else { $('hl-msg').textContent = `Wrong — streak ended at ${streak}.`; streak = 0; b = null; }
        score();
        document.dispatchEvent(new CustomEvent('dex:hilo', { detail: { streak, best } }));
        setTimeout(() => { $('hl-b').classList.remove('win', 'lose'); round(); }, ok ? 1100 : 1800);
    }
    $('hl-up').addEventListener('click', e => { if (!e.currentTarget.onclick) guess(true); });
    $('hl-down').addEventListener('click', () => guess(false));
    let started = false;
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !started) { started = true; o.disconnect(); score(); round(); } }, { rootMargin: '200px' }).observe($('hilo'));
})();
