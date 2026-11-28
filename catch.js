'use strict';
/* Catch mini-game: stop the moving needle inside the green zone, then throw. Caught Pokémon live in your Box. */
(function () {
    const { $, data, store, toast, art, esc, pad } = window.Dex;
    const box = new Set((store.get('archive-box', []) || []).filter(n => Number.isInteger(n) && n >= 1 && n <= 1025));
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const stage = $('c-stage'), img = $('c-img'), ball = $('c-ball'), msg = $('c-msg');

    stage.insertAdjacentHTML('afterbegin', '<div class="c-sky" aria-hidden="true"><i class="c-sun"></i><i class="c-cloud c1"></i><i class="c-cloud c2"></i><i class="c-cloud c3"></i><i class="c-stars"></i></div><div class="c-hills" aria-hidden="true"><i class="h1"></i><i class="h2"></i></div><div class="c-ground" aria-hidden="true"><i class="c-platform"></i></div><div class="c-fx" id="c-fx" aria-hidden="true"></div>');
    const fx = $('c-fx');
    const pulse = cls => { stage.classList.remove(cls); void stage.offsetWidth; stage.classList.add(cls); };
    function burst(n = 18) {
        fx.innerHTML = Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 + Math.random() * 0.3, d = 70 + Math.random() * 90;
            return `<b style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${Math.random() * 360}deg;--s:${0.7 + Math.random() * 0.9}">${i % 3 ? '✦' : '★'}</b>`;
        }).join('');
    }
    let wild = null, balls = 3, pos = 0, dir = 1, speed = 1, zone = { c: 0.5, w: 0.2 }, busy = true, visible = false, last = 0;

    function paintBox() {
        $('box-count').textContent = `BOX ${box.size} / ${window.Dex.all.size}`;
        $('box').innerHTML = box.size
            ? window.Dex.sortedAll().filter(p => box.has(p.id)).map(p => `<button type="button" class="box-btn" data-open="${p.id}" title="${esc(p.name)}"><img loading="lazy" crossorigin="anonymous" width="64" height="64" src="${art(p.id)}" alt="${esc(p.name)}"><span>${pad(p.id)}</span></button>`).join('')
            : '<p class="empty">Your Box is empty — go catch something!</p>';
    }
    window.Dex.box = {
        has: id => box.has(id), get ids() { return [...box]; },
        add(id) { box.add(id); store.set('archive-box', [...box]); paintBox(); document.dispatchEvent(new CustomEvent('dex:catch', { detail: { total: box.size, traded: true } })); },
        remove(id) { box.delete(id); store.set('archive-box', [...box]); paintBox(); }
    };
    function paintBalls() {
        $('c-balls').textContent = `POKÉ BALLS ${'●'.repeat(balls)}${'○'.repeat(3 - balls)}`;
    }
    function spawn() {
        wild = (window.Dex.bag?.takeLure() && data.filter(p => !box.has(p.id))[Math.floor(Math.random() * Math.max(1, data.filter(p => !box.has(p.id)).length))]) || window.Dex.wish?.pick(data, 0.25) || data[Math.floor(Math.random() * data.length)];
        balls = 3;
        const hard = wild.legendary;
        zone = { c: 0.2 + Math.random() * 0.6, w: hard ? 0.09 : 0.2 };
        speed = (hard ? 1.7 : 1) + Math.random() * 0.4;
        $('zone').style.left = (zone.c - zone.w / 2) * 100 + '%';
        $('zone').style.width = zone.w * 100 + '%';
        stage.classList.remove('sucked');
        ball.hidden = true;
        ball.className = 'c-ball';
        img.src = art(wild.id);
        img.alt = wild.name;
        fx.innerHTML = '';
        img.classList.remove('enter'); void img.offsetWidth; img.classList.add('enter');
        pulse('c-appear');
        msg.textContent = `A wild ${wild.name.toUpperCase()} appeared!${hard ? ' ✦ LEGENDARY' : ''}${box.has(wild.id) ? '' : ' (NEW)'}`;
        paintBalls();
        busy = false;
    }

    /* needle animation, only while the section is on screen */
    function loop(t) {
        const dt = Math.min(0.05, (t - last) / 1000 || 0);
        last = t;
        if (visible && !busy) {
            pos += dir * speed * dt;
            if (pos >= 1) { pos = 1; dir = -1; } else if (pos <= 0) { pos = 0; dir = 1; }
            $('needle').style.left = pos * 100 + '%';
        }
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0.3; if (e.isIntersecting && !wild) spawn(); }, { threshold: [0, 0.3, 0.6] }).observe($('catch'));

    async function throwBall() {
        if (busy || !wild) return;
        busy = true;
        balls--;
        paintBalls();
        const d = Math.abs(pos - zone.c);
        const hard = wild.legendary;
        const grade = d <= zone.w / 2 ? 'GREAT THROW!' : d <= zone.w ? 'NICE THROW!' : 'POOR THROW…';
        const boost = window.Dex.bag?.takeBoost();
        const chance0 = d <= zone.w / 2 ? (hard ? 0.45 : 0.9) : d <= zone.w ? (hard ? 0.12 : 0.5) : (hard ? 0.03 : 0.15);
        const chance = Math.min(0.97, chance0 * (boost?.mult || 1) + (boost?.add || 0));
        msg.textContent = boost ? `${grade} (${boost.label})` : grade;
        window.Dex.sound?.play('ball');
        ball.hidden = false; ball.className = 'c-ball throw';
        await wait(750);
        stage.classList.add('sucked');
        pulse('c-beam');
        ball.className = 'c-ball shake';
        await wait(1900);
        if (Math.random() < chance) {
            ball.className = 'c-ball done';
            burst();
            pulse('c-win');
            const fresh = !box.has(wild.id);
            box.add(wild.id);
            store.set('archive-box', [...box]);
            paintBox();
            msg.textContent = `GOTCHA! ${wild.name.toUpperCase()} was caught!${fresh ? ' Added to your Box.' : ''}`;
            window.Dex.sound?.force('ok');
            document.dispatchEvent(new CustomEvent('dex:catch', { detail: { total: box.size } }));
            await wait(2000);
            spawn();
        } else {
            stage.classList.remove('sucked');
            ball.hidden = true;
            if (balls > 0) { msg.textContent = 'Oh no! It broke free!'; window.Dex.sound?.play('bad'); await wait(700); busy = false; }
            else { msg.textContent = `${wild.name.toUpperCase()} fled…`; window.Dex.sound?.play('bad'); await wait(1500); spawn(); }
        }
    }

    $('c-throw').addEventListener('click', throwBall);
    $('c-skip').addEventListener('click', () => { if (!busy || !wild) spawn(); });
    document.addEventListener('keydown', e => {
        if (e.key !== ' ' || !visible || $('profile').open || $('compare').open) return;
        if (/^(input|textarea|select|button|a)$/i.test(e.target.tagName)) return;
        e.preventDefault();
        throwBall();
    });
    paintBox();
    paintBalls();
})();
