'use strict';
/* Shiny hunt counter: several hunts at once, odds maths, found-it celebration. Saved in the browser. */
(function () {
    const { $, store, esc, pad, art, toast } = window.Dex;
    let hunts = (store.get('archive-hunts', []) || []).filter(h => h && Number.isInteger(h.id));
    let visible = false;
    const save = () => store.set('archive-hunts', hunts);
    const pct = x => (x >= 0.9995 ? '99.9%+' : (x * 100).toFixed(x < 0.1 ? 2 : 1) + '%');

    function fillMons() {
        const keep = $('h-mon').value;
        $('h-mon').innerHTML = window.Dex.sortedAll().map(p => `<option value="${p.id}">${pad(p.id)} ${esc(p.name)}</option>`).join('');
        $('h-mon').value = keep || '25';
        if (!$('h-mon').value) $('h-mon').selectedIndex = 0;
    }

    function paint() {
        $('hunt-total').textContent = `${hunts.length} HUNT${hunts.length === 1 ? '' : 'S'}`;
        $('hunt-list').innerHTML = hunts.length ? hunts.map((h, i) => {
            const mon = window.Dex.mon(h.id), p = 1 / h.odds, done = !!h.found;
            const sofar = 1 - Math.pow(1 - p, h.count), next100 = 1 - Math.pow(1 - p, 100);
            const luck = h.count ? (h.count / h.odds) : 0;
            return `<article class="hunt${done ? ' found' : ''}" data-i="${i}">` +
                `<img crossorigin="anonymous" width="120" height="120" src="${art(h.id, done)}" alt="${esc(mon.name)}">` +
                `<div class="hunt-main"><h3>${esc(mon.name.toUpperCase())}${done ? ' ✦ SHINY!' : ''}</h3>` +
                `<p class="hunt-count" aria-live="polite">${h.count.toLocaleString()}</p>` +
                `<p class="hunt-odds">1 in ${h.odds.toLocaleString()} · <b>${pct(sofar)}</b> chance you'd have found it by now${done ? '' : ` · next 100: ${pct(next100)}`}` +
                `${h.count ? ` · ${luck < 1 ? (luck * 100).toFixed(0) + '% of expected' : luck.toFixed(1) + '× the odds'}` : ''}</p>` +
                (done ? `<p class="hunt-odds">Found after ${h.count.toLocaleString()} encounters on ${new Date(h.found).toLocaleDateString()}.</p>` :
                    `<div class="hunt-btns"><button type="button" class="hunt-plus" data-act="inc">＋1 ENCOUNTER</button><button type="button" class="btn-sm" data-act="dec" aria-label="Undo one">−1</button>` +
                    `<button type="button" class="btn-sm found-btn" data-act="found">✦ FOUND IT!</button></div>`) +
                `<button type="button" class="hunt-del" data-act="del" aria-label="Delete hunt">× delete</button></div></article>`;
        }).join('') : '<p class="empty">No hunts yet — pick a target above and start counting!</p>';
    }

    function sparkle() {
        if (window.Dex.reduceMotion) return;
        for (let i = 0; i < 24; i++) {
            const s = document.createElement('i');
            s.className = 'sparkle';
            s.textContent = '✦';
            s.style.cssText = `left:${Math.random() * 100}vw;top:${Math.random() * 60 + 20}vh;font-size:${14 + Math.random() * 26}px;animation-delay:${Math.random() * 0.6}s`;
            document.body.appendChild(s);
            setTimeout(() => s.remove(), 2200);
        }
    }

    $('h-add').addEventListener('click', () => {
        hunts.unshift({ id: +$('h-mon').value, odds: +$('h-method').value, count: 0, started: Date.now(), found: null });
        save(); paint();
        window.Dex.sound?.play('ball');
    });
    $('hunt-list').addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        const card = e.target.closest('.hunt');
        if (!b || !card) return;
        const h = hunts[+card.dataset.i];
        if (b.dataset.act === 'inc') { h.count++; window.Dex.sound?.play('select'); }
        else if (b.dataset.act === 'dec') h.count = Math.max(0, h.count - 1);
        else if (b.dataset.act === 'found') {
            h.found = Date.now();
            sparkle();
            window.Dex.sound?.force('ok');
            window.Dex.award?.('rainbow');
            toast(`✦ SHINY ${window.Dex.mon(h.id).name.toUpperCase()}! It took ${h.count.toLocaleString()} encounters.`, 5000);
        } else if (b.dataset.act === 'del') {
            if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'sure? click again'; setTimeout(() => { b.classList.remove('armed'); b.textContent = '× delete'; }, 2500); return; }
            hunts.splice(+card.dataset.i, 1);
        }
        save(); paint();
        if (b.dataset.act === 'inc') $('hunt-list').querySelector(`[data-i="${card.dataset.i}"] [data-act="inc"]`)?.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', e => {
        if (!visible || /^(input|textarea|select)$/i.test(e.target.tagName) || $('profile').open) return;
        const i = hunts.findIndex(h => !h.found);
        if (i < 0) return;
        if (e.key === '+' || e.key === '=') { hunts[i].count++; save(); paint(); }
        else if (e.key === '-' || e.key === '_') { hunts[i].count = Math.max(0, hunts[i].count - 1); save(); paint(); }
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.2 }).observe($('hunt'));
    document.addEventListener('dex:gen', fillMons);
    fillMons();
    paint();
})();
