'use strict';
/* Pokémon of the Day — the same Pokémon for everyone on a given local date, with a countdown to midnight. */
(function () {
    const { $, data, art, esc, pad } = window.Dex;
    const box = $('today');

    const dayKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    function pick(d) {
        let h = 2166136261;
        for (const c of dayKey(d)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
        return DATA[(h >>> 0) % DATA.length];
    }

    /* visit streak: consecutive local days with a visit; milestones unlock trainer titles */
    const MILES = [[3, 'ROOKIE', 'Rookie Trainer'], [7, 'WEEKLY', 'Dedicated Trainer'], [14, 'ACE', 'Ace Trainer'], [30, 'MASTER', 'Pokémon Master']];
    const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const st = window.Dex.store.get('archive-streak', null) || { last: '', count: 0, best: 0 };
    (function tick() {
        const now = new Date(), today = ymd(now);
        if (st.last === today) return;
        const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        st.count = st.last === ymd(y) ? st.count + 1 : 1;
        st.last = today; st.best = Math.max(st.best || 0, st.count);
        window.Dex.store.set('archive-streak', st);
        const hit = MILES.find(m => m[0] === st.count);
        if (hit) setTimeout(() => window.Dex.toast(`🔥 ${st.count}-DAY STREAK! New title unlocked: ${hit[2]}`, 5000), 1500);
    })();
    window.Dex.streak = { get count() { return st.count; }, get best() { return st.best; }, title: () => [...MILES].reverse().find(m => st.best >= m[0])?.[2] || 'Newcomer' };
    function streakHtml() {
        const next = MILES.find(m => m[0] > st.count);
        return `<div class="potd-streak"><b>🔥 ${st.count}-DAY STREAK</b><small>BEST ${st.best} · ${next ? `${next[0] - st.count} MORE DAY${next[0] - st.count > 1 ? 'S' : ''} TO "${next[2].toUpperCase()}"` : 'ALL TITLES UNLOCKED'}</small>` +
            `<ul>${MILES.map(m => `<li class="${st.best >= m[0] ? 'on' : ''}" title="${m[2]}">${st.best >= m[0] ? '★' : '☆'} ${m[0]}d · ${m[1]}</li>`).join('')}</ul></div>`;
    }

    let shownKey = '';
    function render() {
        const now = new Date();
        const key = dayKey(now);
        if (key !== shownKey) {
            shownKey = key;
            const p = pick(now);
            box.style.setProperty('--tc', TYPE_COLORS[p.types[0]]);
            box.style.setProperty('--tc2', TYPE_COLORS[p.types[1] || p.types[0]]);
            box.innerHTML =
                `<div class="potd-art"><img crossorigin="anonymous" width="475" height="475" src="${art(p.id)}" alt="${esc(p.name)}"></div>` +
                `<div class="potd-info"><b class="red">今日のポケモン / POKÉMON OF THE DAY</b>` +
                `<h2>${p.jp}</h2><p class="potd-en">NO. ${pad(p.id)} · ${esc(p.name.toUpperCase())}</p>` +
                `<div class="tags">${p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join('')}</div>` +
                `<p class="potd-timer">NEXT POKÉMON IN <b id="potd-left">--:--:--</b></p>` +
                `<button type="button" class="btn-sm" data-open="${p.id}">OPEN PROFILE →</button>${streakHtml()}</div>`;
        }
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const s = Math.max(0, Math.floor((midnight - now) / 1000));
        const t = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
        const el = $('potd-left');
        if (el) el.textContent = t;
    }
    render();
    setInterval(render, 1000);
})();
