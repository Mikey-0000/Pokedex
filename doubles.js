'use strict';
/* Double battles: two Pokémon per side, choose a move and a target for each, with all-foe moves that hit both opponents at reduced power. */
(function () {
    const { $, store, esc, art, data, toast } = window.Dex;
    const L = () => window.Dex.battleLib;
    const rec = store.get('archive-doubles', { w: 0, l: 0 });
    const paintRec = () => { $('db-record').textContent = `${rec.w}W ${rec.l}L`; }; paintRec();
    const fill = () => {
        const party = window.Dex.party?.ids || [], all = window.Dex.sortedAll();
        const opts = sel => `${party.length ? `<optgroup label="YOUR PARTY">${party.map(id => `<option value="${id}">#${id} ${esc(window.Dex.mon(id).name)}</option>`).join('')}</optgroup>` : ''}<optgroup label="ALL">${all.map(p => `<option value="${p.id}">#${p.id} ${esc(p.name)}</option>`).join('')}</optgroup>`;
        const a = $('db-a').value, b = $('db-b').value;
        $('db-a').innerHTML = opts(); $('db-b').innerHTML = opts();
        $('db-a').value = a || String(party[0] || 25); $('db-b').value = b || String(party[1] || party[0] || 6);
    };
    fill(); ['dex:party', 'dex:gen'].forEach(e => document.addEventListener(e, fill));

    let side = null, foes = null, picks = [], busy = false;
    const alive = arr => arr.filter(m => m.hp > 0);
    const log = t => { const l = $('db-log'); l.insertAdjacentHTML('beforeend', `<p>${esc(t)}</p>`); while (l.children.length > 7) l.firstElementChild.remove(); l.scrollTop = l.scrollHeight; };
    /* give every Pokémon three attacks: a strong single target move, an all-foe move, and a quick one */
    function moves(m) {
        const t = m.p.types, tm = L().TM, t1 = t[0], t2 = t[1] || t1;
        return [
            { name: tm[t1][0], type: t1, power: 90, acc: 90, cat: m.spa > m.atk ? 'special' : 'physical', spread: false },
            { name: `${tm[t2][1]} (ALL FOES)`, type: t2, power: 65, acc: 100, cat: m.spa > m.atk ? 'special' : 'physical', spread: true },
            { name: 'Tackle', type: 'normal', power: 45, acc: 100, cat: 'physical', spread: false },
            { name: 'Recover', heal: true }
        ];
    }
    function hpbar(m) { const pct = Math.max(0, m.hp / m.maxhp * 100); return `<span class="db-hp"><i class="${pct < 20 ? 'low' : pct < 50 ? 'mid' : ''}" style="width:${pct}%"></i></span>`; }
    function card(m, i, mine) { return `<div class="db-mon${m.hp <= 0 ? ' ko' : ''}" data-i="${i}"><img width="96" height="96" crossorigin="anonymous" src="${art(m.id)}" alt="${esc(m.p.name)}" ${mine ? 'class="back"' : ''}><b>${esc(m.p.name.toUpperCase())}</b>${hpbar(m)}<small>${Math.max(0, m.hp)} / ${m.maxhp}</small></div>`; }
    function paintField() { $('db-field').innerHTML = `<div class="db-side foe">${foes.map((m, i) => card(m, i, false)).join('')}</div><div class="db-side me">${side.map((m, i) => card(m, i, true)).join('')}</div>`; }

    function menu() {
        picks = [];
        const live = side.map((m, i) => ({ m, i })).filter(x => x.m.hp > 0);
        if (!alive(foes).length || !live.length) return;
        askNext(live, 0);
    }
    function askNext(live, k) {
        if (k >= live.length) return runTurn(live);
        const { m, i } = live[k];
        $('db-menu').innerHTML = `<p class="st-note">What will <b>${esc(m.p.name.toUpperCase())}</b> do?</p><div class="b-moves">${m.mv.map((mv, n) => `<button type="button" class="b-move" data-mv="${n}"><b>${esc(mv.name.toUpperCase())}</b><small>${mv.heal ? 'HEAL' : `${mv.type.toUpperCase()} · ${mv.power}`}</small></button>`).join('')}</div>`;
        $('db-menu').onclick = e => {
            const b = e.target.closest('[data-mv]'); if (!b) return;
            const mv = m.mv[+b.dataset.mv];
            if (mv.heal || mv.spread) { picks.push({ i, mv, t: null }); return askNext(live, k + 1); }
            const targets = foes.map((f, j) => ({ f, j })).filter(x => x.f.hp > 0);
            if (targets.length === 1) { picks.push({ i, mv, t: targets[0].j }); return askNext(live, k + 1); }
            $('db-menu').innerHTML = `<p class="st-note">Target for <b>${esc(mv.name.toUpperCase())}</b>:</p><div class="b-moves">${targets.map(x => `<button type="button" class="b-move" data-t="${x.j}"><b>${esc(x.f.p.name.toUpperCase())}</b><small>${x.f.hp} / ${x.f.maxhp} HP</small></button>`).join('')}</div>`;
            $('db-menu').onclick = ev => { const t = ev.target.closest('[data-t]'); if (!t) return; picks.push({ i, mv, t: +t.dataset.t }); askNext(live, k + 1); };
        };
    }
    function strike(att, defs, mv, spread) {
        if (mv.heal) { const h = Math.floor(att.maxhp / 2); att.hp = Math.min(att.maxhp, att.hp + h); log(`${att.p.name.toUpperCase()} recovers ${h} HP.`); return; }
        defs.forEach(def => {
            if (def.hp <= 0) return;
            if (Math.random() * 100 > mv.acc) return log(`${att.p.name.toUpperCase()}'s ${mv.name} missed ${def.p.name.toUpperCase()}!`);
            const r = L().damage(att, def, mv), n = spread ? Math.max(1, Math.floor(r.n * 0.75)) : r.n;
            def.hp = Math.max(0, def.hp - n);
            log(`${att.p.name.toUpperCase()} hits ${def.p.name.toUpperCase()} for ${n}${r.eff > 1 ? ' — super effective!' : r.eff === 0 ? ' — no effect' : r.eff < 1 ? ' — not very effective' : ''}${def.hp <= 0 ? ' and it faints!' : ''}`);
        });
    }
    async function runTurn(live) {
        busy = true; $('db-menu').innerHTML = '<p class="pf-wait">Turn in progress…</p>';
        const acts = picks.map(p => ({ who: side[p.i], team: 'me', mv: p.mv, t: p.t }));
        foes.forEach(f => { if (f.hp > 0) { const atk = f.mv.filter(x => !x.heal), heal = f.hp < f.maxhp * 0.3 && Math.random() < 0.3; acts.push({ who: f, team: 'foe', mv: heal ? f.mv.find(x => x.heal) : atk[Math.floor(Math.random() * atk.length)], t: null }); } });
        acts.sort((a, b) => b.who.spe - a.who.spe);
        for (const a of acts) {
            if (a.who.hp <= 0) continue;
            const enemies = a.team === 'me' ? foes : side;
            const liveE = alive(enemies);
            if (!liveE.length) break;
            let targets = [];
            if (a.mv.heal) targets = [];
            else if (a.mv.spread) targets = liveE;
            else { const wanted = a.team === 'me' && a.t != null && enemies[a.t].hp > 0 ? enemies[a.t] : liveE[Math.floor(Math.random() * liveE.length)]; targets = [wanted]; }
            strike(a.who, targets, a.mv, !!a.mv.spread && targets.length > 1);
            paintField(); await new Promise(r => setTimeout(r, window.Dex.reduceMotion ? 0 : 450));
        }
        if (!alive(foes).length) return finish(true);
        if (!alive(side).length) return finish(false);
        busy = false; menu();
    }
    function finish(won) {
        rec[won ? 'w' : 'l']++; store.set('archive-doubles', rec); paintRec();
        log(won ? 'You won the double battle!' : 'Both of your Pokémon fainted…');
        window.Dex.sound?.force(won ? 'ribbon' : 'bad');
        document.dispatchEvent(new CustomEvent('dex:battle', { detail: { won, doubles: true } }));
        $('db-menu').innerHTML = '<button type="button" class="btn-sm" id="db-again">BACK TO SETUP</button>'; $('db-menu').onclick = null;
        busy = false;
    }
    async function start() {
        if (!L()) return toast('Battle engine not ready yet.');
        const a = +$('db-a').value, b = +$('db-b').value; if (a === b) return toast('Pick two different Pokémon.');
        $('db-setup').hidden = true; $('db-arena').hidden = false; $('db-log').innerHTML = ''; $('db-menu').innerHTML = '<p class="pf-wait">Preparing…</p>';
        try {
            const pool = data.filter(p => !p.legendary), f = [0, 1].map(() => pool[Math.floor(Math.random() * pool.length)].id);
            side = await Promise.all([a, b].map(id => L().build(id, 1, { nature: window.Dex.natureOf?.(id) })));
            foes = await Promise.all(f.map(id => L().build(id, 1, { nature: L().rand(Object.keys(L().NAT)) })));
            [...side, ...foes].forEach(m => { m.mv = moves(m); });
            paintField(); log(`A double battle begins! ${foes.map(x => x.p.name.toUpperCase()).join(' & ')} appear!`); menu();
        } catch { toast('Battles need an internet connection.'); $('db-arena').hidden = true; $('db-setup').hidden = false; }
    }
    $('db-go').addEventListener('click', start);
    $('doubles').addEventListener('click', e => { if (e.target.id === 'db-again') { $('db-arena').hidden = true; $('db-setup').hidden = false; } });
})();
