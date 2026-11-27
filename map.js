'use strict';
/* Schematic Kanto map: choose a Pokémon and see which routes, towns and dungeons it appears in (Red / Blue / Yellow). */
(function () {
    const { $, esc, pad, fetchJSON } = window.Dex;
    const GAMES = { red: 'R', blue: 'B', yellow: 'Y' };

    /* kind: town | route | dungeon — tokens match PokéAPI location-area names */
    const M = [
        ['pallet', 'Pallet Town', 'town', 150, 600, ['pallet-town']], ['viridian', 'Viridian City', 'town', 150, 470, ['viridian-city']],
        ['pewter', 'Pewter City', 'town', 150, 270, ['pewter-city']], ['cerulean', 'Cerulean City', 'town', 540, 190, ['cerulean-city']],
        ['vermilion', 'Vermilion City', 'town', 540, 470, ['vermilion-city']], ['lavender', 'Lavender Town', 'town', 770, 330, ['lavender-town']],
        ['celadon', 'Celadon City', 'town', 410, 330, ['celadon-city']], ['fuchsia', 'Fuchsia City', 'town', 590, 610, ['fuchsia-city']],
        ['saffron', 'Saffron City', 'town', 540, 330, ['saffron-city']], ['cinnabar', 'Cinnabar Island', 'town', 150, 685, ['cinnabar-island']],
        ['indigo', 'Indigo Plateau', 'town', 60, 190, ['indigo-plateau']],
        ['forest', 'Viridian Forest', 'dungeon', 150, 340, ['viridian-forest']], ['moon', 'Mt. Moon', 'dungeon', 350, 210, ['mt-moon']],
        ['rocktunnel', 'Rock Tunnel', 'dungeon', 715, 205, ['rock-tunnel']], ['tower', 'Pokémon Tower', 'dungeon', 830, 360, ['pokemon-tower']],
        ['plant', 'Power Plant', 'dungeon', 850, 270, ['power-plant']], ['diglett', "Diglett's Cave", 'dungeon', 260, 390, ['diglett']],
        ['safari', 'Safari Zone', 'dungeon', 640, 685, ['safari-zone']], ['seafoam', 'Seafoam Islands', 'dungeon', 330, 690, ['seafoam']],
        ['victory', 'Victory Road', 'dungeon', 60, 290, ['victory-road']], ['ceruleancave', 'Cerulean Cave', 'dungeon', 440, 95, ['cerulean-cave']],
        ['mansion', 'Pokémon Mansion', 'dungeon', 215, 690, ['pokemon-mansion']],
        ['r1', 'Route 1', 'route', 150, 535], ['r2', 'Route 2', 'route', 150, 405], ['r3', 'Route 3', 'route', 250, 230], ['r4', 'Route 4', 'route', 445, 205],
        ['r5', 'Route 5', 'route', 540, 260], ['r6', 'Route 6', 'route', 540, 400], ['r7', 'Route 7', 'route', 475, 330], ['r8', 'Route 8', 'route', 655, 330],
        ['r9', 'Route 9', 'route', 630, 195], ['r10', 'Route 10', 'route', 760, 230], ['r11', 'Route 11', 'route', 630, 470], ['r12', 'Route 12', 'route', 770, 410],
        ['r13', 'Route 13', 'route', 770, 490], ['r14', 'Route 14', 'route', 730, 555], ['r15', 'Route 15', 'route', 665, 590], ['r16', 'Route 16', 'route', 330, 330],
        ['r17', 'Route 17', 'route', 330, 450], ['r18', 'Route 18', 'route', 330, 570], ['r19', 'Route 19', 'route', 560, 655], ['r20', 'Route 20', 'route', 440, 690],
        ['r21', 'Route 21', 'route', 150, 645], ['r22', 'Route 22', 'route', 85, 470], ['r23', 'Route 23', 'route', 55, 380], ['r24', 'Route 24', 'route', 540, 125],
        ['r25', 'Route 25', 'route', 635, 95]
    ].map(([id, label, kind, x, y, tokens]) => ({ id, label, kind, x, y, tokens: tokens || [] }));
    const byId = Object.fromEntries(M.map(m => [m.id, m]));
    const LINKS = [['pallet', 'r1'], ['r1', 'viridian'], ['viridian', 'r2'], ['r2', 'forest'], ['forest', 'pewter'], ['pewter', 'r3'], ['r3', 'moon'], ['moon', 'r4'], ['r4', 'cerulean'],
        ['cerulean', 'r24'], ['r24', 'r25'], ['cerulean', 'r5'], ['r5', 'saffron'], ['saffron', 'r6'], ['r6', 'vermilion'], ['saffron', 'r7'], ['r7', 'celadon'], ['saffron', 'r8'], ['r8', 'lavender'],
        ['cerulean', 'r9'], ['r9', 'rocktunnel'], ['rocktunnel', 'r10'], ['r10', 'plant'], ['r10', 'lavender'], ['lavender', 'tower'], ['lavender', 'r12'], ['r12', 'r13'], ['r13', 'r14'], ['r14', 'r15'], ['r15', 'fuchsia'],
        ['vermilion', 'r11'], ['r11', 'diglett'], ['celadon', 'r16'], ['r16', 'r17'], ['r17', 'r18'], ['r18', 'fuchsia'], ['fuchsia', 'safari'], ['fuchsia', 'r19'], ['r19', 'seafoam'], ['seafoam', 'r20'],
        ['pallet', 'r21'], ['r21', 'cinnabar'], ['cinnabar', 'mansion'], ['viridian', 'r22'], ['r22', 'r23'], ['r23', 'victory'], ['victory', 'indigo'], ['cerulean', 'ceruleancave']];

    function svg() {
        const lines = LINKS.map(([a, b]) => `<line x1="${byId[a].x}" y1="${byId[a].y}" x2="${byId[b].x}" y2="${byId[b].y}" class="map-link"/>`).join('');
        const mk = M.map(m => {
            const shape = m.kind === 'town' ? `<rect x="-11" y="-11" width="22" height="22" rx="3"/>` : m.kind === 'dungeon' ? `<path d="M0 -14 L14 0 L0 14 L-14 0Z"/>` : `<circle r="11"/>`;
            const text = m.kind === 'route' ? `<text class="num" y="4">${m.label.replace('Route ', '')}</text>` : `<text class="lbl" y="${m.kind === 'town' ? 28 : 30}">${esc(m.label)}</text>`;
            return `<g class="mk ${m.kind}" data-id="${m.id}" transform="translate(${m.x} ${m.y})" tabindex="0" role="button" aria-label="${esc(m.label)}">${shape}${text}</g>`;
        }).join('');
        return `<svg viewBox="0 0 960 740" role="img" aria-label="Schematic map of the Kanto region"><rect width="960" height="740" class="sea"/>` +
            `<path class="land" d="M30 170 L300 110 L520 50 L830 80 L930 250 L900 420 L850 540 L760 640 L680 720 L300 735 L110 715 L30 580 L20 330 Z"/>` + lines + mk + `</svg>`;
    }
    $('map-svg').innerHTML = svg();

    function fillMons() {
        const keep = $('map-mon').value;
        $('map-mon').innerHTML = window.Dex.sortedAll().map(p => `<option value="${p.id}">${pad(p.id)} ${esc(p.name)}</option>`).join('');
        $('map-mon').value = keep || '25';
        if (!$('map-mon').value) $('map-mon').selectedIndex = 0;
    }

    function locate(slug) {
        const r = slug.match(/route-(\d+)/);
        if (r && byId['r' + r[1]]) return byId['r' + r[1]];
        return M.find(m => m.tokens.some(t => slug.includes(t))) || null;
    }

    let current = null; // { id, spots: Map(markerId -> rows[]), other: [] }
    const memo = new Map();

    async function load(id) {
        const box = $('map-info');
        box.textContent = 'Searching the region…';
        document.querySelectorAll('.mk.hit').forEach(g => g.classList.remove('hit'));
        try {
            if (!memo.has(id)) memo.set(id, fetchJSON(`https://pokeapi.co/api/v2/pokemon/${id}/encounters`).catch(e => { memo.delete(id); throw e; }));
            const enc = await memo.get(id);
            if (+$('map-mon').value !== id) return;
            const spots = new Map(), other = new Set();
            for (const e of enc) {
                const mk = locate(e.location_area.name);
                for (const vd of e.version_details) {
                    if (!GAMES[vd.version.name]) continue;
                    if (!mk) { other.add(e.location_area.name.replace(/-/g, ' ')); continue; }
                    const rows = spots.get(mk.id) || [];
                    for (const d of vd.encounter_details) {
                        const key = d.method.name;
                        let row = rows.find(r => r.method === key);
                        if (!row) { row = { method: key, min: d.min_level, max: d.max_level, chance: 0, games: new Set() }; rows.push(row); }
                        row.min = Math.min(row.min, d.min_level); row.max = Math.max(row.max, d.max_level);
                        row.chance = Math.max(row.chance, vd.max_chance); row.games.add(GAMES[vd.version.name]);
                    }
                    spots.set(mk.id, rows);
                }
            }
            current = { id, spots, other: [...other] };
            spots.forEach((_, k) => document.querySelector(`.mk[data-id="${k}"]`)?.classList.add('hit'));
            summary();
        } catch { box.textContent = 'Encounter data needs an internet connection.'; }
    }

    const rowHtml = r => `<li>${esc(r.method.replace(/-/g, ' '))}: Lv ${r.min}${r.max !== r.min ? '–' + r.max : ''} · up to ${r.chance}% · ${[...r.games].sort().join('/')}</li>`;
    function summary() {
        const mon = window.Dex.mon(current.id);
        const names = [...current.spots.keys()].map(k => byId[k].label);
        $('map-info').innerHTML = names.length
            ? `<h3>${esc(mon.name.toUpperCase())}</h3><p>Found in <b>${names.length}</b> spot${names.length === 1 ? '' : 's'}. Tap a glowing marker for details.</p><p class="map-list">${names.map(esc).join(' · ')}</p>` +
              (current.other.length ? `<p class="map-list">Also: ${current.other.map(esc).join(', ')}</p>` : '')
            : `<h3>${esc(mon.name.toUpperCase())}</h3><p>No wild encounters in Red, Blue or Yellow. It likely evolves from another Pokémon, or is a gift, fossil, trade${mon.legendary ? ' or one-of-a-kind legendary' : ''}.</p>` +
              (current.other.length ? `<p class="map-list">Special locations: ${current.other.map(esc).join(', ')}</p>` : '');
    }

    function pick(k) {
        const m = byId[k];
        const rows = current && current.spots.get(k);
        if (rows) $('map-info').innerHTML = `<h3>${esc(m.label)}</h3><p>${esc(window.Dex.mon(current.id).name.toUpperCase())} appears here:</p><ul class="map-rows">${rows.map(rowHtml).join('')}</ul><button type="button" class="btn-sm" id="map-back">← SUMMARY</button>`;
        else $('map-info').innerHTML = `<h3>${esc(m.label)}</h3><p>${current ? `${esc(window.Dex.mon(current.id).name.toUpperCase())} is not found here.` : 'Pick a Pokémon first.'}</p>` + (current ? '<button type="button" class="btn-sm" id="map-back">← SUMMARY</button>' : '');
    }

    $('map-svg').addEventListener('click', e => { const g = e.target.closest('.mk'); if (g) pick(g.dataset.id); });
    $('map-svg').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('mk')) { e.preventDefault(); pick(e.target.dataset.id); } });
    $('map-info').addEventListener('click', e => { if (e.target.closest('#map-back') && current) summary(); });
    $('map-mon').addEventListener('change', () => load(+$('map-mon').value));

    window.Dex.showOnMap = id => {
        $('profile').open && $('profile').close();
        $('map-mon').value = String(id);
        if (!$('map-mon').value) { fillMons(); $('map-mon').value = String(id); }
        $('map').scrollIntoView({ behavior: window.Dex.reduceMotion ? 'auto' : 'smooth' });
        load(id);
    };
    document.addEventListener('click', e => { const b = e.target.closest('[data-map]'); if (b) window.Dex.showOnMap(+b.dataset.map); });
    document.addEventListener('dex:gen', fillMons);
    fillMons();
    let started = false;
    new IntersectionObserver((en, io) => { if (en.some(x => x.isIntersecting) && !started) { started = true; io.disconnect(); load(+$('map-mon').value); } }, { rootMargin: '400px' }).observe($('map'));
})();
