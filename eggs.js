'use strict';
/* Eggs: one new egg per visiting day (up to 3 held). Each egg hatches after a few different days — or sooner when you finish daily challenges. */
(function () {
    const { $, store, data, art, esc, toast } = window.Dex;
    const anchor = $('box'); if (!anchor) return;
    const ymd = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const today = ymd(new Date());
    let st = store.get('archive-eggs', null) || { eggs: [], last: '', given: '', recent: [], total: 0, shinies: 0, warm: 0 };

    const panel = document.createElement('div'); panel.className = 'eggs'; panel.id = 'eggs'; panel.setAttribute('aria-label', 'Pokémon eggs');
    anchor.after(panel);

    st.total = st.total || 0; st.shinies = st.shinies || 0; st.warm = st.warm || 0;
    window.Dex.eggStats = () => ({ hatched: st.total, shinies: st.shinies });
    const save = () => store.set('archive-eggs', st);
    function hatch(egg) {
        window.Dex.box?.add(egg.id); st.total++; if (egg.shiny) st.shinies++;
        st.recent = [{ id: egg.id, shiny: egg.shiny }, ...st.recent].slice(0, 6);
        toast(`🥚 An egg hatched into ${window.Dex.mon(egg.id).name}${egg.shiny ? ' — and it is SHINY! ✨' : '!'}${egg.move ? ` It knows ${egg.move}, passed down by its parents.` : ''}`, 6000);
        window.Dex.sound?.force('hatch');
        document.dispatchEvent(new CustomEvent('dex:hatch', { detail: { shiny: egg.shiny } }));
        if (egg.shiny) document.dispatchEvent(new CustomEvent('dex:shiny'));
    }
    function advance(by) {
        const keep = [];
        for (const e of st.eggs) { e.left -= by; if (e.left <= 0) hatch(e); else keep.push(e); }
        st.eggs = keep;
    }
    const newEgg = () => { const pool = data.filter(p => !p.legendary); const p = window.Dex.wish?.pick(pool, 0.3) || pool[Math.floor(Math.random() * pool.length)]; return { id: p.id, left: 2 + Math.floor(Math.random() * 3), shiny: Math.random() < 1 / 64 }; };

    /* a new calendar day: eggs warm up by one day, and a new egg may arrive */
    if (st.last !== today) { if (st.last) advance(1); st.last = today; }
    if (st.given !== today && st.eggs.length < 3) { st.eggs.push(newEgg()); st.given = today; toast('🥚 You were given a Pokémon egg! Visit on different days to hatch it.', 4500); }
    save();

    function paint() {
        panel.innerHTML = `<h3 class="lb-h">POKÉMON EGGS (${st.eggs.length} / 3)</h3><p class="st-note">You get one egg per day. Each hatches after a few days of visiting; every 4 battles or catches also counts as a day. Finish all three daily challenges to speed one up. About 1 in 64 eggs is shiny!</p>` +
            `<div class="egg-row">${st.eggs.length ? st.eggs.map(e => `<div class="egg ${e.left <= 1 ? 'ready' : ''}"${e.parents ? ` title="From ${esc(e.parents)}${e.move ? ' · inherited ' + esc(e.move) : ''}"` : ''}><i aria-hidden="true">🥚</i><span>${e.left} DAY${e.left === 1 ? '' : 'S'}</span>${e.parents ? '<small>DAYCARE</small>' : ''}</div>`).join('') : '<p class="empty">No eggs right now — one arrives tomorrow.</p>'}</div>` +
            (st.recent.length ? `<div class="hatched"><b>HATCHED:</b> ${st.recent.map(r => `<img class="${r.shiny ? 'shiny' : ''}" loading="lazy" crossorigin="anonymous" src="${r.shiny ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${r.id}.png` : art(r.id)}" alt="${esc(window.Dex.mon(r.id).name)}${r.shiny ? ' (shiny)' : ''}" title="${esc(window.Dex.mon(r.id).name)}">`).join('')}</div>` : '');
    }
    window.Dex.eggWarm = n => { advance(n); save(); paint(); };
    window.Dex.eggAdd = egg => { if (st.eggs.length >= 3) return false; st.eggs.push(egg); save(); paint(); return true; };
    window.Dex.eggFull = () => st.eggs.length >= 3;
    paint();
    /* playing warms eggs too: every 4 battles or catches is a day's worth */
    const play = () => { if (!st.eggs.length) return; st.warm++; if (st.warm >= 4) { st.warm = 0; advance(1); toast('🥚 Your eggs are warm from all the action!'); } save(); paint(); };
    document.addEventListener('dex:battle', play);
    document.addEventListener('dex:catch', e => { if (!e.detail?.traded) play(); });
    document.addEventListener('dex:stars', () => { if (st.eggs.length) { advance(1); save(); paint(); toast('🥚 Your daily stars warmed your eggs!'); } });
})();
