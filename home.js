'use strict';
/* Home hero: a Pokédex that opens on load, "a wild … appeared!" typewriter text and a rotating featured Pokémon. */
(function () {
    const { $, pad, art, esc } = window.Dex;
    const dev = $('dexdev'), img = $('hero-pika'), text = $('dd-text'), tip = $('hero-tip'), dots = $('dd-dots');
    const reduce = window.Dex.reduceMotion;
    const START = [25, 6, 150, 94, 143, 130, 133, 149, 9, 3, 59, 65];
    let list = [], i = 0, timer = 0, typing = 0, current = 25;

    const pool = () => {
        const mons = window.Dex.data.length ? window.Dex.data : [window.Dex.mon(25)];
        const ids = new Set(mons.map(m => m.id));
        const picks = START.filter(id => ids.has(id)).slice(0, 8);
        while (picks.length < 8) { const m = mons[Math.floor(Math.random() * mons.length)]; if (!picks.includes(m.id)) picks.push(m.id); }
        return picks;
    };

    function type(msg) {
        clearInterval(typing);
        if (reduce) { text.textContent = msg; return; }
        let n = 0; text.textContent = '';
        typing = setInterval(() => { text.textContent = msg.slice(0, ++n); if (n >= msg.length) clearInterval(typing); }, 28);
    }

    function show(k, first) {
        i = (k + list.length) % list.length;
        const m = window.Dex.mon(list[i]); current = m.id;
        dev.classList.remove('swap'); void dev.offsetWidth; dev.classList.add('swap');
        img.alt = m.name;
        img.src = art(m.id);
        const lead = m.legendary ? 'A legendary ' : 'A wild ';
        type(`${lead}${m.name.toUpperCase()} appeared!`);
        tip.textContent = m.id === 25 ? '▲ TAP PIKACHU' : `▲ TAP FOR No.${pad(m.id)}`;
        dots.innerHTML = list.map((_, d) => `<i class="${d === i ? 'on' : ''}"></i>`).join('');
        if (!first) window.Dex.sound?.play('select');
    }
    const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!document.hidden) show(i + 1); }, 7000); };

    window.Dex.heroPika = () => current === 25;
    $('pika-btn').addEventListener('click', () => { if (current !== 25) window.Dex.openProfile?.(current); });
    $('dd-prev').addEventListener('click', () => { show(i - 1); auto(); });
    $('dd-next').addEventListener('click', () => { show(i + 1); auto(); });

    function init() {
        list = pool();
        show(0, true);
        auto();
        setTimeout(() => dev.classList.add('open'), reduce ? 0 : 900);
    }
    init();
    document.addEventListener('dex:gen', () => { list = pool(); show(0, true); });
})();
