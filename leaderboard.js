'use strict';
/* Shared daily leaderboard (optional — needs window.DEX_API from config.js). */
(function () {
    const { $, esc, store, toast } = window.Dex;
    const api = (window.DEX_API || '').replace(/\/$/, '');
    const box = $('quiz-board');
    if (!box || !api) return;
    let client = store.get('archive-client', null);
    if (!client) { client = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)); store.set('archive-client', client); }

    async function show(day) {
        box.hidden = false;
        box.innerHTML = '<h4>TODAY\'S TOP TRAINERS</h4><p>Loading…</p>';
        try {
            const r = await fetch(`${api}/scores?day=${encodeURIComponent(day)}`);
            const { scores } = await r.json();
            box.innerHTML = '<h4>TODAY\'S TOP TRAINERS</h4>' + (scores.length
                ? `<ol>${scores.map(s => `<li><span>${esc(s.name)}</span><b>${s.score}/5</b> <small>${[...s.marks].map(c => c === '1' ? '🟩' : '🟥').join('')}</small></li>`).join('')}</ol>`
                : '<p>No scores yet — be the first!</p>');
        } catch { box.innerHTML = '<h4>TODAY\'S TOP TRAINERS</h4><p>Leaderboard offline.</p>'; }
    }

    document.addEventListener('dex:daily', async e => {
        const { day, marks } = e.detail;
        const m = marks.map(x => (x ? '1' : '0')).join('');
        const sent = store.get('archive-lb-sent', null);
        if (!sent || sent.day !== day) {
            const name = (prompt('Post your score to today\'s leaderboard? Enter a name (2–14 letters), or Cancel to skip.', store.get('archive-trainer', {}).name || '') || '').trim();
            if (name) {
                try {
                    const r = await fetch(`${api}/scores`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day, name, marks: m, client }) });
                    if (r.ok) { store.set('archive-lb-sent', { day }); toast('Score posted!'); } else toast('Name not accepted — try letters and numbers only.');
                } catch { toast('Could not reach the leaderboard.'); }
            }
        }
        show(day);
    });
})();
