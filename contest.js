'use strict';
/* Pokémon Contest: appeal (stats) + performance (types) + a trainer quiz, against three rivals. */
(function () {
    const { $, data, store, esc, art, toast } = window.Dex;
    const CATS = {
        cool: { n: 'COOL', stats: ['attack', 'speed'], types: ['fire', 'fighting', 'dragon', 'electric'] },
        beauty: { n: 'BEAUTIFUL', stats: ['special-attack', 'hp'], types: ['water', 'ice', 'fairy', 'psychic'] },
        cute: { n: 'CUTE', stats: ['hp', 'special-defense'], types: ['normal', 'fairy', 'grass', 'bug'] },
        smart: { n: 'SMART', stats: ['special-attack', 'special-defense'], types: ['psychic', 'ghost', 'dark', 'steel'] },
        tough: { n: 'TOUGH', stats: ['defense', 'hp', 'attack'], types: ['rock', 'ground', 'fighting', 'steel'] }
    };
    /* each Pokémon has a fixed nature (from its number); its boosted stat leans it toward one category */
    const NAT_CAT = { atk: 'cool', spe: 'cool', spa: 'beauty', spd: 'smart', def: 'tough' };
    const natureOf = id => { const names = Object.keys(window.Dex.NAT || {}); return names.length ? names[(id * 7 + 3) % names.length] : null; };
    const natBonus = (id, cat) => { const n = natureOf(id), v = n && window.Dex.NAT[n]; if (!v || !v.length) return 0; return (NAT_CAT[v[0]] === cat ? 6 : 0) - (NAT_CAT[v[1]] === cat ? 4 : 0); };
    window.Dex.natureOf = natureOf;
    let rib = store.get('archive-ribbons', {}) || {};
    const total = () => Object.values(rib).reduce((a, b) => a + b, 0);
    window.Dex.ribbons = total;
    const paintRib = () => { $('ct-ribbons').textContent = `RIBBONS ${total()}`; };
    paintRib();

    function fillMons() {
        const ids = [...new Set([...(window.Dex.party?.ids || []), ...(window.Dex.box?.ids || [])])];
        const opt = id => `<option value="${id}">#${id} ${esc(window.Dex.mon(id).name)}</option>`;
        const cur = $('ct-mon').value;
        $('ct-mon').innerHTML = (ids.length ? `<optgroup label="YOUR PARTY & BOX">${ids.map(opt).join('')}</optgroup>` : '') + `<optgroup label="ALL">${window.Dex.sortedAll().map(p => opt(p.id)).join('')}</optgroup>`;
        $('ct-mon').value = cur || String(ids[0] || 25);
    }
    fillMons();
    ['dex:party', 'dex:catch', 'dex:gen'].forEach(e => document.addEventListener(e, fillMons));

    const stat = (d, k) => d.stats.find(s => s.stat.name === k)?.base_stat ?? 0;
    function appeal(id, d, cat) { const c = CATS[cat], avg = c.stats.reduce((a, k) => a + stat(d, k), 0) / c.stats.length; return Math.max(0, Math.min(46, Math.round(avg / 130 * 40) + natBonus(id, cat))) + Math.floor(Math.random() * 8); }
    function perform(id, cat) { const c = CATS[cat], m = window.Dex.mon(id); const hits = m.types.filter(t => c.types.includes(t)).length; return 8 + hits * 14 + Math.floor(Math.random() * 12); }

    function quiz(cat) {
        const { ORDER, mult } = window.Dex.types;
        const target = window.Dex.mon(data[Math.floor(Math.random() * data.length)].id);
        const good = ORDER.filter(a => mult(a, target.types) > 1);
        if (!good.length) return quiz(cat);
        const right = good[Math.floor(Math.random() * good.length)];
        const wrong = ORDER.filter(a => mult(a, target.types) <= 1).sort(() => Math.random() - 0.5).slice(0, 3);
        return { target, right, opts: [right, ...wrong].sort(() => Math.random() - 0.5) };
    }

    let busy = false;
    async function run() {
        if (busy) return; busy = true;
        const id = +$('ct-mon').value, cat = $('ct-cat').value, stage = $('ct-stage');
        $('ct-setup').hidden = true; stage.hidden = false; stage.innerHTML = '<p class="pf-wait">Entering the contest…</p>';
        try {
            const rivals = Array.from({ length: 3 }, () => data[Math.floor(Math.random() * data.length)].id);
            const [d, ...rd] = await Promise.all([id, ...rivals].map(x => window.Dex.getPokemon(x)));
            const my = { mine: true, id, a: appeal(id, d, cat), p: perform(id, cat), q: 0 };
            const riv = rivals.map((rid, i) => ({ id: rid, a: appeal(rid, rd[i], cat), p: perform(rid, cat), q: Math.random() < 0.55 ? 20 : 0 }));
            const board = () => [my, ...riv].map(x => ({ ...x, t: x.a + x.p + x.q })).sort((a, b) => b.t - a.t);
            const row = (x, i) => `<li class="${x.mine ? 'me' : ''}"><span>${i + 1}.</span><img width="40" height="40" crossorigin="anonymous" src="${art(x.id)}" alt=""><b>${esc(window.Dex.mon(x.id).name.toUpperCase())}</b><small>APPEAL ${x.a} · PERF ${x.p} · QUIZ ${x.q}</small><strong>${x.t}</strong></li>`;
            stage.innerHTML = `<div class="ct-round"><h3 class="lb-h">ROUND 1 — APPEAL</h3><p>${esc(window.Dex.mon(id).name)}'s ${CATS[cat].n.toLowerCase()} charm scores <b>${my.a}</b>. ${natureOf(id) ? `Its ${natureOf(id)} nature ${natBonus(id, cat) > 0 ? 'helps a lot here!' : natBonus(id, cat) < 0 ? 'works against it here.' : 'makes no difference here.'}` : ''}</p><button class="btn-sm" id="ct-r2">ROUND 2: PERFORMANCE →</button></div>`;
            $('ct-r2').onclick = () => {
                stage.innerHTML = `<div class="ct-round"><h3 class="lb-h">ROUND 2 — PERFORMANCE</h3><p>${my.p >= 22 ? 'A dazzling show that matches the theme!' : 'A decent routine.'} Score <b>${my.p}</b>.</p><button class="btn-sm" id="ct-r3">ROUND 3: TRAINER QUIZ →</button></div>`;
                $('ct-r3').onclick = () => {
                    const q = quiz(cat);
                    stage.innerHTML = `<div class="ct-round"><h3 class="lb-h">ROUND 3 — TRAINER QUIZ</h3><p>Which type is <b>super effective</b> against <b>${esc(q.target.name)}</b> (${q.target.types.join('/')})?</p><div class="ct-opts">${q.opts.map(o => `<button class="btn-sm tag t-${o}" data-a="${o}">${o.toUpperCase()}</button>`).join('')}</div></div>`;
                    stage.onclick = e => {
                        const b = e.target.closest('[data-a]'); if (!b) return; stage.onclick = null;
                        my.q = b.dataset.a === q.right ? 20 : 0;
                        const rank = board(); const place = rank.findIndex(x => x.mine) + 1;
                        const won = place === 1;
                        if (won) { rib[cat] = (rib[cat] || 0) + 1; store.set('archive-ribbons', rib); paintRib(); window.Dex.sound?.force('ribbon'); } else window.Dex.sound?.force(place <= 2 ? 'cheer' : 'bad');
                        document.dispatchEvent(new CustomEvent('dex:contest', { detail: { won, place, cat } }));
                        stage.innerHTML = `<div class="ct-round"><h3 class="lb-h">${my.q ? '✔ CORRECT!' : '✖ NOT QUITE'} — ${won ? '🏆 YOU WIN THE ' + CATS[cat].n + ' RIBBON!' : 'YOU PLACED #' + place}</h3><ol class="ct-board">${rank.map(row).join('')}</ol><button class="btn-sm" id="ct-again">ENTER AGAIN</button></div>`;
                        $('ct-again').onclick = () => { stage.hidden = true; $('ct-setup').hidden = false; };
                    };
                };
            };
        } catch { stage.innerHTML = '<p>Contests need an internet connection.</p><button class="btn-sm" id="ct-back">BACK</button>'; $('ct-back').onclick = () => { stage.hidden = true; $('ct-setup').hidden = false; }; }
        busy = false;
    }
    $('ct-go').addEventListener('click', run);
})();
