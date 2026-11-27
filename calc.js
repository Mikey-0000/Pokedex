'use strict';
/* Stat calculator: final stats from base stats, level, nature, IVs and EVs (Gen III+ formula). */
(function () {
    const { $, pad, esc, toast } = window.Dex;
    const STATS = [['hp', 'HP'], ['attack', 'ATK'], ['defense', 'DEF'], ['special-attack', 'SP.ATK'], ['special-defense', 'SP.DEF'], ['speed', 'SPD']];
    const NATURES = {
        hardy: [], lonely: ['attack', 'defense'], brave: ['attack', 'speed'], adamant: ['attack', 'special-attack'], naughty: ['attack', 'special-defense'],
        bold: ['defense', 'attack'], docile: [], relaxed: ['defense', 'speed'], impish: ['defense', 'special-attack'], lax: ['defense', 'special-defense'],
        timid: ['speed', 'attack'], hasty: ['speed', 'defense'], serious: [], jolly: ['speed', 'special-attack'], naive: ['speed', 'special-defense'],
        modest: ['special-attack', 'attack'], mild: ['special-attack', 'defense'], quiet: ['special-attack', 'speed'], bashful: [], rash: ['special-attack', 'special-defense'],
        calm: ['special-defense', 'attack'], gentle: ['special-defense', 'defense'], sassy: ['special-defense', 'speed'], careful: ['special-defense', 'special-attack'], quirky: []
    };
    const label = k => STATS.find(s => s[0] === k)[1];
    const iv = {}, ev = {}, base = {};
    STATS.forEach(([k]) => { iv[k] = 31; ev[k] = 0; base[k] = 0; });
    let loaded = 0;

    $('calc-nature').innerHTML = Object.entries(NATURES).map(([n, [up, down]]) =>
        `<option value="${n}">${n.toUpperCase()}${up ? ` (+${label(up)} −${label(down)})` : ' (neutral)'}</option>`).join('');
    $('calc-nature').value = 'adamant';

    function fillMons() {
        const keep = $('calc-mon').value;
        $('calc-mon').innerHTML = window.Dex.sortedAll().map(p => `<option value="${p.id}">${pad(p.id)} ${esc(p.name)}</option>`).join('');
        $('calc-mon').value = keep || '25';
        if (!$('calc-mon').value) $('calc-mon').selectedIndex = 0;
    }

    async function loadBase() {
        const id = +$('calc-mon').value;
        loaded = 0;
        $('calc-note').textContent = 'Loading base stats…';
        try {
            const d = await window.Dex.getPokemon(id);
            if (id !== +$('calc-mon').value) return;
            d.stats.forEach(s => { base[s.stat.name] = s.base_stat; });
            loaded = id;
            $('calc-note').textContent = `Formula: HP = ⌊(2B + IV + ⌊EV/4⌋) × L / 100⌋ + L + 10 · other stats = ⌊(⌊(2B + IV + ⌊EV/4⌋) × L / 100⌋ + 5) × nature⌋`;
        } catch { $('calc-note').textContent = 'Base stats need an internet connection.'; }
        paint();
    }

    function compute(k) {
        const L = Math.min(100, Math.max(1, +$('calc-lv').value || 50));
        const core = Math.floor((2 * base[k] + iv[k] + Math.floor(ev[k] / 4)) * L / 100);
        if (k === 'hp') return base[k] === 1 ? 1 : core + L + 10;
        const [up, down] = NATURES[$('calc-nature').value];
        const mult = k === up ? 1.1 : k === down ? 0.9 : 1;
        return Math.floor((core + 5) * mult);
    }

    function paint() {
        const total = STATS.reduce((a, [k]) => a + ev[k], 0);
        $('calc-ev').textContent = `EVs ${total} / 510`;
        $('calc-ev').classList.toggle('over', total > 510);
        const [up, down] = NATURES[$('calc-nature').value];
        const results = STATS.map(([k]) => (loaded ? compute(k) : 0));
        const max = Math.max(...results, 1);
        $('calc-table').innerHTML = '<div class="calc-row head"><span>STAT</span><span>BASE</span><span>IV</span><span>EV</span><span>FINAL</span></div>' +
            STATS.map(([k, lab], i) => `<div class="calc-row"><span class="calc-name${k === up ? ' up' : k === down ? ' down' : ''}">${lab}${k === up ? ' ▲' : k === down ? ' ▼' : ''}</span>` +
                `<span>${loaded ? base[k] : '…'}</span>` +
                `<input type="number" min="0" max="31" value="${iv[k]}" data-iv="${k}" aria-label="${lab} IV">` +
                `<input type="number" min="0" max="252" step="4" value="${ev[k]}" data-ev="${k}" aria-label="${lab} EV">` +
                `<span class="calc-final"><b>${loaded ? results[i] : '…'}</b><i style="width:${(results[i] / max) * 100}%"></i></span></div>`).join('');
    }

    $('calc-table').addEventListener('input', e => {
        const k = e.target.dataset.iv || e.target.dataset.ev;
        if (!k) return;
        const v = Math.max(0, Math.min(+e.target.max, +e.target.value || 0));
        if (e.target.dataset.iv) iv[k] = v; else ev[k] = v;
        const caret = e.target.selectionStart;
        const sel = e.target.dataset.iv ? `[data-iv="${k}"]` : `[data-ev="${k}"]`;
        paint();
        const again = $('calc-table').querySelector(sel);
        again.focus();
        try { again.setSelectionRange(caret, caret); } catch { /* number inputs don't support it */ }
    });
    ['calc-lv', 'calc-nature'].forEach(id => $(id).addEventListener('input', paint));
    $('calc-mon').addEventListener('change', loadBase);

    document.querySelector('.calc-presets').addEventListener('click', e => {
        const p = e.target.closest('[data-preset]')?.dataset.preset;
        if (!p) return;
        STATS.forEach(([k]) => {
            if (p === 'perfect') iv[k] = 31;
            else if (p === 'zero') iv[k] = 0;
            else if (p === 'reset') ev[k] = 0;
            else if (p === 'sweeper') ev[k] = 0;
            else if (p === 'bulky') ev[k] = 0;
        });
        if (p === 'sweeper') { ev.attack = 252; ev.speed = 252; ev.hp = 4; $('calc-nature').value = 'jolly'; }
        if (p === 'bulky') { ev.hp = 252; ev.defense = 128; ev['special-defense'] = 128; $('calc-nature').value = 'bold'; }
        paint();
        if (p === 'sweeper' || p === 'bulky') toast(`${p === 'sweeper' ? 'Sweeper' : 'Bulky'} spread applied (252 / 252 / 4 style).`);
    });

    fillMons();
    paint();
    document.addEventListener('dex:gen', () => { fillMons(); loadBase(); });
    new IntersectionObserver((en, io) => { if (en.some(x => x.isIntersecting)) { io.disconnect(); loadBase(); } }, { rootMargin: '500px' }).observe($('calc'));
})();
