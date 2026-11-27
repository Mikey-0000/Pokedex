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
const Dex = window.Dex = { $, pad, esc, art, store, state, favs, data: DATA, reduceMotion };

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
        `<span class="jp">${p.jp}</span><span class="en">${p.name.toUpperCase()}</span>` +
        `<span class="tags">${p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join('')}</span>` +
        `</button>`;
    return el;
}

const cards = new Map(DATA.map(p => [p.id, makeCard(p)]));
Dex.cards = cards;

/* ---------- filtering & sorting ---------- */
const sorters = {
    num: (a, b) => a.id - b.id,
    numDesc: (a, b) => b.id - a.id,
    name: (a, b) => a.name.localeCompare(b.name),
    kana: (a, b) => a.jp.localeCompare(b.jp, 'ja')
};

function matches(p, q, type) {
    if (type && !p.types.includes(type)) return false;
    if (!q) return true;
    if (/^\d+$/.test(q)) return pad(p.id).includes(q);
    return p.name.toLowerCase().includes(q) || p.jp.includes(q) || p.types.some(t => t.includes(q));
}

function render() {
    const q = state.q.trim().toLowerCase().replace(/^(#|no\.?\s*)/, '');
    const list = DATA.filter(p => matches(p, q, state.type)).sort(sorters[state.sort] || sorters.num);
    const grid = $('grid');
    if (list.length) grid.replaceChildren(...list.map(p => cards.get(p.id)));
    else grid.innerHTML = '<p class="empty">No Pokémon found — try “pika”, “fire” or “025”.</p>';
    $('status').textContent = `DISPLAYING ${list.length} / ${DATA.length}`;
    document.dispatchEvent(new CustomEvent('dex:render', { detail: { count: list.length } }));
}
Dex.render = render;

function renderFavs() {
    const list = DATA.filter(p => favs.has(p.id));
    const saved = $('saved');
    if (list.length) saved.replaceChildren(...list.map(makeCard));
    else saved.innerHTML = '<p class="empty">No favourites yet — tap ★ on any Pokémon to catch it here.</p>';
    const count = $('fav-count');
    if (count) count.textContent = `${list.length} CAUGHT`;
}
Dex.renderFavs = renderFavs;

Dex.toggleFav = function toggleFav(id) {
    const on = !favs.has(id);
    on ? favs.add(id) : favs.delete(id);
    store.set('archive-favs', [...favs]);
    const p = DATA[id - 1];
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

/* ---------- highlight the nav link of the section in view ---------- */
(function navSpy() {
    const links = [...document.querySelectorAll('nav a')];
    const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(entries => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            links.forEach(a => a.classList.toggle('active', a === byId.get(e.target.id)));
        }
    }, { rootMargin: '-40% 0px -55% 0px' });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
})();

/* ---------- offline support ---------- */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* optional */ }));
}
