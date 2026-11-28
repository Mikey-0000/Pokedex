'use strict';
/* Trainer card: name + avatar, all your progress on one card, PNG export and save-file export / import. */
(function () {
    const { $, store, favs, esc, pad, art, toast } = window.Dex;
    let t = store.get('archive-trainer', null);
    if (!t || !t.trainerId) {
        t = { name: '', avatar: 25, trainerId: String(Math.floor(10000 + Math.random() * 89999)), joined: new Date().toISOString().slice(0, 10) };
        store.set('archive-trainer', t);
    }

    /* card designs: unlocked by how many gym badges you hold */
    const THEMES = [
        { id: 'classic', name: 'CLASSIC', need: 0, bg: ['', ''], paper: '#fbf8ec', accent: '', ink: '#242424' },
        { id: 'ocean', name: 'OCEAN', need: 2, bg: ['#1d6fd6', '#38c6e8'], paper: '#eaf6ff', accent: '#1d5fb8', ink: '#10243d' },
        { id: 'sunset', name: 'SUNSET', need: 3, bg: ['#ff7a18', '#e83b6b'], paper: '#fff1e6', accent: '#d2371f', ink: '#3a1620' },
        { id: 'forest', name: 'FOREST', need: 4, bg: ['#2f9e6a', '#1b5e3f'], paper: '#eef8ef', accent: '#1f7a45', ink: '#10281c' },
        { id: 'holo', name: 'HOLO', need: 6, bg: ['#ff5ea8', '#4ac8ff'], paper: '#f6f3ff', accent: '#6b3fd4', ink: '#1d1633', foil: true },
        { id: 'neon', name: 'NEON', need: 0, stars: 5, bg: ['#00e5ff', '#ff2bd6'], paper: '#0e0b1f', accent: '#00e5ff', ink: '#f2f0ff', gold: false },
        { id: 'galaxy', name: 'GALAXY', need: 0, stars: 15, bg: ['#2a1a6b', '#8a3ffc'], paper: '#140f2e', accent: '#c7a6ff', ink: '#efe8ff', foil: true },
        { id: 'champion', name: 'CHAMPION', need: 8, bg: ['#d9a400', '#fff0a8'], paper: '#1b1f2e', accent: '#ffd84a', ink: '#f4efdf', gold: true }
    ];
    window.Dex.CARD_THEMES = THEMES;
    const unlocked = th => (window.Dex.badgesEarned?.().size || 0) >= th.need && (window.Dex.stars?.() || 0) >= (th.stars || 0);
    const lockText = th => th.stars ? `${th.stars} ⭐` : `${th.need} badges`;
    const themeOf = () => { const th = THEMES.find(x => x.id === t.theme) || THEMES[0]; return unlocked(th) ? th : THEMES[0]; };

    function snapshot() {
        const battle = store.get('archive-battle', { w: 0, l: 0 });
        const hunts = store.get('archive-hunts', []) || [];
        return {
            theme: themeOf().id, living: window.Dex.living?.total() || 0, stars: window.Dex.stars?.() || 0, streak: window.Dex.streak?.best || 0, title: window.Dex.streak?.title() || 'Newcomer',
            name: t.name, avatar: t.avatar, trainerId: t.trainerId, joined: t.joined,
            badges: [...(window.Dex.badgesEarned?.() || [])],
            favs: favs.size, box: (store.get('archive-box', []) || []).length,
            quiz: store.get('archive-quiz', {}).best | 0, wins: battle.w | 0, losses: battle.l | 0,
            zaps: store.get('archive-zaps', 0) | 0, shinies: hunts.filter(h => h.found).length,
            party: store.get('archive-party', []) || [],
            ribbons: store.get('archive-ribbons', {}) || {}, hatched: window.Dex.eggStats?.().hatched || 0, eggShinies: window.Dex.eggStats?.().shinies || 0
        };
    }

    function paint() {
        const s = snapshot();
        $('tr-id').textContent = `ID No. ${s.trainerId}`;
        const stat = (k, v) => `<li><b>${k}</b><span>${v}</span></li>`;
        $('tr-card').dataset.ct = themeOf().id;
        $('tr-themes').innerHTML = THEMES.map(th => `<button type="button" class="tr-th${th.id === themeOf().id ? ' on' : ''}" data-th="${th.id}" ${unlocked(th) ? '' : 'disabled'} aria-pressed="${th.id === themeOf().id}" title="${unlocked(th) ? th.name : `Locked — earn ${lockText(th)}`}"><i data-ct="${th.id}"></i><span>${unlocked(th) ? th.name : `🔒 ${th.stars ? th.stars + '⭐' : th.need}`}</span></button>`).join('');
        $('tr-card').innerHTML =
            `<div class="tr-top"><div class="tr-avatar"><img crossorigin="anonymous" width="475" height="475" src="${art(s.avatar)}" alt="${esc(window.Dex.mon(s.avatar).name)}"></div>` +
            `<div><h3>${esc(s.name || 'TRAINER')}</h3><p>ID No. ${s.trainerId}</p><p>JOINED ${s.joined}</p></div></div>` +
            `<ul class="tr-badges">${(window.Dex.BADGES || []).map(b => { const on = s.badges.includes(b.id); return `<li class="${on ? 'on' : ''}" style="--b:${b.color}" title="${on ? b.en : 'Locked'}">${on ? b.glyph : '?'}</li>`; }).join('')}</ul>` +
            `<ul class="tr-stats">${stat('BADGES', s.badges.length + ' / 8')}${stat('FAVOURITES', s.favs)}${stat('BOX', s.box)}${stat('QUIZ BEST', s.quiz)}${stat('BATTLES', `${s.wins}W ${s.losses}L`)}${stat('SHINIES', s.shinies)}${stat('LIVING DEX', s.living + ' / 1025')}${stat('DAILY STARS', '⭐ ' + s.stars)}${stat('TITLE', s.title)}</ul>` +
            `<div class="tr-shelf" aria-label="Trophy shelf"><b>TROPHY SHELF</b>${[['cool', '🔥'], ['beauty', '💎'], ['cute', '🌸'], ['smart', '🧠'], ['tough', '🛡️']].map(([k, g]) => `<span class="${s.ribbons[k] ? 'on' : ''}" title="${k} ribbons">${g}<i>${s.ribbons[k] || 0}</i></span>`).join('')}<span class="${s.eggShinies ? 'on' : ''}" title="Shiny eggs hatched">✨<i>${s.eggShinies}</i></span><span class="${s.hatched ? 'on' : ''}" title="Eggs hatched">🥚<i>${s.hatched}</i></span></div>` +
            `<div class="tr-party">${s.party.length ? s.party.map(id => `<button type="button" data-open="${id}" title="${esc(window.Dex.mon(id).name)}"><img loading="lazy" crossorigin="anonymous" width="64" height="64" src="${art(id)}" alt="${esc(window.Dex.mon(id).name)}"></button>`).join('') : '<em>Build a party to show it here.</em>'}</div>`;
    }

    function fillAvatars() {
        $('tr-avatar').innerHTML = window.Dex.sortedAll().map(p => `<option value="${p.id}">${pad(p.id)} ${esc(p.name)}</option>`).join('');
        $('tr-avatar').value = String(t.avatar);
    }

    $('tr-name').value = t.name;
    $('tr-name').addEventListener('input', e => { t.name = e.target.value.slice(0, 16); store.set('archive-trainer', t); paint(); });
    $('tr-avatar').addEventListener('change', e => { t.avatar = +e.target.value; store.set('archive-trainer', t); paint(); });
    $('tr-themes').addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (!b || b.disabled) return; t.theme = b.dataset.th; store.set('archive-trainer', t); paint(); });
    $('tr-save-card').addEventListener('click', () => window.Dex.saveTrainerCard(snapshot()));

    /* save file: every archive-* setting except the big download caches */
    $('tr-export').addEventListener('click', () => {
        const out = {};
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k.startsWith('archive-') && !['archive-dex-v1', 'archive-jp'].includes(k)) out[k] = localStorage.getItem(k);
        }
        const blob = new Blob([JSON.stringify({ app: 'pokedex', version: 1, saved: new Date().toISOString(), data: out }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), { href: url, download: 'pokedex-save.json' });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Save file downloaded.');
    });
    $('tr-import').addEventListener('click', () => $('tr-file').click());
    $('tr-file').addEventListener('change', async e => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
            const j = JSON.parse(await file.text());
            if (j.app !== 'pokedex' || !j.data || typeof j.data !== 'object') throw new Error('format');
            const entries = Object.entries(j.data).filter(([k, v]) => k.startsWith('archive-') && typeof v === 'string' && v.length < 200000);
            if (!entries.length) throw new Error('empty');
            if (!confirm(`Import ${entries.length} saved settings? This replaces your current progress in this browser.`)) return;
            entries.forEach(([k, v]) => localStorage.setItem(k, v));
            toast('Save imported — reloading…');
            setTimeout(() => location.reload(), 700);
        } catch { toast('That does not look like a Pokédex save file.'); }
    });

    ['dex:stars', 'dex:living', 'dex:fav', 'dex:party', 'dex:catch', 'dex:battle', 'dex:quiz', 'dex:zap', 'dex:badge', 'dex:gen', 'dex:contest', 'dex:hatch'].forEach(ev => document.addEventListener(ev, paint));
    new IntersectionObserver(([e]) => { if (e.isIntersecting) paint(); }, { rootMargin: '300px' }).observe($('trainer'));
    fillAvatars();
    paint();
})();
