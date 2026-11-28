'use strict';
/* Share cards: render a Pokémon (or your party) to a canvas and download it as a PNG trading card. */
(function () {
    const { $, data, pad, art, toast } = window.Dex;
    const PIX = '"Press Start 2P", monospace';
    const JP = '"DotGothic16", "Hiragino Sans", "Noto Sans JP", sans-serif';
    const STATS = [['hp', 'HP'], ['attack', 'ATK'], ['defense', 'DEF'], ['special-attack', 'SPA'], ['special-defense', 'SPD'], ['speed', 'SPE']];

    const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
    async function fonts() { try { await Promise.all([document.fonts.load(`16px ${PIX}`), document.fonts.load(`16px ${JP}`)]); } catch { /* fall back */ } }

    function round(ctx, x, y, w, h, r) {
        ctx.beginPath(); ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function chip(ctx, type, x, y, size = 12) {
        ctx.font = `${size}px ${PIX}`;
        const w = ctx.measureText(type.toUpperCase()).width + 22, h = size + 16;
        round(ctx, x, y, w, h, 6);
        ctx.fillStyle = TYPE_COLORS[type]; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#242424'; ctx.stroke();
        ctx.fillStyle = ['electric', 'ice', 'ground', 'steel', 'bug', 'fairy'].includes(type) ? '#1a1a1a' : '#fff';
        ctx.textBaseline = 'middle'; ctx.fillText(type.toUpperCase(), x + 11, y + h / 2 + 1);
        return w;
    }
    function medallion(ctx, cx, cy, r, color) {
        const g = ctx.createRadialGradient(cx, cy - r * 0.2, 4, cx, cy, r);
        g.addColorStop(0, '#fff'); g.addColorStop(1, color + 'aa');
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#242424'; ctx.stroke();
    }
    async function save(canvas, name) {
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        if (!blob) throw new Error('blob');
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), { href: url, download: name });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    async function pokemonCard(id) {
        const p = window.Dex.mon(id);
        await fonts();
        const [img, d] = await Promise.all([loadImg(art(id)), window.Dex.getPokemon(id).catch(() => null)]);
        const c = Object.assign(document.createElement('canvas'), { width: 600, height: 860 });
        const ctx = c.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 600, 860);
        g.addColorStop(0, TYPE_COLORS[p.types[0]]); g.addColorStop(1, TYPE_COLORS[p.types[1] || p.types[0]]);
        ctx.fillStyle = g; ctx.fillRect(0, 0, 600, 860);
        round(ctx, 26, 26, 548, 808, 18); ctx.fillStyle = '#fbf8ec'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#242424'; ctx.stroke();
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#242424'; ctx.font = `16px ${PIX}`; ctx.fillText(`NO. ${pad(id)}${p.legendary ? '  ✦ LEGENDARY' : ''}`, 54, 76);
        ctx.fillStyle = '#b62930'; ctx.font = `bold 44px ${JP}`; ctx.fillText(p.jp, 54, 130);
        ctx.fillStyle = '#242424'; ctx.font = `18px ${PIX}`; ctx.fillText(p.name.toUpperCase(), 54, 170);
        medallion(ctx, 300, 370, 170, TYPE_COLORS[p.types[0]]);
        ctx.drawImage(img, 145, 215, 310, 310);
        let x = 54;
        for (const t of p.types) x += chip(ctx, t, x, 560) + 10;
        if (d) {
            STATS.forEach(([k, label], i) => {
                const v = d.stats.find(s => s.stat.name === k).base_stat, y = 636 + i * 24;
                ctx.fillStyle = '#242424'; ctx.font = `11px ${PIX}`; ctx.textBaseline = 'middle'; ctx.fillText(label, 54, y);
                ctx.fillStyle = '#0002'; ctx.fillRect(130, y - 8, 360, 16);
                ctx.fillStyle = `hsl(${Math.round(Math.min(v, 150) / 150 * 120)} 72% 46%)`; ctx.fillRect(130, y - 8, 360 * Math.min(1, v / 180), 16);
                ctx.strokeStyle = '#242424'; ctx.lineWidth = 2; ctx.strokeRect(130, y - 8, 360, 16);
                ctx.fillStyle = '#242424'; ctx.fillText(String(v), 505, y);
            });
        }
        ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#242424aa'; ctx.font = `10px ${PIX}`;
        ctx.fillText('ポケモン図鑑 · MIKEY-0000.GITHUB.IO/POKEDEX', 54, 812);
        return c;
    }

    async function teamCard(ids) {
        await fonts();
        const imgs = await Promise.all(ids.map(id => loadImg(art(id)).catch(() => null)));
        const c = Object.assign(document.createElement('canvas'), { width: 960, height: 700 });
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#b62930'; ctx.fillRect(0, 0, 960, 700);
        round(ctx, 22, 22, 916, 656, 16); ctx.fillStyle = '#fbf8ec'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#242424'; ctx.stroke();
        ctx.fillStyle = '#b62930'; ctx.font = `bold 36px ${JP}`; ctx.textBaseline = 'alphabetic'; ctx.fillText('マイパーティ', 56, 84);
        ctx.fillStyle = '#242424'; ctx.font = `14px ${PIX}`; ctx.fillText('MY PARTY', 290, 80);
        ids.forEach((id, i) => {
            const p = window.Dex.mon(id), col = i % 3, row = Math.floor(i / 3);
            const cx = 56 + col * 292 + 122, top = 112 + row * 276;
            medallion(ctx, cx, top + 86, 80, TYPE_COLORS[p.types[0]]);
            if (imgs[i]) ctx.drawImage(imgs[i], cx - 72, top + 14, 144, 144);
            ctx.fillStyle = '#242424'; ctx.font = `12px ${PIX}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(p.name.toUpperCase(), cx, top + 196);
            ctx.textAlign = 'left';
            const widths = p.types.map(t => { ctx.font = `9px ${PIX}`; return ctx.measureText(t.toUpperCase()).width + 22; });
            let x = cx - (widths.reduce((a, b) => a + b, 0) + 8 * (p.types.length - 1)) / 2;
            p.types.forEach((t, k) => { chip(ctx, t, x, top + 208, 9); x += widths[k] + 8; });
        });
        const { ORDER, mult } = window.Dex.types;
        const covered = ORDER.filter(d => ids.some(id => window.Dex.mon(id).types.some(t => mult(t, [d]) > 1))).length;
        ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#242424'; ctx.font = `11px ${PIX}`;
        ctx.fillText(`COVERS ${covered}/18 TYPES`, 56, 652);
        ctx.textAlign = 'right'; ctx.fillStyle = '#242424aa'; ctx.font = `9px ${PIX}`;
        ctx.fillText('MIKEY-0000.GITHUB.IO/POKEDEX', 904, 652); ctx.textAlign = 'left';
        return c;
    }

    async function trainerCard(t) {
        await fonts();
        const ids = t.party.slice(0, 6);
        const [avatar, ...party] = await Promise.all([loadImg(art(t.avatar)).catch(() => null), ...ids.map(id => loadImg(art(id)).catch(() => null))]);
        const c = Object.assign(document.createElement('canvas'), { width: 960, height: 600 });
        const ctx = c.getContext('2d');
        const th = (window.Dex.CARD_THEMES || []).find(x => x.id === t.theme) || { bg: ['', ''], paper: '#fbf8ec', ink: '#242424', accent: '' };
        const base = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() || '#b62930';
        const brand = th.accent || base, INK = th.ink || '#242424';
        if (th.bg[0]) { const g = ctx.createLinearGradient(0, 0, 960, 600); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]); ctx.fillStyle = g; } else ctx.fillStyle = base;
        ctx.fillRect(0, 0, 960, 600);
        if (th.foil) { for (let i = 0; i < 40; i++) { ctx.fillStyle = `hsla(${i * 9}, 90%, 65%, .18)`; ctx.fillRect(i * 24, 0, 12, 600); } }
        round(ctx, 22, 22, 916, 556, 16); ctx.fillStyle = th.paper; ctx.fill(); ctx.lineWidth = th.gold ? 10 : 6; ctx.strokeStyle = th.gold ? '#ffd84a' : INK; ctx.stroke();
        ctx.fillStyle = brand; ctx.font = `bold 30px ${JP}`; ctx.textBaseline = 'alphabetic'; ctx.fillText('トレーナーカード', 52, 78);
        ctx.fillStyle = INK; ctx.font = `12px ${PIX}`; ctx.fillText('TRAINER CARD', 300, 74);
        ctx.textAlign = 'right'; ctx.fillText(`ID No. ${t.trainerId}`, 908, 74); ctx.textAlign = 'left';
        medallion(ctx, 170, 250, 110, TYPE_COLORS.electric);
        if (avatar) ctx.drawImage(avatar, 70, 150, 200, 200);
        ctx.fillStyle = INK; ctx.font = `bold 34px ${JP}`; ctx.fillText(t.name || 'トレーナー', 52, 420);
        ctx.font = `10px ${PIX}`; ctx.fillStyle = INK; ctx.fillText(`JOINED ${t.joined}`, 52, 448);
        /* badges */
        window.Dex.BADGES.forEach((b, i) => {
            const cx = 400 + (i % 4) * 88, cy = 150 + Math.floor(i / 4) * 96, on = t.badges.includes(b.id);
            ctx.beginPath();
            for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k - Math.PI / 2; ctx[k ? 'lineTo' : 'moveTo'](cx + 36 * Math.cos(a), cy + 36 * Math.sin(a)); }
            ctx.closePath(); ctx.fillStyle = on ? b.color : '#cfcabb'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
            ctx.fillStyle = on ? '#fff' : '#8a8576'; ctx.font = `24px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(on ? b.glyph : '?', cx, cy + 2);
        });
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        /* stats */
        const rows = [['BADGES', `${t.badges.length} / 8`], ['FAVOURITES', t.favs], ['BOX', t.box], ['QUIZ BEST', t.quiz], ['BATTLES', `${t.wins}W ${t.losses}L`], ['SHINIES', t.shinies], ['LIVING DEX', `${t.living || 0}/1025`], ['RIBBONS', Object.values(t.ribbons || {}).reduce((a, b) => a + b, 0)], ['EGG SHINIES', t.eggShinies || 0], ['TITLE', t.title || 'Newcomer']];
        rows.forEach(([k, v], i) => {
            const x = 400 + (i % 2) * 260, y = 312 + Math.floor(i / 2) * 30;
            ctx.fillStyle = INK; ctx.font = `10px ${PIX}`; ctx.fillText(k, x, y);
            ctx.fillStyle = brand; ctx.font = `14px ${PIX}`; ctx.fillText(String(v), x + 130, y);
        });
        /* party */
        ctx.fillStyle = INK; ctx.font = `10px ${PIX}`; ctx.fillText('PARTY', 52, 500);
        party.forEach((img, i) => { if (img) ctx.drawImage(img, 130 + i * 108, 440, 100, 100); });
        ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = `9px ${PIX}`; ctx.fillText('MIKEY-0000.GITHUB.IO/POKEDEX', 908, 560);
        return c;
    }

    async function towerCard(floors, ids, best) {
        await fonts();
        const imgs = await Promise.all(ids.map(id => loadImg(art(id)).catch(() => null)));
        const c = Object.assign(document.createElement('canvas'), { width: 960, height: 540 });
        const ctx = c.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 960, 540); g.addColorStop(0, '#1b1f2e'); g.addColorStop(1, '#4b2fb5'); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
        for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + (i % 5) * 0.07})`; ctx.fillRect((i * 97) % 960, (i * 53) % 540, 3, 3); }
        round(ctx, 22, 22, 916, 496, 16); ctx.lineWidth = 6; ctx.strokeStyle = '#ffd84a'; ctx.stroke();
        ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#ffd84a'; ctx.font = `bold 34px ${JP}`; ctx.fillText('バトルタワー', 56, 84);
        ctx.fillStyle = '#fff'; ctx.font = `14px ${PIX}`; ctx.fillText('BATTLE TOWER', 290, 80);
        ctx.fillStyle = '#fff'; ctx.font = `12px ${PIX}`; ctx.fillText('FLOORS CLEARED', 56, 160);
        ctx.fillStyle = '#ffd84a'; ctx.font = `96px ${PIX}`; ctx.fillText(String(floors), 56, 270);
        ctx.fillStyle = '#ffffffcc'; ctx.font = `11px ${PIX}`; ctx.fillText(`PERSONAL BEST: ${best}`, 56, 312);
        ids.slice(0, 6).forEach((id, i) => { const x = 360 + (i % 3) * 190, y = 120 + Math.floor(i / 3) * 190; medallion(ctx, x + 70, y + 70, 64, TYPE_COLORS[window.Dex.mon(id).types[0]]); if (imgs[i]) ctx.drawImage(imgs[i], x + 12, y + 12, 116, 116); ctx.fillStyle = '#fff'; ctx.font = `10px ${PIX}`; ctx.textAlign = 'center'; ctx.fillText(window.Dex.mon(id).name.toUpperCase(), x + 70, y + 160); ctx.textAlign = 'left'; });
        ctx.fillStyle = '#ffffffaa'; ctx.font = `9px ${PIX}`; ctx.textAlign = 'right'; ctx.fillText('MIKEY-0000.GITHUB.IO/POKEDEX', 904, 496); ctx.textAlign = 'left';
        return c;
    }
    window.Dex.saveTowerCard = (floors, ids, best) => run(() => towerCard(floors, ids, best), `battle-tower-floor-${floors}.png`);

    async function run(task, name) {
        toast('Drawing your card…');
        try { await save(await task(), name); toast('Card saved! 📥'); window.Dex.sound?.play('ok'); }
        catch { toast('Could not draw the card — artwork needs an internet connection.'); }
    }
    window.Dex.saveCard = id => run(() => pokemonCard(id), `pokemon-${pad(id)}-${window.Dex.mon(id).name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`);
    window.Dex.saveTrainerCard = t => run(() => trainerCard(t), 'my-trainer-card.png');
    window.Dex.saveTeamCard = ids => run(() => teamCard(ids), 'my-pokemon-party.png');

    document.addEventListener('click', e => {
        const s = e.target.closest('[data-share]');
        if (s) window.Dex.saveCard(+s.dataset.share);
    });
    $('team-card').addEventListener('click', () => {
        const ids = window.Dex.party.ids;
        if (!ids.length) return toast('Add at least one Pokémon to your party first.');
        window.Dex.saveTeamCard(ids);
    });
})();
