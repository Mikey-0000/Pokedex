'use strict';
/* Story mode: a short Kanto adventure that strings the site together — starters, catching, gyms, the rival, eggs and the Elite Four. */
(function () {
    const { $, store, esc, art, toast } = window.Dex;
    const get = (k, d) => store.get(k, d);
    const box = () => (get('archive-box', []) || []).length;
    const st = () => Object.assign({ base: -1, starter: 0, done: false }, get('archive-story', {}) || {});
    const save = s => store.set('archive-story', s);
    const CH = [
        { t: 'A Strange New Journey', who: 'Prof. Oak', say: 'Welcome! The world of Pokémon awaits. Every trainer begins with a partner — choose wisely.', obj: 'Choose your starter Pokémon', go: null, prog: () => [st().starter ? 1 : 0, 1], starter: true },
        { t: 'Into the Tall Grass', who: 'Prof. Oak', say: 'Your partner is not enough on its own. Out in the grass you will meet wild Pokémon — catch three of them.', obj: 'Catch 3 new Pokémon', go: '#catch', prog: () => { const s = st(); return [Math.max(0, Math.min(3, box() - Math.max(0, s.base))), 3]; } },
        { t: 'The Pewter Challenge', who: 'Brock', say: 'I am Brock. My defence is as solid as the rock I train. Show me what you have learned!', obj: 'Beat Brock in Pewter City', go: '#battle', prog: () => [(get('archive-gyms', []) || []).includes('boulder') ? 1 : 0, 1] },
        { t: 'A Familiar Face', who: 'Rival Blue', say: 'Hey, it is you! Gramps gave me a starter too. Let us see whose is stronger.', obj: 'Beat your rival', go: '#battle', prog: () => [Math.min(1, get('archive-rival', 0) | 0), 1] },
        { t: 'Hatching Plans', who: 'Daycare Lady', say: 'This egg was found on Route 5. Come back each day, and play a little — it hatches faster when you are active.', obj: 'Hatch an egg', go: '#catch', prog: () => [Math.min(1, window.Dex.eggStats?.().hatched || 0), 1] },
        { t: 'Half the Badges', who: 'Lt. Surge', say: 'You have got guts, kid. Four badges means you are serious. Keep climbing!', obj: 'Earn 4 gym badges', go: '#battle', prog: () => [Math.min(4, (get('archive-gyms', []) || []).length), 4] },
        { t: 'Rematch', who: 'Rival Blue', say: 'I have been training day and night. This time I will not lose!', obj: 'Beat your rival three times', go: '#battle', prog: () => [Math.min(3, get('archive-rival', 0) | 0), 3] },
        { t: 'The Last Badge', who: 'Giovanni', say: 'So you came all this way. Prove you deserve the final badge.', obj: 'Earn all 8 gym badges', go: '#battle', prog: () => [Math.min(8, (get('archive-gyms', []) || []).length), 8] },
        { t: 'The Indigo Plateau', who: 'Lance', say: 'Only the strongest reach this far. Face the Elite Four, one after another.', obj: 'Beat all four of the Elite Four', go: '#battle', prog: () => [Math.min(4, get('archive-elite', 0) | 0), 4] },
        { t: 'Champion', who: 'Champion Blue', say: 'This is it — the final battle. Everything you have trained for comes down to now.', obj: 'Beat the Champion', go: '#battle', prog: () => [Math.min(1, Math.max(0, (get('archive-elite', 0) | 0) - 4)), 1] }
    ];
    function paint() {
        const s = st();
        if (s.base < 0) { s.base = box(); save(s); }
        const prog = CH.map(c => { const [a, b] = c.prog(); return { c, a, b, ok: a >= b }; });
        const idx = prog.findIndex(p => !p.ok);
        const doneN = prog.filter(p => p.ok).length;
        $('story-count').textContent = `${doneN} / ${CH.length}`;
        if (idx < 0 && !s.done) { s.done = true; save(s); window.Dex.addStars?.(3); toast('🏆 Story complete! +3 ⭐', 5000); window.Dex.sound?.force('ribbon'); }
        const past = prog.slice(0, idx < 0 ? CH.length : idx).map((p, i) => `<li class="ok"><b>✔ CH ${i + 1}</b> ${esc(p.c.t)}</li>`).join('');
        let now = '';
        if (idx >= 0) {
            const { c, a, b } = prog[idx];
            now = `<div class="story-now"><small>CHAPTER ${idx + 1} OF ${CH.length}</small><h3 class="lb-h">${esc(c.t.toUpperCase())}</h3><blockquote><b>${esc(c.who)}:</b> “${esc(c.say)}”</blockquote><p><b>OBJECTIVE:</b> ${esc(c.obj)} <span class="story-p">(${a} / ${b})</span></p>` +
                (c.starter ? `<div class="ct-opts">${[1, 4, 7].map(id => `<button type="button" class="btn-sm" data-starter="${id}"><img width="56" height="56" crossorigin="anonymous" src="${art(id)}" alt=""> ${esc(window.Dex.mon(id).name.toUpperCase())}</button>`).join('')}</div>` : (c.go ? `<a class="btn-sm" href="${c.go}">GO →</a>` : '')) + '</div>';
        } else now = '<div class="story-now"><h3 class="lb-h">🏆 THE END</h3><p>You are the Champion. Thanks for playing — the rest of the site is yours to explore!</p></div>';
        $('story-body').innerHTML = now + (past ? `<ul class="story-done">${past}</ul>` : '');
    }
    $('story-body').addEventListener('click', e => {
        const b = e.target.closest('[data-starter]'); if (!b) return;
        const id = +b.dataset.starter, s = st(); s.starter = id; s.base = box() + (get('archive-box', []).includes(id) ? 0 : 1); save(s);
        window.Dex.box?.add(id); if (window.Dex.party && !window.Dex.party.has(id)) window.Dex.party.toggle(id);
        toast(`${window.Dex.mon(id).name} joins your party!`); window.Dex.sound?.force('ok'); paint();
    });
    ['dex:catch', 'dex:gym', 'dex:rival', 'dex:elite', 'dex:hatch', 'dex:battle'].forEach(ev => document.addEventListener(ev, () => setTimeout(paint, 50)));
    paint();
})();
