'use strict';
/* Type effectiveness engine (18 types) + the interactive type chart section. */
(function () {
    const { $, data, esc } = window.Dex;
    const ORDER = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
    const R = {
        normal: { half: ['rock', 'steel'], none: ['ghost'] },
        fire: { sup: ['grass', 'ice', 'bug', 'steel'], half: ['fire', 'water', 'rock', 'dragon'] },
        water: { sup: ['fire', 'ground', 'rock'], half: ['water', 'grass', 'dragon'] },
        electric: { sup: ['water', 'flying'], half: ['electric', 'grass', 'dragon'], none: ['ground'] },
        grass: { sup: ['water', 'ground', 'rock'], half: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'] },
        ice: { sup: ['grass', 'ground', 'flying', 'dragon'], half: ['fire', 'water', 'ice', 'steel'] },
        fighting: { sup: ['normal', 'ice', 'rock', 'dark', 'steel'], half: ['poison', 'flying', 'psychic', 'bug', 'fairy'], none: ['ghost'] },
        poison: { sup: ['grass', 'fairy'], half: ['poison', 'ground', 'rock', 'ghost'], none: ['steel'] },
        ground: { sup: ['fire', 'electric', 'poison', 'rock', 'steel'], half: ['grass', 'bug'], none: ['flying'] },
        flying: { sup: ['grass', 'fighting', 'bug'], half: ['electric', 'rock', 'steel'] },
        psychic: { sup: ['fighting', 'poison'], half: ['psychic', 'steel'], none: ['dark'] },
        bug: { sup: ['grass', 'psychic', 'dark'], half: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'] },
        rock: { sup: ['fire', 'ice', 'flying', 'bug'], half: ['fighting', 'ground', 'steel'] },
        ghost: { sup: ['psychic', 'ghost'], half: ['dark'], none: ['normal'] },
        dragon: { sup: ['dragon'], half: ['steel'], none: ['fairy'] },
        dark: { sup: ['psychic', 'ghost'], half: ['fighting', 'dark', 'fairy'] },
        steel: { sup: ['ice', 'rock', 'fairy'], half: ['fire', 'water', 'electric', 'steel'] },
        fairy: { sup: ['fighting', 'dragon', 'dark'], half: ['fire', 'poison', 'steel'] }
    };
    const one = (a, d) => { const r = R[a]; return r.none?.includes(d) ? 0 : r.sup?.includes(d) ? 2 : r.half?.includes(d) ? 0.5 : 1; };
    /** damage multiplier of an attacking type against a (dual-)typed defender */
    const mult = (att, defs) => defs.reduce((m, d) => m * one(att, d), 1);
    window.Dex.types = { ORDER, mult, one };

    const tag = t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`;
    let mode = 'atk', sel = 'fire';

    const picker = $('tc-picker');
    picker.innerHTML = ORDER.map(t => `<button type="button" class="chip t-${t}" data-t="${t}" aria-pressed="false">${t.toUpperCase()}</button>`).join('');

    function paint() {
        picker.querySelectorAll('.chip').forEach(c => { const on = c.dataset.t === sel; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
        document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
        const group = (label, cls, list) => `<div class="tc-group ${cls}"><h4>${label}</h4><div>${list.length ? list.map(tag).join('') : '<em>none</em>'}</div></div>`;
        let html;
        if (mode === 'atk') {
            const by = v => ORDER.filter(d => one(sel, d) === v);
            html = `<p class="tc-title">${tag(sel)} moves hit…</p>` +
                group('2× SUPER EFFECTIVE', 'sup', by(2)) + group('½× NOT VERY EFFECTIVE', 'half', by(0.5)) + group('0× NO EFFECT', 'none', by(0));
        } else {
            const by = v => ORDER.filter(a => one(a, sel) === v);
            html = `<p class="tc-title">${tag(sel)} Pokémon take…</p>` +
                group('2× WEAK TO', 'sup', by(2)) + group('½× RESISTS', 'half', by(0.5)) + group('0× IMMUNE TO', 'none', by(0));
        }
        const n = data.filter(p => p.types.includes(sel)).length;
        html += n ? `<p class="tc-count">${n} Kanto Pokémon are ${esc(sel.toUpperCase())} type. <button type="button" class="btn-sm" id="tc-show">SHOW THEM →</button></p>` : '<p class="tc-count">No Kanto Pokémon have this type — it arrived in a later generation.</p>';
        $('tc-result').innerHTML = html;
    }

    picker.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { sel = b.dataset.t; paint(); } });
    document.querySelector('#types .seg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mode = b.dataset.mode; paint(); } });
    $('tc-result').addEventListener('click', e => {
        if (!e.target.closest('#tc-show')) return;
        window.Dex.setType(sel);
        $('pokedex').scrollIntoView({ behavior: window.Dex.reduceMotion ? 'auto' : 'smooth' });
    });

    /* full matrix */
    const cell = v => v === 2 ? '<td class="m2">2</td>' : v === 0.5 ? '<td class="mh">½</td>' : v === 0 ? '<td class="m0">0</td>' : '<td></td>';
    $('tc-matrix').innerHTML = '<table><thead><tr><th>ATK ↓ / DEF →</th>' +
        ORDER.map(t => `<th><span class="tag t-${t}" title="${t}">${t.slice(0, 3).toUpperCase()}</span></th>`).join('') + '</tr></thead><tbody>' +
        ORDER.map(a => `<tr><th><span class="tag t-${a}">${a.toUpperCase()}</span></th>${ORDER.map(d => cell(one(a, d))).join('')}</tr>`).join('') + '</tbody></table>';
    paint();
})();
