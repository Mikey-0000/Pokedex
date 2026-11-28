'use strict';
/* Exploration tools: type chips, sorting, wild encounters, keyboard shortcuts and holographic card tilt. */
(function () {
    const { $, state, data, render, toast, reduceMotion } = window.Dex;

    /* ---- type chips ---- */
    const chips = $('chips');
    function buildChips() {
        const typeList = [...new Set(data.flatMap(p => p.types))].sort();
        chips.innerHTML =
            '<button class="chip on" data-type="" aria-pressed="true">ALL</button>' +
            typeList.map(t => `<button class="chip t-${t}" data-type="${t}" aria-pressed="false">${t.toUpperCase()}</button>`).join('');
    }
    buildChips();
    document.addEventListener('dex:gen', () => { state.type = ''; buildChips(); });

    function setType(type) {
        state.type = type;
        chips.querySelectorAll('.chip').forEach(c => {
            const on = c.dataset.type === type;
            c.classList.toggle('on', on);
            c.setAttribute('aria-pressed', on);
        });
        render();
    }
    window.Dex.setType = setType;
    chips.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (chip) setType(chip.dataset.type === state.type ? '' : chip.dataset.type);
    });

    /* ---- favourites sort ---- */
    const fs = $('fav-sort'); fs.value = window.Dex.store.get('archive-favsort', 'custom');
    fs.addEventListener('change', () => { window.Dex.store.set('archive-favsort', fs.value); window.Dex.renderFavs(); });

    /* ---- sort ---- */
    $('sort').addEventListener('change', e => { state.sort = e.target.value; render(); });

    /* ---- wild encounter ---- */
    $('random').addEventListener('click', () => {
        const pool = window.Dex.lastList?.length ? window.Dex.lastList : data;
        const p = pool[Math.floor(Math.random() * pool.length)];
        toast(`A wild ${p.name.toUpperCase()} appeared!`);
        window.Dex.sound?.play('ball');
        window.Dex.openProfile(p.id);
    });

    /* ---- keyboard: "/" focuses search, Esc clears it ---- */
    const search = $('search');
    document.addEventListener('keydown', e => {
        const typing = /^(input|textarea|select)$/i.test(e.target.tagName);
        if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            search.focus();
            search.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
    });
    search.addEventListener('keydown', e => {
        if (e.key === 'Escape' && search.value) {
            search.value = '';
            state.q = '';
            render();
        }
    });
    search.placeholder = 'Search name, type or number…  ( press / )';

    /* ---- holographic tilt (fine pointers only) ---- */
    if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let active = null;
        let raf = 0;
        const reset = card => {
            if (!card) return;
            card.classList.remove('tilting');
            ['--rx', '--ry', '--mx', '--my', '--ang'].forEach(v => card.style.removeProperty(v));
        };
        const move = e => {
            const card = e.target.closest ? e.target.closest('.card') : null;
            if (card !== active) { reset(active); active = card; }
            if (!card) return;
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                if (active !== card) return;
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width;
                const y = (e.clientY - r.top) / r.height;
                card.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg');
                card.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
                card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
                card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
                card.style.setProperty('--ang', Math.round(x * 360) + 'deg');
                card.classList.add('tilting');
            });
        };
        for (const id of ['grid', 'saved']) {
            const el = $(id);
            el.addEventListener('pointermove', move);
            el.addEventListener('pointerleave', () => { reset(active); active = null; });
        }
    }
})();
