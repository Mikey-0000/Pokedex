'use strict';
/* Daily challenges: three small goals a day. Finishing all three earns a star; stars unlock trainer-card designs. */
(function () {
    const { $, store, toast } = window.Dex;
    const GOALS = [
        { id: 'catch', text: n => `Catch ${n} Pokémon in the Catch game`, n: [1, 2, 3], ev: 'dex:catch', add: () => 1 },
        { id: 'win', text: n => `Win ${n} battle${n > 1 ? 's' : ''}`, n: [1, 2], ev: 'dex:battle', add: e => (e.detail.won ? 1 : 0) },
        { id: 'quiz', text: n => `Answer ${n} quiz questions correctly`, n: [3, 5], ev: 'dex:quiz', add: () => 1 },
        { id: 'tower', text: n => `Reach floor ${n} of the Battle Tower`, n: [2, 3], ev: 'dex:tower', max: e => e.detail.floors },
        { id: 'hilo', text: n => `Get a streak of ${n} in Higher or Lower`, n: [2, 3, 4], ev: 'dex:hilo', max: e => e.detail.streak },
        { id: 'look', text: n => `Open ${n} Pokémon profiles`, n: [3, 5], ev: 'dex:open', add: () => 1 },
        { id: 'fav', text: n => `Favourite ${n} Pokémon`, n: [1, 2], ev: 'dex:fav', add: e => (e.detail.on ? 1 : 0) },
        { id: 'shiny', text: () => 'Preview a shiny colour in a profile', n: [1], ev: 'dex:shiny', add: () => 1 }
    ];
    const today = (() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; })();
    const seed = [...today].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rng = (() => { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    const picked = [...GOALS].sort(() => rng() - 0.5).slice(0, 3).map(g => ({ g, n: g.n[Math.floor(rng() * g.n.length)] }));

    let st = store.get('archive-goals', null);
    if (!st || st.day !== today) st = { day: today, p: {}, done: false };
    let stars = +store.get('archive-stars', 0) || 0;
    window.Dex.stars = () => stars;
    window.Dex.addStars = n => { stars += n; store.set('archive-stars', stars); document.dispatchEvent(new CustomEvent('dex:stars', { detail: { stars } })); };
    const save = () => store.set('archive-goals', st);

    const box = document.createElement('section');
    box.id = 'goals'; box.className = 'goals'; box.setAttribute('aria-label', 'Daily challenges');
    const anchor = $('today'); if (anchor) anchor.after(box); else return;

    function paint() {
        const doneN = picked.filter(({ g, n }) => (st.p[g.id] || 0) >= n).length;
        box.innerHTML = `<div class="goals-h"><b>DAILY CHALLENGES</b><span>${doneN} / 3 · ⭐ ${stars}</span></div><ul>` +
            picked.map(({ g, n }) => { const v = Math.min(st.p[g.id] || 0, n); const ok = v >= n; return `<li class="${ok ? 'ok' : ''}"><span>${ok ? '✔' : '○'} ${g.text(n)}</span><small>${v}/${n}</small></li>`; }).join('') +
            `</ul><p class="goals-note">${doneN === 3 ? 'All done today — come back tomorrow for new goals!' : 'Finish all three for a ⭐. 5 ⭐ unlocks the Neon card design, 15 ⭐ the Galaxy card.'}</p>`;
    }
    function bump(g, e) {
        const target = picked.find(x => x.g === g); if (!target) return;
        const before = st.p[g.id] || 0;
        st.p[g.id] = g.max ? Math.max(before, g.max(e)) : before + g.add(e);
        if (st.p[g.id] >= target.n && before < target.n) toast(`✔ Challenge done: ${g.text(target.n)}`, 3200);
        if (!st.done && picked.every(({ g: x, n }) => (st.p[x.id] || 0) >= n)) {
            st.done = true; stars++; store.set('archive-stars', stars);
            setTimeout(() => toast(`⭐ All daily challenges complete! You now have ${stars} star${stars > 1 ? 's' : ''}.`, 4500), 900);
            document.dispatchEvent(new CustomEvent('dex:stars', { detail: { stars } }));
        }
        save(); paint();
    }
    document.addEventListener('dex:stars', e => { if (e.detail.stars !== stars) { stars = e.detail.stars; paint(); } });
    GOALS.forEach(g => document.addEventListener(g.ev, e => bump(g, e)));
    paint();
})();
