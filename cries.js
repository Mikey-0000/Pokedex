'use strict';
/* Cry soundboard + music box: tap a Pokémon to hear it, or let the music box play the whole region. */
(function () {
    const { $, data, esc, pad, toast } = window.Dex;
    const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
    let playing = false, run = 0, warned = false;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const grid = $('cry-grid');

    function paint() {
        grid.innerHTML = data.map(p => `<button type="button" class="cry-btn" data-id="${p.id}" title="${esc(p.name)}"><img loading="lazy" crossorigin="anonymous" width="56" height="56" src="${SPRITE}${p.id}.png" alt=""><span>${pad(p.id)}</span></button>`).join('');
    }
    function cry(id, quiet) {
        const mon = window.Dex.mon(id);
        $('cry-now').textContent = `♪ ${mon.name.toUpperCase()}`;
        grid.querySelectorAll('.playing').forEach(b => b.classList.remove('playing'));
        const b = grid.querySelector(`[data-id="${id}"]`);
        if (b) { b.classList.add('playing'); if (playing) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
        const a = window.Dex.sound.cry(id, true);
        a.addEventListener('error', () => { if (!warned && !quiet) { warned = true; toast('Cries are not supported in this browser (needs Ogg audio).'); } });
        return a;
    }
    grid.addEventListener('click', e => { const b = e.target.closest('.cry-btn'); if (b) cry(+b.dataset.id); });

    async function music() {
        const me = ++run;
        playing = true;
        $('mb-play').textContent = '■ STOP';
        $('eq').classList.add('on');
        let queue = data.map(p => p.id);
        if ($('mb-mode').value === 'shuffle') queue = queue.sort(() => Math.random() - 0.5);
        for (const id of queue) {
            if (me !== run) return;
            cry(id, true);
            await wait(+$('mb-tempo').value);
        }
        if (me === run) stop();
    }
    function stop() {
        run++;
        playing = false;
        $('mb-play').textContent = '▶ MUSIC BOX';
        $('eq').classList.remove('on');
        grid.querySelectorAll('.playing').forEach(b => b.classList.remove('playing'));
    }
    $('mb-play').addEventListener('click', () => (playing ? stop() : music()));
    document.addEventListener('dex:gen', () => { stop(); paint(); });
    paint();
})();
