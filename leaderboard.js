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

    async function post(day, marks, name) {
        const r = await fetch(`${api}/scores`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day, name, marks, client }) });
        if (!r.ok) throw new Error('rejected');
    }

    function form(day, marks) {
        box.hidden = false;
        const saved = (store.get('archive-trainer', null) || {}).name || '';
        box.innerHTML = `<h4>POST YOUR SCORE</h4><form id="lb-form" class="lb-form"><input id="lb-name" maxlength="14" minlength="2" required placeholder="Trainer name" value="${esc(saved)}" aria-label="Trainer name"><button type="submit" class="btn-sm">POST</button><button type="button" class="btn-sm" id="lb-skip">SKIP</button></form><p id="lb-msg" role="status"></p>`;
        $('lb-skip').onclick = () => show(day);
        $('lb-form').onsubmit = async e => {
            e.preventDefault();
            const msg = $('lb-msg'); msg.textContent = 'Posting…';
            try { await post(day, marks, $('lb-name').value.trim()); store.set('archive-lb-sent', { day }); toast('Score posted!'); show(day); }
            catch { msg.textContent = 'Could not post — use 2–14 letters or numbers, and check your connection.'; }
        };
    }

    document.addEventListener('dex:daily', e => {
        const { day, marks } = e.detail;
        const m = marks.map(x => (x ? '1' : '0')).join('');
        const sent = store.get('archive-lb-sent', null);
        if (sent && sent.day === day) show(day); else form(day, m);
    });
})();
