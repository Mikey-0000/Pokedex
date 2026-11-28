'use strict';
/* Daily spotlight: one featured Pokémon per day with a mini-challenge worth a bonus star. */
(function () {
    const { $, store, esc, art, data, toast } = window.Dex;
    const anchor = $('goals') || $('today'); if (!anchor) return;
    const day = new Date(); const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
    let seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    let st = store.get('archive-spotlight', null); if (!st || st.day !== key) st = { day: key, done: false, pick: null };
    const box = document.createElement('div'); box.className = 'goals spot'; box.id = 'spotlight'; anchor.after(box);

    function paint() {
        if (!data.length) return;
        const p = data[Math.floor(rnd() * data.length)], types = window.Dex.types.ORDER;
        const wrong = types.filter(t => !p.types.includes(t)).sort(() => rnd() - 0.5).slice(0, 3);
        const right = p.types[Math.floor(rnd() * p.types.length)];
        const opts = [right, ...wrong].sort(() => rnd() - 0.5);
        box.innerHTML = `<div class="goals-h"><b>TODAY'S SPOTLIGHT</b><span>${st.done ? '✔ BONUS ⭐ EARNED' : 'BONUS ⭐'}</span></div>` +
            `<div class="spot-body"><button type="button" class="spot-art" data-open="${p.id}" aria-label="Open ${esc(p.name)} profile"><img width="96" height="96" crossorigin="anonymous" loading="lazy" src="${art(p.id)}" alt="${esc(p.name)}"></button><div><b>${esc(p.name.toUpperCase())}</b> <small>${esc(p.jp || '')}</small>` +
            (st.done ? `<p class="goals-note">Today's pick: ${p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join(' ')}. Come back tomorrow for a new one!</p>` :
                `<p class="goals-note">Mini-challenge: pick one of ${esc(p.name)}'s types.${st.pick ? ' Not quite — try another!' : ''}</p><div class="ct-opts">${opts.map(o => `<button type="button" class="btn-sm tag t-${o}" data-spot="${o}" data-right="${o === right ? 1 : 0}" ${st.pick === o ? 'disabled' : ''}>${o.toUpperCase()}</button>`).join('')}</div>`) +
            '</div></div>';
    }
    box.addEventListener('click', e => {
        const b = e.target.closest('[data-spot]'); if (!b || st.done) return;
        if (b.dataset.right === '1') { st.done = true; window.Dex.addStars?.(1); toast('⭐ Spotlight solved! Bonus star earned.', 4000); window.Dex.sound?.force('ok'); }
        else { st.pick = b.dataset.spot; window.Dex.sound?.play('bad'); }
        store.set('archive-spotlight', st); const s0 = seed; seed = s0; reseed(); paint();
    });
    /* re-seed so each repaint shows the same Pokémon and the same option order */
    const reseed = () => { seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); };
    reseed(); paint();
    document.addEventListener('dex:gen', () => { reseed(); paint(); });
})();
