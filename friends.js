'use strict';
/* Friend board without accounts: share a code, paste friends' codes, and rank everybody by ribbons, Tower floors, badges and more. */
(function () {
    const { $, store, esc, toast } = window.Dex;
    const host = $('trainer'); if (!host) return;
    let friends = store.get('archive-friends', []) || [];
    let sortBy = 'r';
    const mine = () => {
        const t = store.get('archive-trainer', {}) || {};
        const rib = Object.values(store.get('archive-ribbons', {}) || {}).reduce((a, b) => a + (b | 0), 0);
        return { n: String(t.name || 'TRAINER').slice(0, 14), r: rib, t: (store.get('archive-tower', { best: 0 }) || {}).best | 0, b: (window.Dex.badgesEarned?.() || []).size ?? (window.Dex.badgesEarned?.() || []).length ?? 0, l: window.Dex.living?.total() || 0, s: window.Dex.stars?.() || 0, e: store.get('archive-elite', 0) | 0 };
    };
    const enc = o => 'FB1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '');
    const dec = s => { const o = JSON.parse(decodeURIComponent(escape(atob(s.trim().replace(/^FB1\./, ''))))); if (!o || typeof o.n !== 'string') throw 0; const num = k => Math.max(0, Math.min(99999, +o[k] || 0)); return { n: o.n.slice(0, 14), r: num('r'), t: num('t'), b: num('b'), l: num('l'), s: num('s'), e: num('e') }; };
    const box = document.createElement('div'); box.className = 'fb ct-friends'; box.id = 'friendboard'; host.appendChild(box);
    const COLS = [['r', 'RIBBONS'], ['t', 'TOWER'], ['b', 'BADGES'], ['e', 'ELITE'], ['l', 'LIVING DEX'], ['s', '⭐']];

    function paint() {
        const rows = [{ ...mine(), me: true }, ...friends.map((f, i) => ({ ...f, i }))].sort((a, b) => (b[sortBy] - a[sortBy]) || a.n.localeCompare(b.n));
        box.innerHTML = '<h3 class="lb-h">FRIEND BOARD</h3><p class="st-note">No accounts needed. Copy your code, send it to friends, and paste theirs below. Codes are a snapshot — ask for a fresh one to update.</p>' +
            `<div class="ct-setup"><label>YOUR CODE <input id="fb-mine" readonly aria-label="Your friend code" value="${esc(enc(mine()))}"></label><button type="button" class="btn-sm" id="fb-copy">COPY</button><label>ADD A FRIEND <input id="fb-in" placeholder="FB1.…" aria-label="Friend code" autocomplete="off"></label><button type="button" class="btn-sm" id="fb-add">ADD</button></div>` +
            `<div class="fb-wrap"><table><thead><tr><th>#</th><th>TRAINER</th>${COLS.map(([k, l]) => `<th data-sort="${k}" tabindex="0" aria-sort="${k === sortBy ? 'descending' : 'none'}">${l}${k === sortBy ? ' ▼' : ''}</th>`).join('')}<th></th></tr></thead><tbody>` +
            rows.map((r, n) => `<tr class="${r.me ? 'me' : ''}"><td>${n + 1}</td><td>${esc(r.n.toUpperCase())}${r.me ? ' (YOU)' : ''}</td>${COLS.map(([k]) => `<td>${r[k]}</td>`).join('')}<td>${r.me ? '' : `<button type="button" class="btn-sm" data-fb-del="${r.i}" aria-label="Remove ${esc(r.n)}">✕</button>`}</td></tr>`).join('') + '</tbody></table></div>';
    }
    box.addEventListener('click', async e => {
        if (e.target.id === 'fb-copy') { try { await navigator.clipboard.writeText($('fb-mine').value); toast('Code copied!'); } catch { $('fb-mine').select(); } }
        else if (e.target.id === 'fb-add') {
            try { const f = dec($('fb-in').value); friends = [...friends.filter(x => x.n !== f.n), f].slice(-30); store.set('archive-friends', friends); paint(); toast(`${f.n} added to the board.`); }
            catch { toast('That code does not look right.'); }
        } else if (e.target.dataset.fbDel != null) { friends.splice(+e.target.dataset.fbDel, 1); store.set('archive-friends', friends); paint(); }
        else { const th = e.target.closest('[data-sort]'); if (th) { sortBy = th.dataset.sort; paint(); } }
    });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.sort) { sortBy = e.target.dataset.sort; paint(); } });
    ['dex:contest', 'dex:tower', 'dex:badge', 'dex:elite', 'dex:stars', 'dex:living', 'dex:catch'].forEach(ev => document.addEventListener(ev, () => { if (!box.contains(document.activeElement)) paint(); }));
    paint();
})();
