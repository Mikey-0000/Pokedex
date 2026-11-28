'use strict';
/* Quiz: three modes — Silhouette (endless), Name that Cry (endless) and Daily 5 (same questions for everyone each day). */
(function () {
    const { $, data, store, esc, toast } = window.Dex;
    const img = $('quiz-img'), msg = $('quiz-msg'), options = $('quiz-options'), next = $('quiz-next'), hint = $('quiz-hint');
    const screen = document.querySelector('.quiz-screen');
    img.crossOrigin = 'anonymous';

    let best = (store.get('archive-quiz', {}).best) | 0;
    let score = 0, streak = 0, answer = null, locked = true, hinted = false, last = 0;
    let mode = 'silhouette', daily = null; // daily: { rounds, i, marks }

    const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
    function mulberry32(a) {
        return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const seed = () => { let h = 2166136261; for (const c of dayKey()) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    const PACKS = {
        all: { n: 'ALL POKÉMON', f: () => true },
        legendary: { n: 'LEGENDARIES', f: p => p.legendary },
        starters: { n: 'STARTERS', f: p => [1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912].includes(p.id) },
        eevee: { n: 'EEVEE FAMILY', f: p => [133, 134, 135, 136, 196, 197, 470, 471, 700].includes(p.id) },
        fossil: { n: 'FOSSILS', f: p => [138, 139, 140, 141, 142, 345, 346, 347, 348, 408, 409, 410, 411, 564, 565, 566, 567, 696, 697, 698, 699].includes(p.id) },
        dual: { n: 'DUAL TYPES', f: p => p.types.length === 2 }
    };
    let pack = store.get('archive-quizpack', 'all');
    const packFn = () => { if (pack.startsWith('type:')) { const t = pack.slice(5); return p => p.types.includes(t); } return (PACKS[pack] || PACKS.all).f; };
    function makeRound(r, avoid, pool) {
        const src = pool && pool.length >= 4 ? pool : data;
        const pick = () => src[Math.floor(r() * src.length)];
        let correct = pick();
        while (avoid && avoid(correct)) correct = pick();
        const choices = [correct];
        while (choices.length < 4) { const c = pick(); if (!choices.includes(c)) choices.push(c); }
        return { correct, choices: shuffle(choices, r) };
    }
    const dailyRounds = () => { const r = mulberry32(seed()), used = new Set(), out = []; while (out.length < 5) { const x = makeRound(r, c => used.has(c.id)); used.add(x.correct.id); out.push(x); } return out; };

    const paint = () => { $('quiz-score').textContent = mode === 'daily' ? `DAILY ${(daily?.marks.length) || 0} / 5 · SCORE ${score}` : `SCORE ${score} · STREAK ${streak} · BEST ${best}`; };

    screen.insertAdjacentHTML('afterbegin', '<div class="q-rays" aria-hidden="true"></div><div class="q-spot" aria-hidden="true"></div><div class="q-marks" aria-hidden="true"><i>?</i><i>?</i><i>?</i><i>?</i><i>?</i></div>');
    screen.insertAdjacentHTML('beforeend', '<div class="q-fx" id="q-fx" aria-hidden="true"></div><div class="q-plate" id="q-plate" hidden></div><div class="q-streak" id="q-streak" hidden></div>');
    const fx = $('q-fx'), plate = $('q-plate'), flame = $('q-streak');
    const setState = c => { screen.classList.remove('q-good', 'q-bad'); if (c) { void screen.offsetWidth; screen.classList.add(c); } };
    function sparks(n, glyphs) {
        fx.innerHTML = Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = 90 + Math.random() * 130;
            return `<b style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${Math.random() * 540 - 270}deg;--s:${0.7 + Math.random()}">${glyphs[i % glyphs.length]}</b>`;
        }).join('');
    }
    function showPlate(ok) {
        plate.hidden = false;
        plate.className = 'q-plate ' + (ok ? 'ok' : 'no');
        plate.innerHTML = `<small>No.${String(answer.id).padStart(3, '0')}</small><strong>${esc(answer.name.toUpperCase())}</strong><span>${(answer.types || []).map(t => `<em class="tag t-${t}">${t.toUpperCase()}</em>`).join('')}</span>`;
    }

    function show(x) {
        setState(null); fx.innerHTML = ''; plate.hidden = true; flame.hidden = true;
        answer = x.correct; locked = false; hinted = false; last = answer.id;
        img.classList.remove('revealed');
        img.alt = 'Mystery Pokémon';
        img.src = window.Dex.art(answer.id);
        options.innerHTML = x.choices.map((p, i) => `<button type="button" class="quiz-opt" data-id="${p.id}"><kbd>${i + 1}</kbd> ${esc(p.name.toUpperCase())}</button>`).join('');
        msg.textContent = mode === 'cry' ? 'WHOSE CRY IS THAT?' : "WHO'S THAT POKÉMON?";
        msg.className = '';
        next.hidden = true; hint.disabled = false;
        $('quiz-share').hidden = true;
        if (mode === 'cry') window.Dex.sound.cry(answer.id, true);
    }

    function round() {
        if (mode === 'daily') {
            if (!daily || daily.i >= 5) return;
            return show(daily.rounds[daily.i]);
        }
        const pool = data.filter(packFn());
        show(makeRound(Math.random, c => c.id === last, pool));
    }

    function dailySummary() {
        const n = daily.marks.filter(Boolean).length;
        const squares = daily.marks.map(m => (m ? '🟩' : '🟥')).join('');
        const text = `ポケモン図鑑 Daily ${dayKey()}\n${n}/5 ${squares}\nhttps://mikey-0000.github.io/Pokedex/`;
        locked = true; img.classList.add('revealed');
        options.innerHTML = `<p class="quiz-done">DAILY COMPLETE!<br><span>${n} / 5 ${squares}</span><br><small>A new set arrives at midnight.</small></p>`;
        msg.textContent = `DAILY ${n}/5 — SEE YOU TOMORROW!`;
        msg.className = n >= 3 ? 'good' : 'bad';
        next.hidden = true; hint.disabled = true;
        const share = $('quiz-share');
        share.hidden = false;
        share.onclick = async () => { try { await navigator.clipboard.writeText(text); toast('Result copied — paste it anywhere!'); } catch { toast(text, 6000); } };
        document.dispatchEvent(new CustomEvent('dex:daily', { detail: { day: dayKey(), marks: daily.marks } }));
        paint();
    }

    function guess(id) {
        if (locked) return;
        locked = true;
        const ok = id === answer.id;
        img.classList.add('revealed');
        img.alt = answer.name;
        options.querySelectorAll('.quiz-opt').forEach(b => {
            const bid = +b.dataset.id;
            b.disabled = true;
            if (bid === answer.id) b.classList.add('right'); else if (bid === id) b.classList.add('wrong');
        });
        hint.disabled = true;
        setState(ok ? 'q-good' : 'q-bad');
        showPlate(ok);
        if (ok) {
            sparks(22, ['✦', '★', '✧']);
            const pts = hinted ? 1 : 3;
            score += pts; streak++;
            if (mode !== 'daily' && streak > best) { best = streak; store.set('archive-quiz', { best }); }
            msg.textContent = `IT'S ${answer.name.toUpperCase()}!  +${pts}`;
            fx.insertAdjacentHTML('beforeend', `<u class="q-pts">+${pts}</u>`);
            if (mode !== 'daily' && streak >= 2) { flame.hidden = false; flame.textContent = `🔥 x${streak}`; }
            msg.className = 'good';
            window.Dex.sound?.play('ok');
            if (mode !== 'cry' && window.Dex.sound?.on) window.Dex.sound.cry(answer.id, true);
            document.dispatchEvent(new CustomEvent('dex:quiz', { detail: { streak } }));
        } else {
            streak = 0;
            sparks(8, ['✖', '·']);
            msg.textContent = `IT WAS ${answer.name.toUpperCase()}…`;
            msg.className = 'bad';
            window.Dex.sound?.play('bad');
        }
        if (mode === 'daily') {
            daily.marks.push(ok); daily.i++;
            store.set('archive-daily', { key: dayKey(), marks: daily.marks });
        }
        paint();
        next.hidden = false;
        next.textContent = mode === 'daily' && daily.i >= 5 ? 'SEE RESULT →' : 'NEXT →';
        next.focus({ preventScroll: true });
    }

    function setMode(m) {
        mode = m;
        document.querySelectorAll('.quiz-modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
        screen.classList.toggle('cry', m === 'cry');
        $('quiz-cry').hidden = m !== 'cry';
        $('quiz-share').hidden = true;
        if (m === 'daily') {
            const saved = store.get('archive-daily', null);
            const rounds = dailyRounds();
            if (saved && saved.key === dayKey() && Array.isArray(saved.marks)) {
                daily = { rounds, i: saved.marks.length, marks: saved.marks.slice(0, 5) };
                score = daily.marks.filter(Boolean).length * 3;
            } else { daily = { rounds, i: 0, marks: [] }; score = 0; }
            streak = 0;
            if (daily.i >= 5) { answer = rounds[4].correct; img.src = window.Dex.art(answer.id); return dailySummary(); }
        } else { daily = null; score = 0; streak = 0; }
        paint();
        round();
    }

    options.addEventListener('click', e => { const b = e.target.closest('.quiz-opt'); if (b) guess(+b.dataset.id); });
    next.addEventListener('click', () => { if (mode === 'daily' && daily.i >= 5) dailySummary(); else round(); });
    hint.addEventListener('click', () => {
        if (locked || hinted) return;
        hinted = true; score = Math.max(0, score - 2); paint();
        msg.textContent = `HINT: ${answer.types.join(' / ').toUpperCase()} TYPE · STARTS WITH “${answer.name[0]}”`;
        hint.disabled = true;
    });
    $('quiz-cry').addEventListener('click', () => { if (answer) window.Dex.sound.cry(answer.id); });
    const sel = $('quiz-pack');
    function fillPacks() {
        const types = [...new Set(data.flatMap(p => p.types))].sort();
        sel.innerHTML = Object.entries(PACKS).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('') + `<optgroup label="BY TYPE">${types.map(t => `<option value="type:${t}">${t.toUpperCase()} TYPES</option>`).join('')}</optgroup>`;
        if (![...sel.options].some(o => o.value === pack)) pack = 'all';
        sel.value = pack;
    }
    fillPacks();
    document.addEventListener('dex:gen', () => { fillPacks(); if (mode !== 'daily') { score = 0; streak = 0; paint(); round(); } });
    sel.addEventListener('change', () => { pack = sel.value; store.set('archive-quizpack', pack); const n = data.filter(packFn()).length; if (n < 4) { toast(`Only ${n} Pokémon in this pack for this generation — mixing in others.`); } if (mode !== 'daily') { score = 0; streak = 0; paint(); round(); } });
    document.querySelector('.quiz-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); });

    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.25 }).observe($('quiz'));
    document.addEventListener('keydown', e => {
        if (!visible || $('profile').open || $('compare').open || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^(input|textarea|select)$/i.test(e.target.tagName)) return;
        if (/^[1-4]$/.test(e.key)) options.querySelectorAll('.quiz-opt')[+e.key - 1]?.click();
        else if (e.key === 'Enter' && !next.hidden && e.target.tagName !== 'BUTTON') next.click();
    });

    paint();
    new IntersectionObserver((entries, io) => {
        if (entries.some(en => en.isIntersecting)) { round(); io.disconnect(); }
    }, { rootMargin: '400px' }).observe($('quiz'));
})();
