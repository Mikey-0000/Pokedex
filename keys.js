'use strict';
/* Keyboard shortcuts: arrows move through the Pokédex grid, "g" then a letter jumps to a section, "?" shows the list. */
(function () {
    const { $, toast } = window.Dex;
    const GO = { h: 'home', p: 'pokedex', f: 'favourites', t: 'team', l: 'living', b: 'battle', c: 'catch', q: 'quiz', k: 'contest', y: 'types', m: 'moves', r: 'trainer', a: 'about' };
    const typing = e => /^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable;
    let armed = 0;

    document.addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || typing(e) || document.querySelector('dialog[open]')) return;
        const grid = $('grid');
        if (grid && grid.contains(e.target) && e.key.startsWith('Arrow')) {
            const cards = [...grid.querySelectorAll('.open')];
            const i = cards.indexOf(e.target.closest('.open') || e.target);
            if (i < 0) return;
            let n = i;
            if (e.key === 'ArrowRight') n = i + 1;
            else if (e.key === 'ArrowLeft') n = i - 1;
            else {
                const r = cards[i].getBoundingClientRect(), dir = e.key === 'ArrowDown' ? 1 : -1;
                const cand = cards.filter(c => { const b = c.getBoundingClientRect(); return dir > 0 ? b.top > r.bottom - 4 : b.bottom < r.top + 4; });
                const pick = (dir > 0 ? cand : cand.reverse()).sort((a, b) => Math.abs(a.getBoundingClientRect().left - r.left) - Math.abs(b.getBoundingClientRect().left - r.left) || (dir > 0 ? a.getBoundingClientRect().top - b.getBoundingClientRect().top : b.getBoundingClientRect().top - a.getBoundingClientRect().top))[0];
                n = pick ? cards.indexOf(pick) : i;
            }
            if (cards[n] && n !== i) { e.preventDefault(); cards[n].focus(); }
            return;
        }
        if (e.key === '?') { toast('Shortcuts: / search · g then h home, p pokédex, f favourites, t party, b battle, c catch, q quiz, k contest, r trainer · arrows move around the grid', 7000); return; }
        if (armed && Date.now() - armed < 1500 && GO[e.key.toLowerCase()]) {
            armed = 0; e.preventDefault(); location.hash = '#' + GO[e.key.toLowerCase()]; return;
        }
        armed = e.key === 'g' ? Date.now() : 0;
    });
})();
