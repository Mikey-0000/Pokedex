const $ = id => document.getElementById(id);
const colors = { grass: '#dbe4cc', fire: '#ead1bb', water: '#d2e0e9', electric: '#f5e7a1', poison: '#ddc8e5', psychic: '#ebc5d3', ghost: '#cbc5dc', rock: '#d8ceae', ground: '#e2cda8', bug: '#dde2b4', ice: '#d0e9e8', dragon: '#ccc5ed', fighting: '#dfc1b8', fairy: '#f0d2e2' };
const art = (id, shiny = false) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`;
const data = names.map((name, i) => ({ id: i + 1, name, jp: jp[i], types: types[i].split('/') }));
let fav = [];
try {
    fav = JSON.parse(localStorage.getItem('archive-favs') || '[]');
    if (!Array.isArray(fav))
        fav = [];
}
catch { }
;
for (const t of [...new Set(data.flatMap(p => p.types))].sort())
    $('type').add(new Option(t.toUpperCase(), t));
function card(p) { return `<article class="card" style="--type:${colors[p.types[0]] || '#e5dfcf'}"><p>NO. ${String(p.id).padStart(3, '0')}</p><button class="star ${fav.includes(p.id) ? 'active' : ''}" data-save="${p.id}" aria-label="Toggle favourite" aria-pressed="${fav.includes(p.id)}">★</button><button class="open" data-open="${p.id}"><img class="art" loading="lazy" src="${art(p.id)}" alt="${p.name}"><h3>${p.jp}</h3><p>${p.name.toUpperCase()}</p>${p.types.map(t => `<span class="tag">${t.toUpperCase()}</span>`).join('')}</button></article>`; }
function render() { const q = $('search').value.trim().toLowerCase(), t = $('type').value; const filtered = data.filter(p => (p.name.toLowerCase().includes(q) || p.jp.includes(q) || String(p.id).padStart(3, '0').includes(q)) && (!t || p.types.includes(t))); $('grid').innerHTML = filtered.map(card).join(''); $('status').textContent = `DISPLAYING ${filtered.length} / 151`; $('saved').innerHTML = data.filter(p => fav.includes(p.id)).map(card).join('') || '<p>No favourites yet.</p>'; }
let current = 0;
async function profile(id) { current = id; const p = data[id - 1]; $('details').innerHTML = `<p>NO. ${String(id).padStart(3, '0')}</p><h2>${p.jp} / ${p.name}</h2><img id="portrait" src="${art(id)}" alt="${p.name}"><button id="shiny">SHINY / 色違い</button><p id="stats">Loading statistics…</p>`; $('profile').showModal(); let shiny = false; $('shiny').onclick = () => { $('portrait').src = art(id, shiny = !shiny); }; try {
    const r = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, { signal: AbortSignal.timeout(10000) });
    if (!r.ok)
        throw Error();
    const d = await r.json();
    if (current !== id || !$('profile').open)
        return;
    $('stats').outerHTML = `<div id="stats"><p>Height: ${d.height / 10} m · Weight: ${d.weight / 10} kg</p><p>Abilities: ${d.abilities.map(a => a.ability.name).join(', ')}</p>${d.stats.map(s => `<div class="stat"><span>${s.stat.name}</span><progress max="255" value="${s.base_stat}"></progress><span>${s.base_stat}</span></div>`).join('')}</div>`;
}
catch {
    if (current === id && $('stats'))
        $('stats').textContent = 'Statistics unavailable. Check your internet connection.';
} }
document.addEventListener('click', e => { const s = e.target.closest('[data-save]'), o = e.target.closest('[data-open]'); if (s) {
    const id = +s.dataset.save;
    fav = fav.includes(id) ? fav.filter(x => x !== id) : [...fav, id];
    try {
        localStorage.setItem('archive-favs', JSON.stringify(fav));
    }
    catch { }
    render();
}
else if (o)
    profile(+o.dataset.open); });
$('close').onclick = () => $('profile').close();
$('search').oninput = render;
$('type').onchange = render;
render();
