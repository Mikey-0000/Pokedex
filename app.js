'use strict';
/* ==========================================================================
   ポケモン図鑑 — core application
   Cards are built once and re-used (filter/sort only re-attach nodes), search is
   debounced, API responses are cached and favourites update in place.
   ========================================================================== */

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(3, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ART_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
const art = (id, shiny = false) => `${ART_BASE}${shiny ? 'shiny/' : ''}${id}.png`;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
    get(key, fallback) {
        try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
    }
};

/* ---------- shared state (other modules hang off window.Dex) ---------- */
const state = { q: '', type: '', sort: 'num' };
const favs = new Set((() => { const f = store.get('archive-favs', []); return Array.isArray(f) ? f.filter(Number.isInteger) : []; })());
/* `view` is the generation currently on screen (mutated in place so every module keeps the same array);
   `ALL` holds every Pokémon the app knows about, keyed by national Pokédex number. */
const view = DATA.slice();
const ALL = new Map(DATA.map(p => [p.id, p]));
const Dex = window.Dex = { $, pad, esc, art, store, state, favs, data: view, all: ALL, reduceMotion };

const SPECIAL_NAMES = { 'nidoran-f': 'Nidoran♀', 'nidoran-m': 'Nidoran♂', 'mr-mime': 'Mr. Mime', 'mime-jr': 'Mime Jr.', 'mr-rime': 'Mr. Rime', farfetchd: 'Farfetch’d', sirfetchd: 'Sirfetch’d', 'ho-oh': 'Ho-Oh', 'porygon-z': 'Porygon-Z', 'type-null': 'Type: Null', 'jangmo-o': 'Jangmo-o', 'hakamo-o': 'Hakamo-o', 'kommo-o': 'Kommo-o', flabebe: 'Flabébé', 'tapu-koko': 'Tapu Koko', 'tapu-lele': 'Tapu Lele', 'tapu-bulu': 'Tapu Bulu', 'tapu-fini': 'Tapu Fini' };
Dex.fmtName = slug => SPECIAL_NAMES[slug] || slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
/** look a Pokémon up by national number; unknown ones get a safe placeholder */
Dex.mon = (id, slug) => ALL.get(id) || { id, name: slug ? Dex.fmtName(slug) : `#${id}`, jp: '', types: ['normal'], legendary: false, placeholder: true };
/** previous / next Pokémon number across everything loaded, wrapping around */
Dex.step = (id, dir) => {
    const ids = [...ALL.keys()].sort((a, b) => a - b);
    const i = ids.indexOf(id);
    return i < 0 ? ids[0] : ids[(i + dir + ids.length) % ids.length];
};
Dex.sortedAll = () => [...ALL.values()].sort((a, b) => a.id - b.id);

/* generations 2–9 are downloaded once from PokéAPI (see generations.js) and cached in the browser */
Dex.installDex = function installDex(db, jpCache) {
    for (const [id, slug] of Object.entries(db.names)) {
        const n = +id;
        if (n <= 151 || ALL.has(n)) continue;
        const j = (jpCache || {})[n] || [];
        ALL.set(n, { id: n, name: Dex.fmtName(slug), jp: j[0] || '', types: db.types[n] || ['normal'], legendary: !!j[1] });
    }
};
(function () {
    const db = store.get('archive-dex-v1', null);
    if (db && db.names && db.types) Dex.installDex(db, store.get('archive-jp', {}));
})();

/* ---------- toast ---------- */
let toastTimer;
Dex.toast = function toast(message, ms = 2600) {
    let el = $('toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'toast';
        el.setAttribute('role', 'status');
        document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
};

/* ---------- cards ---------- */
function ballButton(p, on) {
    return `<button class="ball ${on ? 'active' : ''}" data-save="${p.id}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(p.name)} ${on ? 'from' : 'to'} favourites" title="Favourite">★</button>`;
}

function makeCard(p) {
    const el = document.createElement('article');
    el.className = 'card';
    el.dataset.id = p.id;
    if (p.legendary) el.dataset.rarity = 'legendary';
    el.style.setProperty('--tc', TYPE_COLORS[p.types[0]]);
    el.style.setProperty('--tc2', TYPE_COLORS[p.types[1] || p.types[0]]);
    el.innerHTML =
        `<p class="no">NO. ${pad(p.id)}</p>` +
        ballButton(p, favs.has(p.id)) +
        `<button class="open" data-open="${p.id}" aria-label="Open ${esc(p.name)} profile">` +
        `<span class="art-wrap"><img class="art" loading="lazy" decoding="async" crossorigin="anonymous" width="475" height="475" src="${art(p.id)}" alt="${esc(p.name)}"></span>` +
        `<span class="jp">${p.jp || '···'}</span><span class="en">${p.name.toUpperCase()}</span>` +
        `<span class="tags">${p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join('')}</span>` +
        `</button>`;
    return el;
}

const cards = new Map();
Dex.cards = cards;
Dex.card = p => { let c = cards.get(p.id); if (!c) { c = makeCard(p); cards.set(p.id, c); } return c; };
Dex.makeCard = makeCard;

/* ---------- filtering & sorting ---------- */
const sorters = {
    num: (a, b) => a.id - b.id,
    numDesc: (a, b) => b.id - a.id,
    name: (a, b) => a.name.localeCompare(b.name),
    kana: (a, b) => a.jp.localeCompare(b.jp, 'ja')
};

function matches(p, q, type) {
    if (type && !p.types.includes(type)) return false;
    if (state.stat && state.stat.k) {
        const v = Dex.stats?.value(p.id, state.stat.k);
        if (v == null || v < state.stat.min || v > state.stat.max) return false;
    }
    if (!q) return true;
    if (/^\d+$/.test(q)) return pad(p.id).includes(q);
    return p.name.toLowerCase().includes(q) || p.jp.includes(q) || p.types.some(t => t.includes(q));
}

function render() {
    const q = state.q.trim().toLowerCase().replace(/^(#|no\.?\s*)/, '');
    const list = view.filter(p => matches(p, q, state.type)).sort(sorters[state.sort] || sorters.num);
    Dex.lastList = list;
    const grid = $('grid');
    if (list.length) grid.replaceChildren(...list.map(Dex.card));
    else grid.innerHTML = '<p class="empty">No Pokémon found — try “pika”, “fire” or “025”.</p>';
    $('status').textContent = `DISPLAYING ${list.length} / ${view.length}`;
    document.dispatchEvent(new CustomEvent('dex:render', { detail: { count: list.length } }));
}
Dex.render = render;

const favOrder = () => { const o = store.get('archive-favorder', []); return Array.isArray(o) ? o : []; };
const favSorters = {
    num: (a, b) => a.id - b.id,
    name: (a, b) => a.name.localeCompare(b.name),
    type: (a, b) => a.types[0].localeCompare(b.types[0]) || a.id - b.id,
    gen: (a, b) => Dex.genOf(a.id) - Dex.genOf(b.id) || a.id - b.id
};
function renderFavs() {
    let list = Dex.sortedAll().filter(p => favs.has(p.id));
    const mode = store.get('archive-favsort', 'custom');
    if (mode === 'custom') { const o = favOrder(); const pos = id => { const i = o.indexOf(id); return i < 0 ? 1e6 + id : i; }; list.sort((x, y) => pos(x.id) - pos(y.id)); }
    else list.sort(favSorters[mode] || favSorters.num);
    Dex.favList = list.map(p => p.id);
    const saved = $('saved');
    if (list.length) saved.replaceChildren(...list.map(p => { const c = makeCard(p); c.draggable = mode === 'custom'; c.dataset.fav = p.id; if (mode === 'custom') c.insertAdjacentHTML('beforeend', `<span class="mv-fav"><button type="button" data-fmove="-1" aria-label="Move ${esc(p.name)} earlier">◀</button><button type="button" data-fmove="1" aria-label="Move ${esc(p.name)} later">▶</button></span>`); return c; }));
    else saved.innerHTML = '<p class="empty">No favourites yet — tap ★ on any Pokémon to catch it here.</p>';
    const count = $('fav-count');
    if (count) count.textContent = `${list.length} CAUGHT`;
}
Dex.renderFavs = renderFavs;
Dex.genOf = id => id <= 151 ? 1 : id <= 251 ? 2 : id <= 386 ? 3 : id <= 493 ? 4 : id <= 649 ? 5 : id <= 721 ? 6 : id <= 809 ? 7 : id <= 905 ? 8 : 9;
{
    const saved = $('saved');
    const saveOrder = ids => { store.set('archive-favorder', ids); renderFavs(); };
    saved.addEventListener('click', e => {
        const b = e.target.closest('[data-fmove]'); if (!b) return;
        e.stopPropagation();
        const id = +b.closest('[data-fav]').dataset.fav, ids = [...Dex.favList], i = ids.indexOf(id), j = i + +b.dataset.fmove;
        if (j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]]; saveOrder(ids);
        saved.querySelector(`[data-fav="${id}"] [data-fmove="${b.dataset.fmove}"]`)?.focus();
    }, true);
    let dragId = 0;
    saved.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-fav]'); if (c) { dragId = +c.dataset.fav; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragId)); c.classList.add('dragging'); } });
    saved.addEventListener('dragend', e => e.target.closest?.('[data-fav]')?.classList.remove('dragging'));
    saved.addEventListener('dragover', e => { if (dragId) e.preventDefault(); });
    saved.addEventListener('drop', e => {
        const t = e.target.closest('[data-fav]'); if (!t || !dragId) return; e.preventDefault();
        const ids = Dex.favList.filter(x => x !== dragId), at = ids.indexOf(+t.dataset.fav);
        ids.splice(at, 0, dragId); dragId = 0; saveOrder(ids);
    });
}

Dex.toggleFav = function toggleFav(id) {
    const on = !favs.has(id);
    on ? favs.add(id) : favs.delete(id);
    store.set('archive-favs', [...favs]);
    const p = Dex.mon(id);
    document.querySelectorAll(`[data-save="${id}"]`).forEach(b => {
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${p.name} ${on ? 'from' : 'to'} favourites`);
    });
    renderFavs();
    document.dispatchEvent(new CustomEvent('dex:fav', { detail: { id, on } }));
    return on;
};

/* ---------- shared API helpers (the profile pop-up lives in profile.js) ---------- */
const cache = { pokemon: new Map() };
Dex.cache = cache;

Dex.fetchJSON = async function fetchJSON(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
};

/* ---------- events ---------- */
document.addEventListener('click', e => {
    const save = e.target.closest('[data-save]');
    const open = e.target.closest('[data-open]');
    if (save) Dex.toggleFav(+save.dataset.save);
    else if (open) Dex.openProfile(+open.dataset.open);
});

$('close').onclick = () => $('profile').close();

let searchTimer;
$('search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.q = e.target.value; render(); }, 90);
});

render();
renderFavs();

/* ---------- day / night theme ---------- */
(function theme() {
    const btn = $('theme');
    const apply = t => {
        document.documentElement.dataset.theme = t;
        btn.textContent = t === 'night' ? '☀ DAY' : '☾ NIGHT';
        btn.setAttribute('aria-pressed', t === 'night');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'night' ? '#0a0c12' : '#b62930');
    };
    apply(document.documentElement.dataset.theme);
    btn.addEventListener('click', () => {
        const t = document.documentElement.dataset.theme === 'night' ? 'day' : 'night';
        try { localStorage.setItem('archive-theme', t); } catch { /* ignore */ }
        apply(t);
    });
})();

/* ---------- navigation: grouped links + a sub-menu that follows the section in view ---------- */
(function navSpy() {
    const main = [...document.querySelectorAll('nav a[data-group]')];
    const sub = $('subnav');
    const sections = [...document.querySelectorAll('main > section[data-group]')];
    let group = '';

    function measure() {
        const nav = document.querySelector('nav');
        document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
        document.documentElement.style.setProperty('--sub-h', (sub.hidden ? 0 : sub.offsetHeight) + 'px');
    }
    function setActive(sec) {
        const g = sec.dataset.group;
        if (g !== group) {
            group = g;
            main.forEach(a => a.classList.toggle('active', a.dataset.group === g));
            const mates = sections.filter(s => s.dataset.group === g);
            sub.hidden = mates.length < 2;
            sub.innerHTML = mates.map(s => `<a href="#${s.id}" data-sec="${s.id}">${s.dataset.label}</a>`).join('');
            measure();
        }
        sub.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.sec === sec.id));
    }
    const io = new IntersectionObserver(entries => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target);
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach(s => io.observe(s));
    addEventListener('resize', measure);
    measure();
})();

/* ---------- offline support ---------- */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(reg => {
        Dex.swReg = reg;
        const ask = () => {
            Dex.toast('✨ New version ready — tap to reload', 60000);
            const t = document.getElementById('toast');
            if (t) { t.style.cursor = 'pointer'; t.onclick = () => location.reload(); }
        };
        reg.addEventListener('updatefound', () => {
            const w = reg.installing;
            if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(); });
        });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => { /* optional */ }));
}
