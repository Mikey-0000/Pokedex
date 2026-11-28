'use strict';
/* Battle simulator: level 50, real base stats from PokéAPI, real type matchups, speed-based turn order. */
(function () {
    const { $, data, store, toast, esc, art, pad } = window.Dex;
    const LV = 50;
    const TM = {
        normal: ['Hyper Beam', 'Body Slam'], fire: ['Flamethrower', 'Ember'], water: ['Hydro Pump', 'Water Gun'], electric: ['Thunderbolt', 'Thunder Shock'],
        grass: ['Solar Beam', 'Razor Leaf'], ice: ['Ice Beam', 'Ice Shard'], fighting: ['Close Combat', 'Karate Chop'], poison: ['Sludge Bomb', 'Poison Sting'],
        ground: ['Earthquake', 'Mud Slap'], flying: ['Aerial Ace', 'Gust'], psychic: ['Psychic', 'Confusion'], bug: ['Bug Buzz', 'Twineedle'],
        rock: ['Rock Slide', 'Rock Throw'], ghost: ['Shadow Ball', 'Lick'], dragon: ['Dragon Pulse', 'Dragon Rage'], dark: ['Crunch', 'Bite'],
        steel: ['Flash Cannon', 'Metal Claw'], fairy: ['Moonblast', 'Fairy Wind']
    };
    const wait = ms => new Promise(r => setTimeout(r, window.Dex.reduceMotion ? Math.min(ms, 150) : ms));
    let rec = store.get('archive-battle', { w: 0, l: 0 });
    let me, foe, busy = true, ids = [0, 0];
    let tower = null; // { floor, team: [mon], pick }
    let tbest = +(store.get('archive-tower', { best: 0 }).best) || 0;

    const recPaint = () => { $('battle-record').textContent = `W ${rec.w} · L ${rec.l}`; };

    function fillSelects() {
        const party = window.Dex.party.ids;
        const opt = p => `<option value="${p.id}">${pad(p.id)} ${esc(p.name)}</option>`;
        const keep = $('b-me').value;
        $('b-me').innerHTML = (party.length ? `<optgroup label="YOUR PARTY">${party.map(id => opt(window.Dex.mon(id))).join('')}</optgroup>` : '') +
            `<optgroup label="ALL POKÉMON">${window.Dex.sortedAll().map(opt).join('')}</optgroup>`;
        if (keep) $('b-me').value = keep; else $('b-me').value = String(party[0] || 25);
        $('b-foe').innerHTML = '<option value="0">RANDOM OPPONENT</option>' + data.map(opt).join('');
    }

    async function build(id, scale = 1) {
        const d = await window.Dex.getPokemon(id);
        const b = {};
        d.stats.forEach(s => { b[s.stat.name] = s.base_stat; });
        const st = v => Math.floor(2 * v * LV / 100) + 5;
        const p = window.Dex.mon(id);
        const m = { id, p, maxhp: Math.floor(2 * b.hp * LV / 100) + LV + 10, atk: st(b.attack), def: st(b.defense), spa: st(b['special-attack']), spd: st(b['special-defense']), spe: st(b.speed), heals: 3 };
        if (scale !== 1) { m.maxhp = Math.round(m.maxhp * scale); m.atk = Math.round(m.atk * scale); m.def = Math.round(m.def * scale); m.spa = Math.round(m.spa * scale); m.spd = Math.round(m.spd * scale); m.spe = Math.round(m.spe * (1 + (scale - 1) / 2)); }
        m.hp = m.maxhp;
        const cat = m.spa > m.atk ? 'special' : 'physical';
        const [t1, t2 = t1] = p.types;
        m.moves = [
            { name: TM[t1][0], type: t1, power: 90, acc: 90, cat },
            { name: TM[t2][1], type: t2, power: 65, acc: 100, cat },
            { name: 'Tackle', type: 'normal', power: 45, acc: 100, cat: 'physical' },
            { name: 'Recover', heal: true }
        ];
        return m;
    }

    function damage(att, def, mv) {
        const A = mv.cat === 'special' ? att.spa : att.atk;
        const D = mv.cat === 'special' ? def.spd : def.def;
        const eff = window.Dex.types.mult(mv.type, def.p.types);
        const stab = att.p.types.includes(mv.type) ? 1.5 : 1;
        const crit = Math.random() < 1 / 16;
        const base = (((2 * LV / 5 + 2) * mv.power * A / D) / 50 + 2);
        const n = eff === 0 ? 0 : Math.max(1, Math.floor(base * stab * eff * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.15)));
        return { n, eff, crit };
    }

    function log(text) {
        const box = $('b-log');
        box.insertAdjacentHTML('beforeend', `<p>${esc(text)}</p>`);
        while (box.children.length > 5) box.firstElementChild.remove();
    }
    const nameOf = m => m.p.name.toUpperCase();
    const sideOf = m => (m === me ? 'me' : 'foe');

    function paintHp(m) {
        const s = sideOf(m), pct = Math.max(0, (m.hp / m.maxhp) * 100);
        const bar = $(`${s}-hp`);
        bar.style.width = pct + '%';
        bar.className = pct < 20 ? 'low' : pct < 50 ? 'mid' : '';
        $(`${s}-hptxt`).textContent = `HP ${m.hp} / ${m.maxhp}`;
    }
    function paintSide(m) {
        const s = sideOf(m);
        $(`${s}-name`).textContent = nameOf(m);
        $(`${s}-img`).src = art(m.id);
        $(`${s}-img`).alt = m.p.name;
        $(`${s}-type`).innerHTML = m.p.types.map(t => `<span class="tag t-${t}">${t.toUpperCase()}</span>`).join('');
        $(`${s}-box`).classList.remove('faint', 'hit', 'lunge');
        paintHp(m);
    }
    function paintMoves() {
        $('b-moves').innerHTML = me.moves.map((mv, i) =>
            mv.heal
                ? `<button type="button" class="b-move heal" data-mv="${i}" ${busy || me.heals <= 0 ? 'disabled' : ''}><b>RECOVER</b><small>HEAL 40% · ${me.heals} LEFT</small></button>`
                : `<button type="button" class="b-move t-${mv.type}" data-mv="${i}" ${busy ? 'disabled' : ''}><b>${mv.name.toUpperCase()}</b><small>${mv.type.toUpperCase()} · PWR ${mv.power}</small></button>`).join('');
    }

    function ai() {
        if (foe.hp < foe.maxhp * 0.3 && foe.heals > 0 && Math.random() < 0.6) return foe.moves[3];
        const scored = foe.moves.slice(0, 3).map(mv => ({ mv, v: mv.power * window.Dex.types.mult(mv.type, me.p.types) * (foe.p.types.includes(mv.type) ? 1.5 : 1) * mv.acc / 100 }));
        if (Math.random() < 0.2) return scored[Math.floor(Math.random() * 3)].mv;
        return scored.sort((a, b) => b.v - a.v)[0].mv;
    }

    async function act(att, def, mv) {
        log(`${nameOf(att)} used ${mv.name.toUpperCase()}!`);
        await wait(550);
        if (mv.heal) {
            if (att.heals <= 0) { log('But it failed!'); await wait(600); return; }
            att.heals--;
            att.hp = Math.min(att.maxhp, att.hp + Math.floor(att.maxhp * 0.4));
            paintHp(att);
            window.Dex.sound?.play('ok');
            log(`${nameOf(att)} regained health!`);
            await wait(700);
            return;
        }
        if (Math.random() * 100 > mv.acc) { log('It missed!'); await wait(700); return; }
        const box = $(`${sideOf(att)}-box`), tbox = $(`${sideOf(def)}-box`);
        box.classList.remove('lunge'); void box.offsetWidth; box.classList.add('lunge');
        await wait(250);
        const r = damage(att, def, mv);
        if (r.n === 0) { log(`It doesn't affect ${nameOf(def)}…`); await wait(800); return; }
        def.hp = Math.max(0, def.hp - r.n);
        tbox.classList.remove('hit'); void tbox.offsetWidth; tbox.classList.add('hit');
        window.Dex.sound?.play('hit');
        paintHp(def);
        if (r.crit) log('A critical hit!');
        if (r.eff > 1) log("It's super effective!");
        else if (r.eff < 1) log("It's not very effective…");
        await wait(900);
        if (def.hp <= 0) {
            tbox.classList.add('faint');
            window.Dex.sound?.play('faint');
            log(`${nameOf(def)} fainted!`);
            await wait(1000);
        }
    }

    async function turn(i) {
        if (busy) return;
        busy = true;
        paintMoves();
        const mine = me.moves[i], theirs = ai();
        const meFirst = me.spe > foe.spe || (me.spe === foe.spe && Math.random() < 0.5);
        const order = meFirst ? [[me, foe, mine], [foe, me, theirs]] : [[foe, me, theirs], [me, foe, mine]];
        for (const [a, d, mv] of order) {
            if (a.hp <= 0 || d.hp <= 0) continue;
            await act(a, d, mv);
            if (d.hp <= 0) break;
        }
        if (foe.hp <= 0 || me.hp <= 0) return tower ? towerAfter() : finish(foe.hp <= 0);
        busy = false;
        paintMoves();
    }

    function finish(won) {
        won ? rec.w++ : rec.l++;
        store.set('archive-battle', rec);
        recPaint();
        log(won ? `You won! ${nameOf(me)} is victorious!` : `You lost… ${nameOf(foe)} wins this time.`);
        window.Dex.sound?.force(won ? 'ok' : 'bad');
        document.dispatchEvent(new CustomEvent('dex:battle', { detail: { won } }));
        $('b-moves').innerHTML = '<button type="button" class="b-move" data-act="again"><b>REMATCH</b><small>SAME POKÉMON</small></button><button type="button" class="b-move" data-act="new"><b>NEW BATTLE</b><small>CHOOSE AGAIN</small></button>';
    }

    async function start(a, b) {
        ids = [a, b];
        $('battle-setup').hidden = true;
        $('arena').hidden = false;
        $('b-log').innerHTML = '';
        $('b-moves').innerHTML = '<p class="pf-wait">Loading battle stats…</p>';
        busy = true;
        try { [me, foe] = await Promise.all([build(a), build(b)]); }
        catch {
            toast('Battle stats need an internet connection.');
            $('arena').hidden = true; $('battle-setup').hidden = false;
            return;
        }
        paintSide(me); paintSide(foe);
        log(`Go, ${nameOf(me)}! ${nameOf(foe)} wants to battle!`);
        busy = false;
        paintMoves();
        window.Dex.sound?.play('ball');
    }

    /* ---------- battle tower ---------- */
    const towerHud = () => { const h = $('tw-hud'); h.hidden = !tower; if (tower) h.textContent = `▲ BATTLE TOWER · FLOOR ${tower.floor}${tower.floor % 5 === 0 ? ' · BOSS' : ''} · BEST ${tbest} · ${tower.team.filter(m => m.hp > 0).length} / ${tower.team.length} ALIVE`; };
    const scaleFor = f => 1 + 0.07 * (f - 1) + (f % 5 === 0 ? 0.12 : 0);
    function foeFor(f) {
        const pool = f % 5 === 0 ? data.filter(p => p.legendary) : f < 6 ? data.filter(p => !p.legendary) : data;
        const list = pool.length ? pool : data;
        return list[Math.floor(Math.random() * list.length)].id;
    }
    function pickButtons(title) {
        $('b-moves').innerHTML = tower.team.map((m, i) => m.hp > 0
            ? `<button type="button" class="b-move" data-pick="${i}"><b>${esc(m.p.name.toUpperCase())}</b><small>${title} · HP ${m.hp}/${m.maxhp}</small></button>` : '').join('');
    }
    async function towerFloor(idx, keepFoe) {
        me = tower.team[idx];
        if (!keepFoe) {
            busy = true; $('b-moves').innerHTML = '<p class="pf-wait">Next challenger approaching…</p>';
            try { foe = await build(foeFor(tower.floor), scaleFor(tower.floor)); }
            catch { toast('The tower needs an internet connection.'); return endTower(true); }
        }
        paintSide(me); paintSide(foe); towerHud();
        log(keepFoe ? `Go, ${nameOf(me)}!` : `Floor ${tower.floor}: ${nameOf(foe)} blocks the way!${tower.floor % 5 === 0 ? ' A BOSS!' : ''}`);
        busy = false; paintMoves(); window.Dex.sound?.play('ball');
    }
    async function startTower() {
        const party = window.Dex.party.ids;
        if (!party.length) return toast('Build a party first (Team section) — the tower needs at least one Pokémon.');
        $('battle-setup').hidden = true; $('arena').hidden = false; $('b-log').innerHTML = ''; $('b-moves').innerHTML = '<p class="pf-wait">Preparing your party…</p>';
        try { tower = { floor: 1, team: await Promise.all(party.map(id => build(id))) }; }
        catch { toast('Battle stats need an internet connection.'); $('arena').hidden = true; $('battle-setup').hidden = false; return; }
        await towerFloor(0);
    }
    function towerAfter() {
        if (foe.hp <= 0) {
            log(`Floor ${tower.floor} cleared!`);
            window.Dex.sound?.force('ok');
            tbest = Math.max(tbest, tower.floor); store.set('archive-tower', { best: tbest }); $('tw-best').textContent = tbest;
            tower.floor++;
            tower.team.forEach(m => { if (m.hp > 0) m.hp = Math.min(m.maxhp, m.hp + Math.floor(m.maxhp * 0.25)); });
            towerHud(); pickButtons(`CLIMB TO FLOOR ${tower.floor}`); tower.mode = 'next';
        } else if (tower.team.some(m => m.hp > 0)) { pickButtons('SEND IN'); tower.mode = 'swap'; }
        else endTower(false);
    }
    function endTower(aborted) {
        const floors = aborted ? Math.max(0, tower.floor - 1) : tower.floor - 1;
        log(`The run ends on floor ${tower.floor}. You cleared ${floors}.`);
        window.Dex.sound?.force('bad');
        document.dispatchEvent(new CustomEvent('dex:tower', { detail: { floors } }));
        $('b-moves').innerHTML = '<button type="button" class="b-move" data-act="tower-again"><b>CLIMB AGAIN</b><small>SAME PARTY, FLOOR 1</small></button><button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>';
        const keepHud = floors; tower = null; $('tw-hud').hidden = false; $('tw-hud').textContent = `▲ RUN OVER · ${keepHud} FLOOR${keepHud === 1 ? '' : 'S'} CLEARED · BEST ${tbest}`;
    }
    $('b-tower').addEventListener('click', startTower);
    $('tw-best').textContent = tbest;
    $('b-moves').addEventListener('click', e => {
        const p = e.target.closest('[data-pick]'); if (p && tower) { const swap = tower.mode === 'swap'; towerFloor(+p.dataset.pick, swap); }
        else if (e.target.closest('[data-act="tower-again"]')) startTower();
    });

    $('b-start').addEventListener('click', () => {
        const a = +$('b-me').value;
        let b = +$('b-foe').value;
        if (!b) b = data[Math.floor(Math.random() * data.length)].id;
        start(a, b);
    });
    $('b-moves').addEventListener('click', e => {
        const mv = e.target.closest('[data-mv]');
        const act = e.target.closest('[data-act]');
        if (mv) turn(+mv.dataset.mv);
        else if (act && act.dataset.act === 'again') start(ids[0], data[Math.floor(Math.random() * data.length)].id);
        else if (act && act.dataset.act === 'new') { tower = null; $('tw-hud').hidden = true; $('arena').hidden = true; $('battle-setup').hidden = false; }
    });
    document.addEventListener('dex:party', fillSelects);
    document.addEventListener('dex:gen', fillSelects);
    fillSelects();
    recPaint();
})();
