'use strict';
/* Who's That Pokémon? — endless silhouette quiz with score, streak and a saved best streak. */
(function () {
    const { $, data, store, esc, sound } = window.Dex;
    const img = $('quiz-img');
    img.crossOrigin = 'anonymous';
    const msg = $('quiz-msg');
    const options = $('quiz-options');
    const next = $('quiz-next');
    const hint = $('quiz-hint');

    let best = (store.get('archive-quiz', {}).best) | 0;
    let score = 0, streak = 0, answer = null, locked = true, hinted = false, last = 0;

    const rand = () => data[Math.floor(Math.random() * data.length)];
    function paint() {
        $('quiz-score').textContent = `SCORE ${score} · STREAK ${streak} · BEST ${best}`;
    }

    function round() {
        let correct = rand();
        while (correct.id === last) correct = rand();
        last = correct.id;
        const choices = [correct];
        while (choices.length < 4) { const c = rand(); if (!choices.includes(c)) choices.push(c); }
        for (let i = choices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [choices[i], choices[j]] = [choices[j], choices[i]];
        }
        answer = correct; locked = false; hinted = false;
        img.classList.remove('revealed');
        img.alt = 'Silhouette of a mystery Pokémon';
        img.src = window.Dex.art(correct.id);
        options.innerHTML = choices.map((p, i) =>
            `<button type="button" class="quiz-opt" data-id="${p.id}"><kbd>${i + 1}</kbd> ${esc(p.name.toUpperCase())}</button>`).join('');
        msg.textContent = "WHO'S THAT POKÉMON?";
        msg.className = '';
        next.hidden = true;
        hint.disabled = false;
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
            if (bid === answer.id) b.classList.add('right');
            else if (bid === id) b.classList.add('wrong');
        });
        hint.disabled = true;
        if (ok) {
            const pts = hinted ? 1 : 3;
            score += pts; streak++;
            if (streak > best) { best = streak; store.set('archive-quiz', { best }); }
            msg.textContent = `IT'S ${answer.name.toUpperCase()}!  +${pts}`;
            msg.className = 'good';
            window.Dex.sound?.play('ok');
            if (window.Dex.sound?.on) window.Dex.sound.cry(answer.id, true);
        } else {
            streak = 0;
            msg.textContent = `IT WAS ${answer.name.toUpperCase()}…`;
            msg.className = 'bad';
            window.Dex.sound?.play('bad');
        }
        paint();
        next.hidden = false;
        next.focus({ preventScroll: true });
    }

    options.addEventListener('click', e => {
        const b = e.target.closest('.quiz-opt');
        if (b) guess(+b.dataset.id);
    });
    next.addEventListener('click', round);
    hint.addEventListener('click', () => {
        if (locked || hinted) return;
        hinted = true; score = Math.max(0, score - 2); paint();
        msg.textContent = `HINT: ${answer.types.join(' / ').toUpperCase()} TYPE · STARTS WITH “${answer.name[0]}”`;
        hint.disabled = true;
    });

    /* keyboard shortcuts only while the quiz is on screen */
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.25 }).observe($('quiz'));
    document.addEventListener('keydown', e => {
        if (!visible || $('profile').open || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^(input|textarea|select)$/i.test(e.target.tagName)) return;
        if (/^[1-4]$/.test(e.key)) options.querySelectorAll('.quiz-opt')[+e.key - 1]?.click();
        else if (e.key === 'Enter' && !next.hidden && e.target.tagName !== 'BUTTON') next.click();
    });

    paint();
    // load the first round lazily so the artwork is not fetched until the quiz nears the viewport
    new IntersectionObserver((entries, io) => {
        if (entries.some(en => en.isIntersecting)) { round(); io.disconnect(); }
    }, { rootMargin: '400px' }).observe($('quiz'));
})();
