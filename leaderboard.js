'use strict';
/* Shared daily leaderboard (optional — needs window.DEX_API from config.js). */
(function () {
    const { $, esc, store, toast } = window.Dex;
    const api = (window.DEX_API || '').replace(/\/$/, '');
    const box = $('quiz-board');
    if (!box || !api) return;
    let client = store.get('archive-client', null);
    if (!client) { client = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)); store.set('archive-client', client); }

    const dayStr = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const weekDays = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return dayStr(d); });
    const tabs = (cur, list) => `<div class="lb-tabs" role="group" aria-label="Leaderboard period">${list.map(([k, n]) => `<button type="button" data-p="${k}" class="${k === cur ? 'on' : ''}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
    const TITLE = { today: "TODAY'S TOP TRAINERS", week: 'THIS WEEK (LAST 7 DAYS)', all: 'ALL-TIME TOP TRAINERS' };

    async function show(day, period = 'today') {
        box.hidden = false;
        const head = `<h3 class="lb-h">${TITLE[period]}</h3>`, t = tabs(period, [['today', 'TODAY'], ['week', 'WEEK'], ['all', 'ALL-TIME']]);
        box.innerHTML = t + head + '<p>Loading…</p>';
        const bind = () => box.querySelectorAll('[data-p]').forEach(x => { x.onclick = () => show(day, x.dataset.p); });
        bind();
        try {
            const q = period === 'today' ? `day=${encodeURIComponent(day)}` : period === 'week' ? `period=week&days=${weekDays().join(',')}` : 'period=all';
            const r = await fetch(`${api}/scores?${q}`);
            const { scores } = await r.json();
            const row = s => period === 'today'
                ? `<li><span>${esc(s.name)}</span><b>${s.score}/5</b> <small>${[...s.marks].map(c => c === '1' ? '🟩' : '🟥').join('')}</small></li>`
                : `<li><span>${esc(s.name)}</span><b>${s.score} pts</b> <small>${s.days} day${s.days === 1 ? '' : 's'}</small></li>`;
            box.innerHTML = t + head + (scores.length ? `<ol>${scores.map(row).join('')}</ol>` : '<p>No scores yet — be the first!</p>');
        } catch { box.innerHTML = t + head + '<p>Leaderboard offline.</p>'; }
        bind();
    }

    async function post(day, marks, name) {
        const r = await fetch(`${api}/scores`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day, name, marks, client }) });
        if (!r.ok) throw new Error('rejected');
    }

    function form(day, marks) {
        box.hidden = false;
        const saved = (store.get('archive-trainer', null) || {}).name || '';
        box.innerHTML = `<h3 class="lb-h">POST YOUR SCORE</h3><form id="lb-form" class="lb-form"><input id="lb-name" maxlength="14" minlength="2" required placeholder="Trainer name" value="${esc(saved)}" aria-label="Trainer name"><button type="submit" class="btn-sm">POST</button><button type="button" class="btn-sm" id="lb-skip">SKIP</button></form><p id="lb-msg" role="status"></p>`;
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

    /* ---------- battle tower board ---------- */
    const tbox = $('tower-board');
    async function showTower(period = 'week') {
        if (!tbox) return;
        tbox.hidden = false;
        const t = tabs(period, [['week', 'THIS WEEK'], ['all', 'ALL-TIME']]), head = `<h3 class="lb-h">BATTLE TOWER · ${period === 'week' ? 'THIS WEEK' : 'ALL-TIME'}</h3>`;
        tbox.innerHTML = t + head + '<p>Loading…</p>';
        const bind = () => tbox.querySelectorAll('[data-p]').forEach(x => { x.onclick = () => showTower(x.dataset.p); });
        bind();
        try {
            const { scores } = await (await fetch(`${api}/tower?period=${period}`)).json();
            tbox.innerHTML = t + head + (scores.length ? `<ol>${scores.map(s => `<li><span>${esc(s.name)}</span><b>FLOOR ${s.floors}</b></li>`).join('')}</ol>` : '<p>Nobody has climbed yet — be the first!</p>');
        } catch { tbox.innerHTML = t + head + '<p>Leaderboard offline.</p>'; }
        bind();
    }
    function towerForm(floors) {
        tbox.hidden = false;
        const saved = (store.get('archive-trainer', null) || {}).name || '';
        tbox.innerHTML = `<h3 class="lb-h">POST YOUR CLIMB — FLOOR ${floors}</h3><form id="tw-form" class="lb-form"><input id="tw-name" maxlength="14" minlength="2" required placeholder="Trainer name" value="${esc(saved)}" aria-label="Trainer name"><button type="submit" class="btn-sm">POST</button><button type="button" class="btn-sm" id="tw-skip">SKIP</button></form><p id="tw-msg" role="status"></p>`;
        $('tw-skip').onclick = () => showTower();
        $('tw-form').onsubmit = async e => {
            e.preventDefault(); $('tw-msg').textContent = 'Posting…';
            try {
                const r = await fetch(`${api}/tower`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('tw-name').value.trim(), floors, client }) });
                if (!r.ok) throw new Error('rejected');
                toast('Climb posted!'); showTower();
            } catch { $('tw-msg').textContent = 'Could not post — use 2–14 letters or numbers, and check your connection.'; }
        };
    }
    document.addEventListener('dex:tower', e => { if (e.detail.floors > 0) towerForm(e.detail.floors); else showTower(); });
    if (tbox) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); showTower(); } }, { rootMargin: '200px' }).observe($('battle'));
})();
