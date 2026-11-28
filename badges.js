'use strict';
/* Gym badges: eight achievements, earned by playing with the Pokédex. Saved in the browser. */
(function () {
    const { $, store, favs, toast } = window.Dex;
    const BADGES = [
        { id: 'boulder', en: 'BOULDER', jp: 'グレーバッジ', glyph: '◆', color: '#9b8f78', desc: 'Favourite your first Pokémon — or beat Brock at the gym' },
        { id: 'cascade', en: 'CASCADE', jp: 'ブルーバッジ', glyph: '≈', color: '#4a90e2', desc: 'Favourite 10 Pokémon — or beat Misty at the gym' },
        { id: 'thunder', en: 'THUNDER', jp: 'オレンジバッジ', glyph: '⚡', color: '#f2a900', desc: 'Make Pikachu use Thunderbolt 10 times — or beat Lt. Surge at the gym' },
        { id: 'rainbow', en: 'RAINBOW', jp: 'レインボーバッジ', glyph: '✿', color: '#58b947', desc: 'Reveal a shiny Pokémon — or beat Erika at the gym' },
        { id: 'soul', en: 'SOUL', jp: 'ピンクバッジ', glyph: '♥', color: '#e75a9a', desc: 'Get a streak of 5 in the quiz — or beat Koga at the gym' },
        { id: 'marsh', en: 'MARSH', jp: 'ゴールドバッジ', glyph: '☯', color: '#c9a227', desc: 'Win a battle — or beat Sabrina at the gym' },
        { id: 'volcano', en: 'VOLCANO', jp: 'クリムゾンバッジ', glyph: '▲', color: '#d8402c', desc: 'Catch 5 different Pokémon — or beat Blaine at the gym' },
        { id: 'earth', en: 'EARTH', jp: 'グリーンバッジ', glyph: '●', color: '#2f9e6a', desc: 'Find the secret cheat code — or beat Giovanni at the gym' }
    ];
    const earned = new Set(store.get('archive-badges', []));

    function paint() {
        $('badge-count').textContent = `${earned.size} / ${BADGES.length}`;
        $('badge-grid').innerHTML = BADGES.map(b => {
            const on = earned.has(b.id);
            return `<li class="badge${on ? ' earned' : ''}" style="--b:${b.color}"><span class="badge-medal" aria-hidden="true">${on ? b.glyph : '?'}</span>` +
                `<b>${on ? b.en : '???'}</b><span class="badge-jp">${on ? b.jp : 'ロック中'}</span><small>${b.desc}</small></li>`;
        }).join('');
        $('badge-champ').hidden = earned.size < BADGES.length;
    }

    function award(id) {
        if (earned.has(id)) return;
        earned.add(id);
        store.set('archive-badges', [...earned]);
        const b = BADGES.find(x => x.id === id);
        toast(`🏅 BADGE EARNED: ${b.en}! — ${b.desc}`, 4200);
        window.Dex.sound?.force('ok');
        paint();
        document.dispatchEvent(new CustomEvent('dex:badge'));
        if (earned.size === BADGES.length) setTimeout(() => toast('🏆 ポケモンマスター! You collected all 8 badges!', 5000), 4400);
    }
    window.Dex.award = award;
    window.Dex.BADGES = BADGES;
    window.Dex.badgesEarned = () => earned;

    const on = (name, fn) => document.addEventListener(name, e => fn(e.detail || {}));
    on('dex:fav', d => { if (d.on) { if (favs.size >= 1) award('boulder'); if (favs.size >= 10) award('cascade'); } });
    on('dex:zap', d => { if (d.zaps >= 10) award('thunder'); });
    on('dex:shiny', () => award('rainbow'));
    on('dex:quiz', d => { if (d.streak >= 5) award('soul'); });
    on('dex:battle', d => { if (d.won) award('marsh'); });
    on('dex:catch', d => { if (d.total >= 5) award('volcano'); });
    on('dex:code', () => award('earth'));
    on('dex:gym', d => award(d.badge));
    (store.get('archive-gyms', []) || []).forEach(id => earned.add(id));

    /* catch up with progress made before this feature existed */
    if (favs.size >= 1) earned.add('boulder');
    if (favs.size >= 10) earned.add('cascade');
    if ((store.get('archive-zaps', 0) | 0) >= 10) earned.add('thunder');
    if ((store.get('archive-quiz', {}).best | 0) >= 5) earned.add('soul');
    if ((store.get('archive-box', []) || []).length >= 5) earned.add('volcano');
    store.set('archive-badges', [...earned]);
    paint();
})();
