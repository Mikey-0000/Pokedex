'use strict';
/* Party builder: up to six Pokémon, with defensive weaknesses and offensive type coverage. */
(function () {
    const { $, data, store, favs, art, esc, toast } = window.Dex;
    const { ORDER, mult } = window.Dex.types;
    let party = (store.get('archive-party', []) || []).filter(n => Number.isInteger(n) && n >= 1 && n <= 1025).slice(0, 6);

    const tag = t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`;
    const label = id => (party.includes(id) ? '✓ IN PARTY' : '+ PARTY');

    function save() {
        store.set('archive-party', party);
        paint();
        document.dispatchEvent(new CustomEvent('dex:party', { detail: { party } }));
    }
    function toggle(id) {
        if (party.includes(id)) party = party.filter(x => x !== id);
        else if (party.length >= 6) { toast('Your party is full — remove someone first (6 max).'); return false; }
        else party = [...party, id];
        save();
        return true;
    }
    window.Dex.party = { get ids() { return party; }, has: id => party.includes(id), toggle, label };

    /* who to add: resists the party's worst shared weaknesses and hits the types it cannot hit */
    function suggestions(holes, missing, rows) {
        if (party.length >= 6) return '';
        const worst = rows.filter(r => r.weak > r.res).sort((a, b) => (b.weak - b.res) - (a.weak - a.res)).slice(0, 4).map(r => r.a);
        const scored = data.filter(p => !party.includes(p.id) && !p.legendary).map(p => {
            let s = 0;
            for (const h of holes) { const x = mult(h, p.types); s += x === 0 ? 4 : x < 1 ? 3 : x > 1 ? -2 : 0; }
            for (const w of worst) { const x = mult(w, p.types); s += x === 0 ? 2 : x < 1 ? 1.5 : x > 1 ? -1 : 0; }
            for (const m of missing) if (p.types.some(t => mult(t, [m]) > 1)) s += 1.5;
            return { p, s: s + (favs.has(p.id) ? 0.5 : 0) };
        }).sort((a, b) => b.s - a.s || a.p.id - b.p.id).slice(0, 6).filter(x => x.s > 0);
        if (!scored.length) return '';
        return '<h3 class="sub">SUGGESTED ADDITIONS</h3><p class="cov-note">These cover your gaps best:</p><div class="team-pick">' +
            scored.map(({ p }) => `<button type="button" class="pick-btn" data-add="${p.id}" title="Add ${esc(p.name)} — ${p.types.join('/')}"><img loading="lazy" crossorigin="anonymous" width="48" height="48" src="${art(p.id)}" alt="">${esc(p.name)} ${p.types.map(tag).join('')}</button>`).join('') + '</div>';
    }

    function analyse() {
        const box = $('team-analysis');
        if (!party.length) { box.innerHTML = '<p class="empty">Add Pokémon to see weaknesses and coverage.</p>'; return; }
        const mons = party.map(id => window.Dex.mon(id));
        const rows = ORDER.map(a => {
            let weak = 0, res = 0;
            for (const m of mons) { const x = mult(a, m.types); if (x > 1) weak++; else if (x < 1) res++; }
            return { a, weak, res };
        });
        const cls = r => (r.weak >= 2 && r.res === 0 ? 'bad' : r.weak > r.res ? 'warn' : r.res > 0 && r.weak === 0 ? 'good' : '');
        const holes = rows.filter(r => r.weak >= 2 && r.res === 0).map(r => r.a);
        const covered = ORDER.filter(d => mons.some(m => m.types.some(t => mult(t, [d]) > 1)));
        const missing = ORDER.filter(d => !covered.includes(d));
        box.innerHTML =
            '<h3 class="sub">DEFENCE — WHO HURTS YOU</h3>' +
            `<div class="cov-grid">${rows.map(r => `<div class="cov ${cls(r)}" title="${r.weak} weak · ${r.res} resist/immune">${tag(r.a)}<b>▼${r.weak}</b><b>▲${r.res}</b></div>`).join('')}</div>` +
            '<p class="cov-key">▼ members weak to the type · ▲ members that resist or are immune</p>' +
            (holes.length ? `<p class="cov-note bad">⚠ Shared weaknesses with no answer: ${holes.map(tag).join(' ')}</p>` : '<p class="cov-note good">✓ No type threatens your party without a resistance.</p>') +
            '<h3 class="sub">OFFENCE — WHAT YOU HIT HARD</h3>' +
            `<p class="cov-note">Your types hit <b>${covered.length} / 18</b> types super effectively.</p>` +
            (missing.length ? `<p class="cov-note">Not covered: ${missing.map(tag).join(' ')}</p>` : '<p class="cov-note good">✓ Full coverage!</p>') +
            suggestions(holes, missing, rows);
    }

    function paint() {
        $('team-count').textContent = `${party.length} / 6`;
        $('team-slots').innerHTML = Array.from({ length: 6 }, (_, i) => {
            const id = party[i];
            if (!id) return '<div class="slot empty" aria-label="Empty slot"><span>+</span></div>';
            const p = window.Dex.mon(id);
            return `<div class="slot" style="--tc:${TYPE_COLORS[p.types[0]]}"><button type="button" class="slot-x" data-rm="${id}" aria-label="Remove ${esc(p.name)} from party">×</button>` +
                `<button type="button" class="open" data-open="${id}" aria-label="Open ${esc(p.name)}"><img loading="lazy" crossorigin="anonymous" width="120" height="120" src="${art(id)}" alt="${esc(p.name)}">` +
                `<span class="en">${esc(p.name.toUpperCase())}</span><span class="tags">${p.types.map(tag).join('')}</span></button></div>`;
        }).join('');
        const pool = window.Dex.sortedAll().filter(p => favs.has(p.id) && !party.includes(p.id));
        $('team-pick').innerHTML = pool.length
            ? pool.map(p => `<button type="button" class="pick-btn" data-add="${p.id}" title="Add ${esc(p.name)}"><img loading="lazy" crossorigin="anonymous" width="48" height="48" src="${art(p.id)}" alt="">${esc(p.name)}</button>`).join('')
            : '<p class="empty">Tap the Poké Ball on cards to favourite Pokémon, or use “+ PARTY” inside any profile.</p>';
        document.querySelectorAll('[data-party]').forEach(b => { b.textContent = label(+b.dataset.party); b.classList.toggle('on', party.includes(+b.dataset.party)); });
        analyse();
    }

    document.addEventListener('click', e => {
        const add = e.target.closest('[data-add]'), rm = e.target.closest('[data-rm]'), pt = e.target.closest('[data-party]');
        if (add) toggle(+add.dataset.add);
        else if (rm) toggle(+rm.dataset.rm);
        else if (pt) { if (toggle(+pt.dataset.party)) toast(party.includes(+pt.dataset.party) ? 'Added to your party!' : 'Removed from party.'); }
    });
    $('team-clear').addEventListener('click', () => { party = []; save(); });
    $('team-random').addEventListener('click', () => {
        const ids = new Set();
        while (ids.size < 6) ids.add(data[Math.floor(Math.random() * data.length)].id);
        party = [...ids];
        save();
        toast('A fresh random party!');
    });
    /* share links: #team=25,6,9 */
    const shareUrl = () => `${location.origin}${location.pathname}#team=${party.join(',')}`;
    $('team-link').addEventListener('click', async () => {
        if (!party.length) return toast('Add some Pokémon to your party first.');
        try { await navigator.clipboard.writeText(shareUrl()); toast('🔗 Team link copied — send it to a friend!'); }
        catch { toast(shareUrl(), 7000); }
    });
    function incoming(ids) {
        const bar = $('team-incoming');
        bar.hidden = false;
        bar.innerHTML = `<b>A FRIEND SHARED A PARTY</b><span class="ti-mons">${ids.map(id => `<img width="48" height="48" crossorigin="anonymous" src="${window.Dex.art(id)}" alt="${esc(window.Dex.mon(id).name)}" title="${esc(window.Dex.mon(id).name)}">`).join('')}</span>` +
            `<button type="button" class="btn-sm" id="ti-use">USE THIS PARTY</button><button type="button" class="btn-sm" id="ti-no">DISMISS</button>`;
        $('ti-use').onclick = () => { party = ids; save(); bar.hidden = true; toast('Shared party loaded!'); };
        $('ti-no').onclick = () => { bar.hidden = true; };
        setTimeout(() => $('team').scrollIntoView({ behavior: window.Dex.reduceMotion ? 'auto' : 'smooth' }), 400);
    }
    const m = location.hash.match(/^#team=([\d,]+)$/);
    if (m) {
        const ids = [...new Set(m[1].split(',').map(Number))].filter(n => Number.isInteger(n) && n >= 1 && n <= 1025).slice(0, 6);
        history.replaceState(null, '', location.pathname + location.search + '#team');
        if (ids.length) setTimeout(() => incoming(ids), 600);
    }
    document.addEventListener('dex:fav', paint);
    paint();
})();
