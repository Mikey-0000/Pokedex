'use strict';
/* ==========================================================================
   Profile pop-up: Pokédex entry, cry, shiny, animated base stats, evolution
   chain, prev/next navigation (buttons, arrow keys, swipe) and deep links
   (#pokemon-25). Data comes from PokéAPI and is cached for the session.
   ========================================================================== */
(function () {
    const { $, pad, esc, art, data, fetchJSON, cache, toast } = window.Dex;
    const dlg = $('profile');
    const box = $('details');
    const API = 'https://pokeapi.co/api/v2/';
    const STAT_LABEL = { hp: 'HP', attack: 'ATK', defense: 'DEF', 'special-attack': 'SP.ATK', 'special-defense': 'SP.DEF', speed: 'SPD' };
    const VERSION_ORDER = ['red', 'blue', 'yellow', 'gold', 'silver', 'crystal'];

    cache.species = new Map();
    cache.evolution = new Map();

    /* de-duplicated, cached requests (a failed request is not cached) */
    function memo(map, key, url) {
        if (!map.has(key)) {
            const promise = fetchJSON(url).catch(err => { map.delete(key); throw err; });
            map.set(key, promise);
        }
        return map.get(key);
    }
    const getPokemon = id => memo(cache.pokemon, id, `${API}pokemon/${id}`);
    window.Dex.getPokemon = getPokemon;
    const getSpecies = id => memo(cache.species, id, `${API}pokemon-species/${id}`);

    let current = 0;
    let shiny = false;
    let anim = false;
    const ANIM = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/';
    const portraitSrc = () => (anim ? `${ANIM}${shiny ? 'shiny/' : ''}${current}.gif` : art(current, shiny));
    const live = id => current === id && dlg.open;

    /* ---------- skeleton (renders instantly, data fills in) ---------- */
    function skeleton(p) {
        const on = window.Dex.favs.has(p.id);
        return `
        <div class="pf" style="--tc:${TYPE_COLORS[p.types[0]]};--tc2:${TYPE_COLORS[p.types[1] || p.types[0]]}">
            <div class="pf-top">
                <button class="pf-nav" data-nav="-1" aria-label="Previous Pokémon">◀</button>
                <p class="pf-no">NO. ${pad(p.id)}${p.legendary ? ' ✦ LEGENDARY' : ''}</p>
                <button class="pf-nav" data-nav="1" aria-label="Next Pokémon">▶</button>
            </div>
            <div class="pf-stage"><img id="portrait" width="475" height="475" crossorigin="anonymous" src="${art(p.id)}" alt="${esc(p.name)}"></div>
            <h2 class="pf-name"><span>${p.jp}</span> / ${esc(p.name)}</h2><p class="pf-local" id="pf-local"></p>
            <p class="pf-genus" id="pf-genus">&nbsp;</p>
            <div class="tags">${p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join('')}</div>
            <div class="pf-actions">
                <button type="button" data-act="shiny" aria-pressed="false">✦ SHINY / 色違い</button>
                <button type="button" data-act="anim" aria-pressed="false" title="Animated retro sprite">▶ ANIMATE</button>
                <button type="button" data-act="cry">♪ CRY</button>
                <button type="button" data-wish="${p.id}" aria-pressed="false" title="Wishlist: eggs and wild Pokémon favour it">${window.Dex.wish ? window.Dex.wish.label(p.id) : '☆ WISH'}</button>
                <button type="button" data-compare="${p.id}">⚔ COMPARE</button>
                <button type="button" data-map="${p.id}" title="See where it lives on the Kanto map">◎ WHERE TO FIND</button>
                <button type="button" data-share="${p.id}" title="Download a trading card image">⬇ SAVE CARD</button>
                <button type="button" class="pf-party${window.Dex.party?.has(p.id) ? ' on' : ''}" data-party="${p.id}">${window.Dex.party ? window.Dex.party.label(p.id) : '+ PARTY'}</button>
                <button class="ball ${on ? 'active' : ''}" data-save="${p.id}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(p.name)} ${on ? 'from' : 'to'} favourites" title="Favourite"></button>
            </div>
            <p class="pf-flavor" id="pf-flavor">Loading Pokédex entry…</p>
            <div class="pf-lang"><label>LANGUAGE <select id="pf-langsel" aria-label="Pokédex language">${LANGS.map(l => `<option value="${l[0]}"${l[0] === lang ? ' selected' : ''}>${l[1]}</option>`).join('')}</select></label><small id="pf-langnote" role="status"></small></div>
            <div id="pf-meta"></div>
            <h3 class="pf-h">BASE STATS / 種族値</h3>
            <div id="pf-stats"><p class="pf-wait">Loading statistics…</p></div>
            <h3 class="pf-h">MOVES — RED / BLUE / わざ</h3>
            <ul id="pf-moves" class="pf-moves"><li class="pf-wait">Loading moves…</li></ul>
            <h3 class="pf-h">EVOLUTION / 進化</h3>
            <div id="pf-evo"><p class="pf-wait">Loading evolution chain…</p></div>
        </div>`;
    }

    /* ---------- fill-in sections ---------- */
    function paintStats(d) {
        const total = d.stats.reduce((sum, s) => sum + s.base_stat, 0);
        $('pf-meta').innerHTML =
            `<ul class="pf-facts"><li><b>HEIGHT</b> ${(d.height / 10).toFixed(1)} m</li><li><b>WEIGHT</b> ${(d.weight / 10).toFixed(1)} kg</li>` +
            `<li><b>ABILITIES</b> ${d.abilities.map(a => `<button type="button" class="ability lk" data-ability="${esc(a.ability.name)}">${esc(a.ability.name.replace(/-/g, ' '))}${a.is_hidden ? ' ✦' : ''}</button>`).join(', ')}</li></ul>`;
        $('pf-stats').innerHTML = radar(d) + '<div class="pf-bars" hidden>' + d.stats.map(s => {
            const v = s.base_stat;
            const label = STAT_LABEL[s.stat.name] || s.stat.name;
            const pct = Math.min(100, (v / 180) * 100).toFixed(1);
            const hue = Math.round(Math.min(v, 150) / 150 * 120);
            return `<div class="stat"><span>${label}</span><div class="bar" role="img" aria-label="${label} ${v}"><i style="--w:${pct}%;--h:${hue}"></i></div><span>${v}</span></div>`;
        }).join('') + '</div>' + `<div class="stat total"><span>TOTAL</span><b>${total}</b></div>` +
            `<div class="pf-view"><button type="button" data-view="radar" aria-pressed="true">RADAR</button><button type="button" data-view="bars" aria-pressed="false">BARS</button></div>`;
        requestAnimationFrame(() => requestAnimationFrame(() => { const r = $('pf-stats').querySelector('.radar'); if (r) r.classList.add('go'); }));
    }

    /* hexagonal stat chart: HP at the top, then clockwise ATK, DEF, SPD, SP.DEF, SP.ATK */
    function radar(d) {
        const by = Object.fromEntries(d.stats.map(s => [s.stat.name, s.base_stat]));
        const axes = [['hp', 'HP'], ['attack', 'ATK'], ['defense', 'DEF'], ['speed', 'SPD'], ['special-defense', 'SP.DEF'], ['special-attack', 'SP.ATK']];
        const C = 130, R = 88, max = 180;
        const pt = (k, f) => { const a = -Math.PI / 2 + (k * Math.PI) / 3; return [C + Math.cos(a) * R * f, C + Math.sin(a) * R * f]; };
        const poly = f => axes.map((_, k) => pt(k, f).join(',')).join(' ');
        const rings = [0.25, 0.5, 0.75, 1].map(f => `<polygon class="rd-ring" points="${poly(f)}"/>`).join('');
        const spokes = axes.map((_, k) => { const [x, y] = pt(k, 1); return `<line class="rd-spoke" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/>`; }).join('');
        const shape = axes.map(([key], k) => pt(k, Math.min(1, (by[key] || 0) / max)).join(',')).join(' ');
        const dots = axes.map(([key], k) => { const [x, y] = pt(k, Math.min(1, (by[key] || 0) / max)); return `<circle class="rd-dot" cx="${x}" cy="${y}" r="3.5"/>`; }).join('');
        const labels = axes.map(([key, name], k) => { const [x, y] = pt(k, 1.27); return `<text class="rd-lbl" x="${x}" y="${y - 3}" text-anchor="middle">${name}</text><text class="rd-val" x="${x}" y="${y + 10}" text-anchor="middle">${by[key] || 0}</text>`; }).join('');
        const sum = axes.map(([key, name]) => `${name} ${by[key] || 0}`).join(', ');
        return `<svg class="radar" viewBox="0 0 260 260" role="img" aria-label="Base stats: ${sum}"><g>${rings}${spokes}</g><g class="rd-shape"><polygon class="rd-fill" points="${shape}"/>${dots}</g>${labels}</svg>`;
    }

    function paintMoves(d) {
        const moves = d.moves.map(m => {
            const v = m.version_group_details.find(x => x.version_group.name === 'red-blue' && x.move_learn_method.name === 'level-up');
            return v ? { slug: m.move.name, name: m.move.name.replace(/-/g, ' '), lv: v.level_learned_at } : null;
        }).filter(Boolean).sort((a, b) => a.lv - b.lv || a.name.localeCompare(b.name));
        $('pf-moves').innerHTML = moves.length
            ? moves.slice(0, 14).map(m => `<li><b>LV ${m.lv || '—'}</b> <button type="button" class="lk" data-move="${esc(m.slug)}">${esc(m.name)}</button></li>`).join('')
            : '<li class="pf-wait">No level-up moves recorded.</li>';
    }

    const LANGS = [['en', 'English'], ['ja', '日本語'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español'], ['it', 'Italiano'], ['ko', '한국어'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文']];
    window.Dex.LANGS = LANGS;
    let lang = window.Dex.store.get('archive-lang', 'en');
    if (!LANGS.some(l => l[0] === lang)) lang = 'en';
    window.Dex.lang = () => lang;
    let text = { flavor: {}, genus: {}, name: {} };
    function showText() {
        const f = $('pf-flavor');
        const have = text.flavor[lang];
        f.textContent = have || (text.flavor.en ? `${text.flavor.en}` : 'No entry recorded.');
        f.lang = have ? lang : 'en';
        $('pf-genus').textContent = text.genus[lang] || text.genus.en || '';
        const n = $('pf-local');
        if (n) { const nm = text.name[lang]; n.textContent = lang !== 'en' && nm ? nm : ''; n.lang = lang; }
        const sel = $('pf-langsel');
        if (sel) { sel.value = lang; $('pf-langnote').textContent = lang !== 'en' && !have ? 'No entry in this language for this Pokémon — showing English.' : ''; }
    }
    const clean = t => t.replace(/[\n\f\r]+/g, ' ');
    function paintSpecies(s) {
        const entries = s.flavor_text_entries.filter(f => f.language.name === 'en');
        entries.sort((a, b) => {
            const ia = VERSION_ORDER.indexOf(a.version.name), ib = VERSION_ORDER.indexOf(b.version.name);
            return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        });
        const pickLang = (arr, c) => arr.find(x => x.language.name === c) || (c === 'ja' ? arr.find(x => x.language.name === 'ja-Hrkt') : null);
        text = { flavor: {}, genus: {}, name: {} };
        for (const [c] of LANGS) {
            const fe = c === 'en' ? entries[0] : pickLang(s.flavor_text_entries, c);
            if (fe) text.flavor[c] = c === 'en' ? clean(fe.flavor_text) : fe.flavor_text.replace(/[\n\f\r\u3000]+/g, c === 'ja' || c.startsWith('zh') ? '' : ' ');
            const g = pickLang(s.genera, c); if (g) text.genus[c] = g.genus;
            const n = pickLang(s.names, c); if (n) text.name[c] = n.name;
        }
        showText();
    }

    const idOf = url => +url.match(/\/pokemon-species\/(\d+)\//)[1];
    const nice = s => String(s).replace(/-/g, ' ');
    function evoReq(list) {
        const d = list && list[0]; if (!d) return '';
        const bits = [];
        if (d.min_level) bits.push(`Lv ${d.min_level}`);
        if (d.item) bits.push(nice(d.item.name));
        if (d.trigger?.name === 'trade') bits.push(d.held_item ? `trade holding ${nice(d.held_item.name)}` : 'trade');
        else if (d.held_item) bits.push(`holding ${nice(d.held_item.name)}`);
        if (d.min_happiness) bits.push('high friendship');
        if (d.min_affection) bits.push('high affection');
        if (d.known_move) bits.push(`knows ${nice(d.known_move.name)}`);
        if (d.known_move_type) bits.push(`knows a ${d.known_move_type.name} move`);
        if (d.location) bits.push(`at ${nice(d.location.name)}`);
        if (d.time_of_day) bits.push(d.time_of_day);
        if (d.gender) bits.push(d.gender === 1 ? 'female' : 'male');
        if (d.trigger?.name === 'use-item' && !d.item) bits.push('use item');
        if (d.trigger?.name === 'shed') bits.push('empty slot + Poké Ball');
        return bits.join(' · ') || (d.trigger ? nice(d.trigger.name) : '');
    }
    const tree = n => ({ id: idOf(n.species.url), slug: n.species.name, req: evoReq(n.evolution_details), kids: n.evolves_to.map(tree) });
    const evoHTML = (n, here) =>
        `<div class="evo-node"><button type="button" class="evo-btn${n.id === here ? ' here' : ''}" data-goto="${n.id}" aria-label="View ${esc(window.Dex.mon(n.id, n.slug).name)}">` +
        `<img loading="lazy" width="64" height="64" crossorigin="anonymous" src="${art(n.id)}" alt=""><span>${esc(window.Dex.mon(n.id, n.slug).name)}</span></button>` +
        (n.kids.length ? `<span class="evo-arrow" aria-hidden="true">›</span><div class="evo-kids">${n.kids.map(k => `<div class="evo-step">${k.req ? `<small class="evo-req">${esc(k.req)}</small>` : ''}${evoHTML(k, here)}</div>`).join('')}</div>` : '') +
        `</div>`;

    async function paintEvolution(id, species) {
        const url = species.evolution_chain.url;
        const chain = await memo(cache.evolution, url, url);
        if (!live(id)) return;
        const root = tree(chain.chain);
        $('pf-evo').innerHTML = root.kids.length
            ? `<div class="evo">${evoHTML(root, id)}</div>`
            : '<p class="pf-wait">This Pokémon does not evolve.</p>';
    }

    async function load(id) {
        const [pk, sp] = await Promise.allSettled([getPokemon(id), getSpecies(id)]);
        if (!live(id)) return;
        if (pk.status === 'fulfilled') { paintStats(pk.value); paintMoves(pk.value); }
        else { $('pf-stats').innerHTML = '<p class="pf-wait">Statistics unavailable. Check your internet connection.</p>'; $('pf-moves').innerHTML = '<li class="pf-wait">Moves unavailable.</li>'; }
        if (sp.status === 'fulfilled') {
            paintSpecies(sp.value);
            paintEvolution(id, sp.value).catch(() => { if (live(id)) $('pf-evo').innerHTML = '<p class="pf-wait">Evolution data unavailable.</p>'; });
        } else {
            $('pf-flavor').textContent = 'Pokédex entry unavailable offline.';
            $('pf-evo').innerHTML = '<p class="pf-wait">Evolution data unavailable.</p>';
        }
    }

    /* ---------- open / navigate ---------- */
    function open(id) {
        current = id;
        window.Dex.living?.see(id);
        document.dispatchEvent(new CustomEvent('dex:open', { detail: { id } }));
        shiny = false;
        anim = false;
        lang = 'en';
        text = { flavor: {}, genus: {}, name: {} };
        box.innerHTML = skeleton(window.Dex.mon(id));
        if (!dlg.open) {
            dlg.showModal();
            document.documentElement.classList.add('locked');
        }
        dlg.scrollTop = 0;
        history.replaceState(null, '', `#pokemon-${id}`);
        if (window.Dex.sound?.on) window.Dex.sound.cry(id, true);
        // warm the neighbours so ◀ ▶ feel instant
        [window.Dex.step(id, -1), window.Dex.step(id, 1)].forEach(k => getPokemon(k).catch(() => {}));
        load(id);
    }
    window.Dex.openProfile = open;

    /* holographic tilt on the portrait */
    if (matchMedia('(hover: hover) and (pointer: fine)').matches && !window.Dex.reduceMotion) {
        box.addEventListener('pointermove', e => {
            const st = e.target.closest && e.target.closest('.pf-stage');
            if (!st) return;
            const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            st.style.setProperty('--ry', ((x - 0.5) * 22).toFixed(1) + 'deg');
            st.style.setProperty('--rx', ((0.5 - y) * 22).toFixed(1) + 'deg');
            st.style.setProperty('--mx', (x * 100).toFixed(0) + '%');
            st.style.setProperty('--my', (y * 100).toFixed(0) + '%');
            st.classList.add('tilt');
        });
        box.addEventListener('pointerout', e => { const st = e.target.closest && e.target.closest('.pf-stage'); if (st && !st.contains(e.relatedTarget)) { st.classList.remove('tilt'); st.style.removeProperty('--rx'); st.style.removeProperty('--ry'); } });
    }

    box.addEventListener('click', e => {
        const view = e.target.closest('[data-view]');
        if (view) {
            const bars = view.dataset.view === 'bars';
            $('pf-stats').querySelector('.radar').hidden = bars;
            $('pf-stats').querySelector('.pf-bars').hidden = !bars;
            $('pf-stats').querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b === view));
            return;
        }
        const nav = e.target.closest('[data-nav]');
        const go = e.target.closest('[data-goto]');
        const act = e.target.closest('[data-act]');
        if (nav) open(window.Dex.step(current, +nav.dataset.nav));
        else if (go) open(+go.dataset.goto);
        else if (act && act.dataset.act === 'shiny') {
            shiny = !shiny;
            $('portrait').src = portraitSrc();
            act.setAttribute('aria-pressed', shiny);
            act.classList.toggle('on', shiny);
            $('portrait').parentElement.classList.toggle('shiny', shiny);
            if (shiny) { window.Dex.sound?.play('ok'); toast('✦ Shiny colours!'); document.dispatchEvent(new CustomEvent('dex:shiny')); }
        } else if (act && act.dataset.act === 'cry') window.Dex.sound.cry(current);
        else if (act && act.dataset.act === 'anim') {
            anim = !anim;
            const img = $('portrait');
            img.onerror = () => { if (anim) { anim = false; img.onerror = null; img.src = portraitSrc(); act.setAttribute('aria-pressed', false); act.classList.remove('on'); toast('No animated sprite for this one.'); } };
            img.src = portraitSrc();
            img.classList.toggle('pixel', anim);
            act.setAttribute('aria-pressed', anim);
            act.classList.toggle('on', anim);
        }
    });

    box.addEventListener('change', e => {
        if (e.target.id !== 'pf-langsel') return;
        lang = e.target.value; window.Dex.store.set('archive-lang', lang); showText();
        document.dispatchEvent(new CustomEvent('dex:lang', { detail: { lang } }));
    });

    document.addEventListener('dex:lang', e => { if (e.detail.lang !== lang) { lang = e.detail.lang; if (dlg.open && $('pf-flavor')) showText(); } });

    document.addEventListener('keydown', e => {
        if (!dlg.open || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowLeft') open(window.Dex.step(current, -1));
        else if (e.key === 'ArrowRight') open(window.Dex.step(current, 1));
    });

    /* swipe left / right on touch screens */
    let startX = null;
    dlg.addEventListener('pointerdown', e => { startX = e.pointerType === 'touch' ? e.clientX : null; });
    dlg.addEventListener('pointerup', e => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 70) open(window.Dex.step(current, dx < 0 ? 1 : -1));
    });

    /* close on backdrop click, restore the page state */
    dlg.addEventListener('click', e => {
        if (e.target !== dlg) return;
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
    dlg.addEventListener('close', () => {
        document.documentElement.classList.remove('locked');
        history.replaceState(null, '', location.pathname + location.search + '#pokedex');
    });

    /* deep link: index.html#pokemon-25 */
    const m = location.hash.match(/^#pokemon-(\d{1,3})$/);
    if (m && window.Dex.all.has(+m[1])) open(+m[1]);
})();
