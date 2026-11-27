'use strict';
/* Compare mode: two Pokémon side by side with mirrored base-stat bars. */
(function () {
    const { $, data, pad, esc, art } = window.Dex;
    const dlg = $('compare');
    const body = $('compare-body');
    const STATS = [['hp', 'HP'], ['attack', 'ATK'], ['defense', 'DEF'], ['special-attack', 'SP.ATK'], ['special-defense', 'SP.DEF'], ['speed', 'SPD']];
    let A = 25, B = 6, token = 0;

    const options = sel => window.Dex.sortedAll().map(p => `<option value="${p.id}"${p.id === sel ? ' selected' : ''}>${pad(p.id)} ${esc(p.name)}</option>`).join('');
    const side = (cls, id) => {
        const p = window.Dex.mon(id);
        return `<div class="cmp-side" style="--tc:${TYPE_COLORS[p.types[0]]}">
            <select id="cmp-${cls}" aria-label="Pokémon ${cls.toUpperCase()}">${options(id)}</select>
            <div class="cmp-art"><img crossorigin="anonymous" width="475" height="475" src="${art(id)}" alt="${esc(p.name)}"></div>
            <h3>${p.jp}</h3><div class="tags">${p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join('')}</div></div>`;
    };

    async function render(focusId) {
        const mine = ++token;
        body.innerHTML = `<div class="cmp-head">${side('a', A)}<b class="cmp-vs">VS</b>${side('b', B)}</div><div id="cmp-stats"><p class="pf-wait">Loading statistics…</p></div>`;
        if (focusId) $(focusId)?.focus();
        try {
            const [a, b] = await Promise.all([window.Dex.getPokemon(A), window.Dex.getPokemon(B)]);
            if (mine !== token) return;
            const val = (d, k) => d.stats.find(s => s.stat.name === k).base_stat;
            let wa = 0, wb = 0, ta = 0, tb = 0;
            const rows = STATS.map(([k, label]) => {
                const x = val(a, k), y = val(b, k);
                ta += x; tb += y;
                if (x > y) wa++; else if (y > x) wb++;
                return `<div class="cmp-row"><span class="va${x > y ? ' win' : ''}">${x}</span>` +
                    `<div class="cb a"><i style="--w:${Math.min(100, x / 1.8)}%"></i></div><span class="lbl">${label}</span>` +
                    `<div class="cb b"><i style="--w:${Math.min(100, y / 1.8)}%"></i></div><span class="vb${y > x ? ' win' : ''}">${y}</span></div>`;
            }).join('');
            const nameA = window.Dex.mon(A).name.toUpperCase(), nameB = window.Dex.mon(B).name.toUpperCase();
            const verdict = ta === tb ? 'A PERFECT TIE!' : `${ta > tb ? nameA : nameB} HAS THE HIGHER TOTAL`;
            $('cmp-stats').innerHTML = rows +
                `<div class="cmp-row total"><span class="va${ta > tb ? ' win' : ''}">${ta}</span><span></span><span class="lbl">TOTAL</span><span></span><span class="vb${tb > ta ? ' win' : ''}">${tb}</span></div>` +
                `<p class="cmp-verdict">${verdict} · ${nameA} wins ${wa} stat${wa === 1 ? '' : 's'}, ${nameB} wins ${wb}.</p>`;
        } catch {
            if (mine === token) $('cmp-stats').innerHTML = '<p class="pf-wait">Statistics unavailable. Check your internet connection.</p>';
        }
    }

    window.Dex.openCompare = function (a, b) {
        A = a || A;
        B = b || B;
        if (B === A) B = window.Dex.step(A, 1);
        $('profile').open && $('profile').close();
        if (!dlg.open) dlg.showModal();
        render();
    };

    body.addEventListener('change', e => {
        if (e.target.id === 'cmp-a') A = +e.target.value;
        else if (e.target.id === 'cmp-b') B = +e.target.value;
        else return;
        render(e.target.id);
    });
    $('compare-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => {
        if (e.target !== dlg) return;
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
    document.addEventListener('click', e => {
        const c = e.target.closest('[data-compare]');
        if (c) window.Dex.openCompare(+c.dataset.compare, data[Math.floor(Math.random() * data.length)].id);
    });
    $('compare-open').addEventListener('click', () => window.Dex.openCompare(25, 6));
})();
