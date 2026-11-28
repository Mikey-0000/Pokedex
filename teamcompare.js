'use strict';
/* Compare teams: your party against a friend's party link (or a list of names / numbers), with type coverage and weaknesses side by side. */
(function () {
    const { $, esc, art, data, toast } = window.Dex;
    const host = $('team'); if (!host) return;
    const { ORDER, mult } = window.Dex.types;
    const box = document.createElement('div'); box.className = 'tc'; box.id = 'teamcompare';
    box.innerHTML = '<h3 class="lb-h">COMPARE TEAMS</h3><p class="st-note">Paste a friend\'s party link, Pokémon numbers (25, 6, 9) or names (Pikachu, Charizard) to put it next to yours.</p><div class="ct-setup"><label>THEIR PARTY <input id="tc-in" placeholder="…#team=25,6,9  or  Pikachu, Charizard" aria-label="Friend party" autocomplete="off"></label><button type="button" class="btn-sm" id="tc-go">COMPARE</button></div><div id="tc-out" role="status" aria-live="polite"></div>';
    host.appendChild(box);

    function parse(text) {
        const m = text.match(/#team=([\d,]+)/);
        let ids = m ? m[1].split(',').map(Number) : (text.match(/\d+/g) || []).map(Number);
        if (!m && !ids.length) {
            const all = window.Dex.sortedAll();
            ids = text.split(/[,\n]/).map(s => s.trim().toLowerCase()).filter(Boolean).map(n => all.find(p => p.name.toLowerCase() === n)?.id).filter(Boolean);
        }
        return [...new Set(ids.filter(i => i >= 1 && i <= 1025))].slice(0, 6);
    }
    function analyse(ids) {
        const mons = ids.map(id => window.Dex.mon(id));
        const weak = ORDER.map(a => ({ a, w: mons.filter(p => mult(a, p.types) > 1).length, r: mons.filter(p => mult(a, p.types) < 1).length }));
        const cover = ORDER.filter(d => mons.some(p => p.types.some(t => mult(t, [d]) > 1)));
        return { mons, weak, cover };
    }
    const col = (title, ids) => {
        const A = analyse(ids);
        return `<div class="tc-col"><h4>${esc(title)}</h4><div class="tc-mons">${A.mons.map(p => `<img width="56" height="56" loading="lazy" crossorigin="anonymous" src="${art(p.id)}" alt="${esc(p.name)}" title="${esc(p.name)}">`).join('') || '<em>Empty</em>'}</div>` +
            `<p><b>COVERS ${A.cover.length} / 18 TYPES</b></p><p class="tc-wk">${A.weak.filter(x => x.w >= 2).map(x => `<span class="tag t-${x.a}" title="${x.w} members weak">${x.a.toUpperCase()} ×${x.w}</span>`).join(' ') || 'No shared weaknesses'}</p></div>`;
    };
    $('tc-go').addEventListener('click', () => {
        const mine = window.Dex.party?.ids || [], theirs = parse($('tc-in').value);
        if (!theirs.length) { $('tc-out').textContent = 'Could not find any Pokémon in that.'; return; }
        const a = analyse(mine), b = analyse(theirs);
        const edge = (x, y) => ORDER.filter(d => !x.cover.includes(d) && y.cover.includes(d)).length;
        const winner = a.cover.length === b.cover.length ? 'Evenly matched coverage.' : a.cover.length > b.cover.length ? 'Your party covers more types.' : 'Their party covers more types.';
        const toggle = $('tc-out'); toggle.innerHTML = `<div class="tc-grid">${col('YOUR PARTY', mine)}${col('THEIR PARTY', theirs)}</div><p>${winner} They hit ${edge(a, b)} type${edge(a, b) === 1 ? '' : 's'} you can\'t; you hit ${edge(b, a)} they can\'t.</p>`;
    });
    const hash = location.hash.match(/^#compareteam=(.+)$/); if (hash) { $('tc-in').value = decodeURIComponent(hash[1]); }
})();
