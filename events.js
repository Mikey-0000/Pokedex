'use strict';
/* Seasonal events: banner, falling particles, themed featured Pokémon and a daily gift. ?event=winter previews one. */
(function () {
    const { $, store, data, art, esc, toast } = window.Dex;
    const EVENTS = [
        { id: 'pokemonday', name: 'POKÉMON DAY', icon: '🎂', from: [2, 25], to: [3, 2], types: ['electric', 'normal'], fall: ['✦', '★'], blurb: 'Celebrating the anniversary — Electric and Normal types take the spotlight.' },
        { id: 'spring', name: 'SPRING BLOOM', icon: '🌸', from: [3, 15], to: [4, 20], types: ['grass', 'fairy', 'bug'], fall: ['🌸', '🍃'], blurb: 'Flowers are out. Grass, Fairy and Bug types are in season.' },
        { id: 'summer', name: 'SUMMER SPLASH', icon: '🌊', from: [6, 25], to: [8, 20], types: ['water', 'fire'], fall: ['💧', '☀'], blurb: 'Hot days, cool water. Water and Fire types are featured.' },
        { id: 'halloween', name: 'HAUNTED HALLOWEEN', icon: '🎃', from: [10, 22], to: [11, 2], types: ['ghost', 'dark', 'poison'], fall: ['🎃', '🦇'], blurb: 'Spooky season. Ghost, Dark and Poison types lurk in the shadows.' },
        { id: 'winter', name: 'WINTER FESTIVAL', icon: '❄️', from: [12, 1], to: [1, 6], types: ['ice', 'steel', 'flying'], fall: ['❄', '✦'], blurb: 'Snow is falling. Ice, Steel and Flying types are featured, plus a gift each day.' }
    ];
    const d = new Date(), y = d.getFullYear();
    const inRange = (e, dt) => { const a = new Date(dt.getFullYear(), e.from[0] - 1, e.from[1]), b = new Date(dt.getFullYear(), e.to[0] - 1, e.to[1], 23, 59); return a <= b ? dt >= a && dt <= b : dt >= a || dt <= b; };
    const forced = new URLSearchParams(location.search).get('event');
    let ev = forced ? EVENTS.find(e => e.id === forced) : EVENTS.find(e => inRange(e, d));
    const hero = $('home'); if (!hero) return;
    const bar = document.createElement('aside'); bar.id = 'event'; bar.className = 'event'; bar.setAttribute('aria-label', 'Seasonal event');
    hero.after(bar);

    if (!ev) {
        const next = EVENTS.map(e => { let s = new Date(y, e.from[0] - 1, e.from[1]); if (s < d) s = new Date(y + 1, e.from[0] - 1, e.from[1]); return { e, s }; }).sort((a, b) => a.s - b.s)[0];
        const days = Math.ceil((next.s - d) / 864e5);
        bar.className = 'event soon';
        bar.innerHTML = `<b>${next.e.icon} NEXT EVENT: ${next.e.name}</b><span>Starts in ${days} day${days === 1 ? '' : 's'}. ${esc(next.e.blurb)}</span>`;
        return;
    }
    document.documentElement.dataset.event = ev.id;
    const pool = data.filter(p => p.types.some(t => ev.types.includes(t)));
    const pick = [...pool].sort((a, b) => ((a.id * 9301 + d.getDate() * 49297) % 233280) - ((b.id * 9301 + d.getDate() * 49297) % 233280)).slice(0, 6);
    const key = `${y}-${d.getMonth() + 1}-${d.getDate()}`;
    const gift = store.get('archive-event-gift', '');
    bar.innerHTML = `<div class="ev-h"><b>${ev.icon} ${ev.name}</b><span>${esc(ev.blurb)}</span></div>` +
        `<div class="ev-mons">${pick.map(p => `<button type="button" class="pick-btn" data-open="${p.id}"><img loading="lazy" crossorigin="anonymous" width="48" height="48" src="${art(p.id)}" alt="">${esc(p.name)}</button>`).join('')}</div>` +
        `<button type="button" class="btn-sm" id="ev-gift" ${gift === key ? 'disabled' : ''}>${gift === key ? '🎁 GIFT CLAIMED TODAY' : '🎁 CLAIM TODAY\'S EVENT GIFT'}</button>`;
    $('ev-gift').addEventListener('click', () => {
        store.set('archive-event-gift', key);
        const n = +store.get('archive-stars', 0) || 0; store.set('archive-stars', n + 1);
        document.dispatchEvent(new CustomEvent('dex:stars', { detail: { stars: n + 1 } }));
        toast(`🎁 Event gift: +1 ⭐ (you now have ${n + 1}).`, 4500);
        $('ev-gift').disabled = true; $('ev-gift').textContent = '🎁 GIFT CLAIMED TODAY';
    });

    if (!window.Dex.reduceMotion) {
        const layer = document.createElement('div'); layer.className = 'ev-fall'; layer.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 16; i++) { const s = document.createElement('i'); s.textContent = ev.fall[i % ev.fall.length]; s.style.cssText = `left:${(i * 6.3 + Math.random() * 4) % 100}%;animation-duration:${9 + Math.random() * 9}s;animation-delay:${-Math.random() * 12}s;font-size:${12 + Math.random() * 14}px`; layer.append(s); }
        document.body.append(layer);
    }
})();
