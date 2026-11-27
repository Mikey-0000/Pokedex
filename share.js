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

    async function run(task, name) {
        toast('Drawing your card…');
        try { await save(await task(), name); toast('Card saved! 📥'); window.Dex.sound?.play('ok'); }
        catch { toast('Could not draw the card — artwork needs an internet connection.'); }
    }
    window.Dex.saveCard = id => run(() => pokemonCard(id), `pokemon-${pad(id)}-${window.Dex.mon(id).name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`);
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
