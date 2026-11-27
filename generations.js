'use strict';
/* Region switcher: Kanto is built in; Johto → Paldea are downloaded once from PokéAPI and cached.
   Each region re-colours the whole site. Japanese names and legendary flags fill in lazily. */
(function () {
    const { $, store, state, data, all, toast, pad } = window.Dex;
    const GENS = [
        { n: 1, name: 'KANTO', jp: 'カントー', from: 1, to: 151, year: 1996, roman: 'I' },
        { n: 2, name: 'JOHTO', jp: 'ジョウト', from: 152, to: 251, year: 1999, roman: 'II' },
        { n: 3, name: 'HOENN', jp: 'ホウエン', from: 252, to: 386, year: 2002, roman: 'III' },
        { n: 4, name: 'SINNOH', jp: 'シンオウ', from: 387, to: 493, year: 2006, roman: 'IV' },
        { n: 5, name: 'UNOVA', jp: 'イッシュ', from: 494, to: 649, year: 2010, roman: 'V' },
        { n: 6, name: 'KALOS', jp: 'カロス', from: 650, to: 721, year: 2013, roman: 'VI' },
        { n: 7, name: 'ALOLA', jp: 'アローラ', from: 722, to: 809, year: 2016, roman: 'VII' },
        { n: 8, name: 'GALAR', jp: 'ガラル', from: 810, to: 905, year: 2019, roman: 'VIII' },
        { n: 9, name: 'PALDEA', jp: 'パルデア', from: 906, to: 1025, year: 2022, roman: 'IX' }
    ];
    const TYPES = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
    const API = 'https://pokeapi.co/api/v2/';
    const jpCache = store.get('archive-jp', {});
    const gens = $('gens'), note = $('gen-note');
    let gen = 1, dbPromise = null, token = 0;

    gens.innerHTML = GENS.map(g => `<button type="button" class="gen" data-gen="${g.n}" aria-pressed="${g.n === 1}" title="${g.name} · ${pad(g.from)}–${pad(g.to)}"><b>${g.roman}</b><span>${g.name}</span></button>`).join('');
    const paintButtons = () => gens.querySelectorAll('.gen').forEach(b => b.setAttribute('aria-pressed', +b.dataset.gen === gen));

    /* one-time download of every name + type (1 + 18 requests), then cached in localStorage */
    function ensureDb() {
        if (all.size >= 1025) return Promise.resolve();
        if (!dbPromise) {
            dbPromise = (async () => {
                const [list, ...typeData] = await Promise.all([window.Dex.fetchJSON(`${API}pokemon-species?limit=1025`), ...TYPES.map(t => window.Dex.fetchJSON(`${API}type/${t}`))]);
                const names = {}, types = {};
                list.results.forEach(r => { names[+r.url.match(/species\/(\d+)\//)[1]] = r.name; });
                typeData.forEach((d, i) => d.pokemon.forEach(({ slot, pokemon }) => {
                    const id = +pokemon.url.match(/pokemon\/(\d+)\//)[1];
                    if (id <= 1025) (types[id] = types[id] || [])[slot - 1] = TYPES[i];
                }));
                for (const id in types) types[id] = types[id].filter(Boolean);
                const db = { names, types };
                store.set('archive-dex-v1', db);
                window.Dex.installDex(db, jpCache);
            })().catch(err => { dbPromise = null; throw err; });
        }
        return dbPromise;
    }

    /* fetch Japanese names / legendary flags a few at a time, updating cards as they arrive */
    async function fillJp(list) {
        const mine = ++token;
        const todo = list.filter(p => !(p.id in jpCache));
        let i = 0;
        const worker = async () => {
            while (i < todo.length && mine === token) {
                const p = todo[i++];
                try {
                    const s = await window.Dex.fetchJSON(`${API}pokemon-species/${p.id}`);
                    const ja = (s.names.find(n => n.language.name === 'ja-Hrkt') || s.names.find(n => n.language.name === 'ja') || {}).name || '';
                    const leg = s.is_legendary || s.is_mythical;
                    jpCache[p.id] = [ja, leg ? 1 : 0];
                    p.jp = ja; p.legendary = !!leg;
                    document.querySelectorAll(`.card[data-id="${p.id}"]`).forEach(c => {
                        c.querySelector('.jp').textContent = ja || '···';
                        if (leg) c.dataset.rarity = 'legendary';
                    });
                } catch { /* try again next time */ }
            }
        };
        await Promise.all([worker(), worker(), worker(), worker()]);
        store.set('archive-jp', jpCache);
    }

    async function setGen(n) {
        const g = GENS[n - 1];
        if (n > 1 && all.size < 1025) {
            note.textContent = `Downloading the ${g.name} Pokédex… (first time only)`;
            gens.querySelectorAll('.gen').forEach(b => { b.disabled = true; });
            try { await ensureDb(); }
            catch {
                toast('Other regions need an internet connection the first time.');
                note.textContent = '';
                gens.querySelectorAll('.gen').forEach(b => { b.disabled = false; });
                return;
            }
            gens.querySelectorAll('.gen').forEach(b => { b.disabled = false; });
            note.textContent = '';
        }
        gen = n;
        store.set('archive-gen', n);
        const list = window.Dex.sortedAll().filter(p => p.id >= g.from && p.id <= g.to);
        data.splice(0, data.length, ...list);
        document.documentElement.dataset.gen = n;
        $('dex-title').textContent = n === 1 ? '全国ポケモン図鑑' : `${g.jp}図鑑`;
        $('dex-sub').textContent = `${g.name} POKÉDEX`;
        $('dex-range').textContent = `${pad(g.from)} — ${pad(g.to)}`;
        $('vol').textContent = `VOL. ${String(n).padStart(2, '0')} / ${g.name}`;
        $('brand-sub').textContent = `POKÉMON ARCHIVE — ${g.year}`;
        const color = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim();
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', document.documentElement.dataset.theme === 'night' ? '#0a0c12' : color);
        paintButtons();
        document.dispatchEvent(new CustomEvent('dex:gen', { detail: { gen: n } }));
        window.Dex.render();
        if (n > 1) { note.textContent = `${list.length} Pokémon · ${g.name} region`; fillJp(list); }
        if (n > 1) window.Dex.sound?.play('ok');
    }
    window.Dex.setGen = setGen;
    window.Dex.GENS = GENS;

    gens.addEventListener('click', e => { const b = e.target.closest('.gen'); if (b && +b.dataset.gen !== gen) setGen(+b.dataset.gen); });

    /* restore the last region if its data is already cached */
    const saved = store.get('archive-gen', 1) | 0;
    if (saved > 1 && saved <= 9 && all.size >= 1025) setGen(saved);
})();
