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
    window.Dex.NAT = null;
    const NAT = { Hardy: [], Lonely: ['atk', 'def'], Brave: ['atk', 'spe'], Adamant: ['atk', 'spa'], Naughty: ['atk', 'spd'], Bold: ['def', 'atk'], Relaxed: ['def', 'spe'], Impish: ['def', 'spa'], Lax: ['def', 'spd'], Timid: ['spe', 'atk'], Hasty: ['spe', 'def'], Jolly: ['spe', 'spa'], Naive: ['spe', 'spd'], Modest: ['spa', 'atk'], Mild: ['spa', 'def'], Quiet: ['spa', 'spe'], Rash: ['spa', 'spd'], Calm: ['spd', 'atk'], Gentle: ['spd', 'def'], Sassy: ['spd', 'spe'], Careful: ['spd', 'spa'] };
    window.Dex.NAT = NAT;
    const ITEMS = { none: ['No item', ''], leftovers: ['Leftovers', 'Restores 1/16 HP each turn'], lifeorb: ['Life Orb', '+30% damage, 10% recoil'], band: ['Choice Band', '+50% physical attack'], specs: ['Choice Specs', '+50% special attack'], scarf: ['Choice Scarf', '+50% speed'], sash: ['Focus Sash', 'Survives one KO from full HP'], sitrus: ['Sitrus Berry', 'Heals 25% once below half HP'] };
    const WEATHERS = { clear: ['Clear skies', ''], rain: ['Rain', 'Water ×1.5, Fire ×0.5'], sun: ['Harsh sun', 'Fire ×1.5, Water ×0.5'], sand: ['Sandstorm', 'Chips non-Rock/Ground/Steel'], hail: ['Hail', 'Chips non-Ice'] };
    const ABIL = { intimidate: 'Lowers the foe\'s Attack on entry', levitate: 'Immune to Ground', 'thick-fat': 'Halves Fire and Ice damage', blaze: 'Fire ×1.5 when low HP', torrent: 'Water ×1.5 when low HP', overgrow: 'Grass ×1.5 when low HP', swarm: 'Bug ×1.5 when low HP', 'huge-power': 'Doubles Attack', 'pure-power': 'Doubles Attack', sturdy: 'Survives one KO from full HP', 'flash-fire': 'Immune to Fire', 'water-absorb': 'Immune to Water, heals', 'volt-absorb': 'Immune to Electric, heals', drizzle: 'Summons rain', drought: 'Summons harsh sun', 'sand-stream': 'Summons a sandstorm', 'snow-warning': 'Summons hail' };
    const PINCH = { blaze: 'fire', torrent: 'water', overgrow: 'grass', swarm: 'bug' };
    const GYMS = [
        { id: 'boulder', leader: 'Brock', city: 'Pewter City', type: 'rock', team: [74, 95] },
        { id: 'cascade', leader: 'Misty', city: 'Cerulean City', type: 'water', team: [120, 121] },
        { id: 'thunder', leader: 'Lt. Surge', city: 'Vermilion City', type: 'electric', team: [100, 25, 26] },
        { id: 'rainbow', leader: 'Erika', city: 'Celadon City', type: 'grass', team: [71, 114, 45] },
        { id: 'soul', leader: 'Koga', city: 'Fuchsia City', type: 'poison', team: [109, 89, 109, 110] },
        { id: 'marsh', leader: 'Sabrina', city: 'Saffron City', type: 'psychic', team: [64, 122, 49, 65] },
        { id: 'volcano', leader: 'Blaine', city: 'Cinnabar Island', type: 'fire', team: [58, 77, 78, 59] },
        { id: 'earth', leader: 'Giovanni', city: 'Viridian City', type: 'ground', team: [111, 51, 31, 34, 112] }
    ];
    /* Rival: a friend from Pallet Town who battles you again as you collect badges (every 2 badges unlocks the next fight) */
    const LINES = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
    let rivalLine = store.get('archive-rival-line', null);
    if (rivalLine === null) { rivalLine = Math.floor(Math.random() * 3); store.set('archive-rival-line', rivalLine); }
    const RIVAL = [
        { say: 'Hey! Let\'s see whose starter is stronger.', team: l => [l[0]] },
        { say: 'My team is bigger now. Don\'t get left behind!', team: l => [17, 63, l[1]] },
        { say: 'I trained hard since Vermilion. Prepare yourself!', team: l => [18, 64, 58, l[1]] },
        { say: 'This is where the real trainers get separated from the rest.', team: l => [18, 65, 130, 59, l[2]] },
        { say: 'Final battle! I will be Champion, you watch.', team: l => [18, 65, 112, 103, 130, l[2]] }
    ];
    /* Elite Four + Champion: unlocked after all 8 badges, beaten in order */
    const ELITE = [
        { leader: 'Lorelei', type: 'ice', city: 'Elite Four', team: [87, 91, 80, 124, 131] },
        { leader: 'Bruno', type: 'fighting', city: 'Elite Four', team: [95, 107, 106, 95, 68] },
        { leader: 'Agatha', type: 'ghost', city: 'Elite Four', team: [94, 42, 93, 24, 94] },
        { leader: 'Lance', type: 'dragon', city: 'Elite Four', team: [130, 148, 148, 142, 149] },
        { leader: 'Champion Blue', type: 'normal', city: 'Indigo Plateau', team: null, champ: true }
    ];
    let eliteDone = store.get('archive-elite', 0) | 0;
    const eliteObj = i => { const e = ELITE[i]; return { id: 'elite' + i, elite: true, stage: i, leader: e.leader, city: e.city, type: e.type, team: e.team || RIVAL[4].team(LINES[rivalLine]) }; };
    let rivalDone = store.get('archive-rival', 0) | 0;
    const rivalObj = i => ({ id: 'rival' + i, rival: true, stage: i, leader: 'Rival Blue', city: 'Pallet Town', type: 'normal', team: RIVAL[i].team(LINES[rivalLine]) });
    let weather = 'clear';
    const sets = () => store.get('archive-moveset', {}) || {};
    const setFor = id => (sets()[id] || null);
    let gyms = (store.get('archive-gyms', []) || []);
    const rand = a => a[Math.floor(Math.random() * a.length)];
    const wait = ms => new Promise(r => setTimeout(r, window.Dex.reduceMotion ? Math.min(ms, 150) : ms));
    let rec = store.get('archive-battle', { w: 0, l: 0 });
    let me, foe, busy = true, ids = [0, 0];
    let lastRun = null;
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
        if (!$('b-nature').options.length) { $('b-nature').innerHTML = '<option value="random">RANDOM NATURE</option>' + Object.entries(NAT).map(([n, v]) => `<option value="${n}">${n}${v.length ? ` (+${v[0]} −${v[1]})` : ''}</option>`).join(''); $('b-item').innerHTML = Object.entries(ITEMS).map(([k, v]) => `<option value="${k}">${v[0]}${v[1] ? ' — ' + v[1] : ''}</option>`).join(''); }
        $('b-foe').innerHTML = '<option value="0">RANDOM OPPONENT</option>' + data.map(opt).join('');
    }

    async function build(id, scale = 1, opt = {}) {
        const d = await window.Dex.getPokemon(id);
        const b = {};
        d.stats.forEach(s => { b[s.stat.name] = s.base_stat; });
        const st = v => Math.floor(2 * v * LV / 100) + 5;
        const p = window.Dex.mon(id);
        const m = { id, p, maxhp: Math.floor(2 * b.hp * LV / 100) + LV + 10, atk: st(b.attack), def: st(b.defense), spa: st(b['special-attack']), spd: st(b['special-defense']), spe: st(b.speed), heals: 3 };
        m.ability = (d.abilities || []).map(a => a.ability.name).find(n => ABIL[n]) || '';
        if (m.ability === 'huge-power' || m.ability === 'pure-power') m.atk *= 2;
        m.nature = opt.nature || 'Hardy'; m.item = opt.item || 'none'; m.used = false;
        const [up, down] = NAT[m.nature] || [];
        if (up) { m[up] = Math.floor(m[up] * 1.1); m[down] = Math.floor(m[down] * 0.9); }
        if (m.item === 'scarf') m.spe = Math.floor(m.spe * 1.5);
        if (scale !== 1) { m.maxhp = Math.round(m.maxhp * scale); m.atk = Math.round(m.atk * scale); m.def = Math.round(m.def * scale); m.spa = Math.round(m.spa * scale); m.spd = Math.round(m.spd * scale); m.spe = Math.round(m.spe * (1 + (scale - 1) / 2)); }
        m.hp = m.maxhp;
        const cat = m.spa > m.atk ? 'special' : 'physical';
        const [t1, t2 = t1] = p.types;
        if (opt.moves && opt.moves.length) { m.moves = [...opt.moves.map(x => ({ ...x })), { name: 'Recover', heal: true }]; return m; }
        m.moves = [
            { name: TM[t1][0], type: t1, power: 90, acc: 90, cat },
            { name: TM[t2][1], type: t2, power: 65, acc: 100, cat },
            { name: 'Tackle', type: 'normal', power: 45, acc: 100, cat: 'physical' },
            { name: 'Recover', heal: true }
        ];
        return m;
    }

    function damage(att, def, mv) {
        let A = mv.cat === 'special' ? att.spa : att.atk;
        if ((att.item === 'band' && mv.cat === 'physical') || (att.item === 'specs' && mv.cat === 'special')) A = Math.floor(A * 1.5);
        const D = mv.cat === 'special' ? def.spd : def.def;
        let eff = window.Dex.types.mult(mv.type, def.p.types);
        if ((def.ability === 'levitate' && mv.type === 'ground') || (def.ability === 'flash-fire' && mv.type === 'fire') || (def.ability === 'water-absorb' && mv.type === 'water') || (def.ability === 'volt-absorb' && mv.type === 'electric')) eff = 0;
        let pw = mv.power;
        if (PINCH[att.ability] === mv.type && att.hp < att.maxhp / 3) pw *= 1.5;
        if (def.ability === 'thick-fat' && (mv.type === 'fire' || mv.type === 'ice')) pw *= 0.5;
        if (weather === 'rain') pw *= mv.type === 'water' ? 1.5 : mv.type === 'fire' ? 0.5 : 1;
        if (weather === 'sun') pw *= mv.type === 'fire' ? 1.5 : mv.type === 'water' ? 0.5 : 1;
        const stab = att.p.types.includes(mv.type) ? 1.5 : 1;
        const crit = Math.random() < 1 / 16;
        const base = (((2 * LV / 5 + 2) * pw * A / D) / 50 + 2);
        const n = eff === 0 ? 0 : Math.max(1, Math.floor(base * stab * eff * (att.item === 'lifeorb' ? 1.3 : 1) * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.15)));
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
        $(`${s}-hptxt`).textContent = `HP ${m.hp} / ${m.maxhp} · ${m.nature.toUpperCase()}${m.item !== 'none' ? ' · ' + ITEMS[m.item][0].toUpperCase() : ''}${m.ability ? ' · ' + m.ability.replace(/-/g, ' ').toUpperCase() : ''}`;
    }
    function setWeather(w, why) {
        weather = w; const el = $('b-wx'); el.hidden = w === 'clear';
        el.textContent = `${w === 'rain' ? '🌧' : w === 'sun' ? '☀' : w === 'sand' ? '🌪' : '❄'} ${WEATHERS[w][0].toUpperCase()} — ${WEATHERS[w][1]}`;
        $('arena').dataset.wx = w; if (why) log(why);
    }
    function enter(m, other) {
        if (m.ability === 'intimidate') { other.atk = Math.max(1, Math.floor(other.atk * 0.75)); log(`${nameOf(m)}'s Intimidate lowered ${nameOf(other)}'s Attack!`); }
        const w = { drizzle: 'rain', drought: 'sun', 'sand-stream': 'sand', 'snow-warning': 'hail' }[m.ability];
        if (w && weather !== w) setWeather(w, `${nameOf(m)} summoned ${WEATHERS[w][0].toLowerCase()}!`);
    }
    function paintSide(m) {
        const s = sideOf(m);
        $(`${s}-name`).textContent = nameOf(m);
        $(`${s}-name`).title = `${m.nature} nature · ${ITEMS[m.item][0]}${m.ability ? ' · ' + m.ability.replace(/-/g, ' ') + ': ' + ABIL[m.ability] : ''}`;
        $(`${s}-hptxt`).dataset.hold = `${m.nature} · ${ITEMS[m.item][0]}`;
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
        const heal = foe.moves.find(x => x.heal), atk = foe.moves.filter(x => !x.heal);
        if (heal && foe.hp < foe.maxhp * 0.3 && foe.heals > 0 && Math.random() < 0.6) return heal;
        const scored = atk.map(mv => ({ mv, v: mv.power * window.Dex.types.mult(mv.type, me.p.types) * (foe.p.types.includes(mv.type) ? 1.5 : 1) * mv.acc / 100 }));
        if (Math.random() < 0.2) return scored[Math.floor(Math.random() * scored.length)].mv;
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
        if (r.n === 0) {
            if ((def.ability === 'water-absorb' && mv.type === 'water') || (def.ability === 'volt-absorb' && mv.type === 'electric')) { def.hp = Math.min(def.maxhp, def.hp + Math.floor(def.maxhp / 4)); paintHp(def); log(`${nameOf(def)} absorbed it and healed!`); }
            else log(`It doesn't affect ${nameOf(def)}…`);
            await wait(800); return;
        }
        const before = def.hp;
        def.hp = Math.max(0, def.hp - r.n);
        if (def.hp <= 0 && def.ability === 'sturdy' && !def.sturdy && before === def.maxhp) { def.hp = 1; def.sturdy = true; log(`${nameOf(def)} endured with Sturdy!`); }
        if (def.hp <= 0 && def.item === 'sash' && !def.used && before === def.maxhp) { def.hp = 1; def.used = true; log(`${nameOf(def)} hung on with its Focus Sash!`); }
        tbox.classList.remove('hit'); void tbox.offsetWidth; tbox.classList.add('hit');
        window.Dex.sound?.play('hit');
        paintHp(def);
        if (def.hp > 0 && def.item === 'sitrus' && !def.used && def.hp < def.maxhp / 2) { def.used = true; def.hp = Math.min(def.maxhp, def.hp + Math.floor(def.maxhp * 0.25)); paintHp(def); log(`${nameOf(def)} ate its Sitrus Berry!`); }
        if (att.item === 'lifeorb' && att.hp > 0) { att.hp = Math.max(1, att.hp - Math.floor(att.maxhp * 0.1)); paintHp(att); }
        if (r.crit) log('A critical hit!');
        if (r.eff > 1) log("It's super effective!");
        else if (r.eff < 1) log("It's not very effective…");
        await wait(900);
        if (def.hp <= 0) {
            tbox.classList.add('faint');
            window.Dex.sound?.play('faint');
            log(`${nameOf(def)} fainted!`);
            if (tower && tower.nuz && tower.team.includes(def)) fallen(def);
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
        for (const m of [me, foe]) if (m.hp > 0 && ((weather === 'sand' && !m.p.types.some(t => ['rock', 'ground', 'steel'].includes(t))) || (weather === 'hail' && !m.p.types.includes('ice')))) { m.hp = Math.max(0, m.hp - Math.max(1, Math.floor(m.maxhp / 16))); paintHp(m); log(`${nameOf(m)} is buffeted by the ${WEATHERS[weather][0].toLowerCase()}!`); }
        if (me.hp <= 0 || foe.hp <= 0) { for (const m of [me, foe]) if (m.hp <= 0) { sideOf(m) && $(`${sideOf(m)}-box`).classList.add('faint'); if (tower && tower.nuz && tower.team.includes(m)) fallen(m); } }
        for (const m of [me, foe]) if (m.hp > 0 && m.item === 'leftovers') { m.hp = Math.min(m.maxhp, m.hp + Math.max(1, Math.floor(m.maxhp / 16))); paintHp(m); }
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
        try { [me, foe] = await Promise.all([build(a, 1, { nature: $('b-nature').value === 'random' ? rand(Object.keys(NAT)) : $('b-nature').value, item: $('b-item').value, moves: setFor(a) }), build(b, 1, { nature: rand(Object.keys(NAT)), item: rand(Object.keys(ITEMS)) })]); }
        catch {
            toast('Battle stats need an internet connection.');
            $('arena').hidden = true; $('battle-setup').hidden = false;
            return;
        }
        setWeather($('b-weather').value === 'random' ? rand(Object.keys(WEATHERS)) : $('b-weather').value);
        paintSide(me); paintSide(foe);
        log(`Go, ${nameOf(me)}! ${nameOf(foe)} wants to battle!`);
        enter(me, foe); enter(foe, me); paintSide(me); paintSide(foe);
        busy = false;
        paintMoves();
        window.Dex.sound?.play('ball');
    }

    /* ---------- battle tower ---------- */
    const towerHud = () => { const h = $('tw-hud'); h.hidden = !tower; if (tower && tower.gym) h.textContent = `🏟 ${tower.gym.leader.toUpperCase()}'S GYM · POKÉMON ${tower.floor} / ${tower.gym.team.length} · ${tower.team.filter(m => m.hp > 0).length} / ${tower.team.length} ALIVE`; else if (tower) h.textContent = `▲ BATTLE TOWER · FLOOR ${tower.floor}${tower.floor % 5 === 0 ? ' · BOSS' : ''} · BEST ${tbest} · ${tower.team.filter(m => m.hp > 0).length} / ${tower.team.length} ALIVE`; };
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
            try { foe = tower.gym ? await build(tower.gym.team[tower.floor - 1], 1 + 0.012 * tower.gymIdx + 0.008 * (tower.floor - 1), { nature: rand(Object.keys(NAT)), item: tower.gymIdx >= 2 ? rand(Object.keys(ITEMS)) : 'none' }) : await build(foeFor(tower.floor), scaleFor(tower.floor), { nature: rand(Object.keys(NAT)), item: tower.floor >= 3 ? rand(Object.keys(ITEMS)) : 'none' }); }
            catch { toast('The tower needs an internet connection.'); return endTower(true); }
        }
        if (!keepFoe && !tower.gym) setWeather(rand(Object.keys(WEATHERS)));
        if (!keepFoe && tower.gym) setWeather(tower.floor === 1 ? (['rain', 'sun', 'clear'][tower.gymIdx % 3]) : weather);
        paintSide(me); paintSide(foe); towerHud();
        log(keepFoe ? `Go, ${nameOf(me)}!` : tower.gym ? `${tower.gym.rival && tower.floor === 1 ? tower.gym.leader + ': "' + RIVAL[tower.gym.stage].say + '" ' : ''}${tower.gym.leader} sends out ${nameOf(foe)}!` : `Floor ${tower.floor}: ${nameOf(foe)} blocks the way!${tower.floor % 5 === 0 ? ' A BOSS!' : ''}`);
        enter(me, foe); if (!keepFoe) enter(foe, me); paintSide(me); paintSide(foe);
        busy = false; paintMoves(); window.Dex.sound?.play('ball');
    }
    async function startTower(gymIdx, rivalStage, eliteStage) {
        const gym = Number.isInteger(eliteStage) ? eliteObj(eliteStage) : Number.isInteger(rivalStage) ? rivalObj(rivalStage) : Number.isInteger(gymIdx) ? GYMS[gymIdx] : null;
        if (Number.isInteger(rivalStage)) gymIdx = rivalStage * 2;
        if (Number.isInteger(eliteStage)) gymIdx = 7 + eliteStage;
        const party = window.Dex.party.ids;
        if (!party.length) return toast('Build a party first (Team section) — you need at least one Pokémon.');
        $('battle-setup').hidden = true; $('arena').hidden = false; $('b-log').innerHTML = ''; $('b-moves').innerHTML = '<p class="pf-wait">Preparing your party…</p>';
        try { tower = { floor: 1, gym, gymIdx, nuz: !gym && $('b-nuz').checked, team: await Promise.all(party.map(id => build(id, 1, { nature: window.Dex.natureOf?.(id) || rand(Object.keys(NAT)), item: $('b-item').value, moves: setFor(id) }))) }; }
        catch { toast('Battle stats need an internet connection.'); $('arena').hidden = true; $('battle-setup').hidden = false; return; }
        await towerFloor(0);
    }
    function towerAfter() {
        if (foe.hp <= 0) {
            if (tower.gym) {
                if (tower.floor >= tower.gym.team.length) return gymWin();
                log(`${tower.gym.leader}'s ${nameOf(foe)} is down!`); window.Dex.sound?.force('ok');
                tower.floor++; towerHud(); pickButtons(`NEXT: POKÉMON ${tower.floor}`); tower.mode = 'next'; return;
            }
            log(`Floor ${tower.floor} cleared!`);
            window.Dex.sound?.force('ok');
            tbest = Math.max(tbest, tower.floor); store.set('archive-tower', { best: tbest }); $('tw-best').textContent = tbest;
            tower.floor++;
            tower.team.forEach(m => { if (m.hp > 0) m.hp = Math.min(m.maxhp, m.hp + Math.floor(m.maxhp * 0.25)); });
            towerHud(); pickButtons(`CLIMB TO FLOOR ${tower.floor}`); tower.mode = 'next';
        } else if (tower.team.some(m => m.hp > 0)) { pickButtons('SEND IN'); tower.mode = 'swap'; }
        else if (tower.gym) endGym(false);
        else endTower(false);
    }
    function rivalWin() {
        const g = tower.gym, s = g.stage;
        if (s + 1 > rivalDone) { rivalDone = s + 1; store.set('archive-rival', rivalDone); }
        log(`${g.leader}: "${s === 4 ? 'I lost... you really are the best.' : 'Hmph! Next time I\'ll win.'}"`);
        window.Dex.sound?.force('ribbon'); toast('⚔ Rival defeated!', 4000);
        document.dispatchEvent(new CustomEvent('dex:rival', { detail: { stage: s } }));
        tower = null; paintGyms();
        $('b-moves').innerHTML = '<button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>';
        $('tw-hud').hidden = false; $('tw-hud').textContent = `⚔ RIVAL BEATEN — ${rivalDone} / ${RIVAL.length}`;
    }
    function eliteWin() {
        const g = tower.gym, s = g.stage;
        if (s + 1 > eliteDone) { eliteDone = s + 1; store.set('archive-elite', eliteDone); }
        const last = s === ELITE.length - 1;
        log(last ? `${g.leader}: "You are the new Champion!"` : `${g.leader} is defeated!`);
        window.Dex.sound?.force('ribbon'); toast(last ? '🏆 YOU ARE THE CHAMPION!' : `🎖 ${g.leader} defeated!`, 5000);
        if (last) window.Dex.addStars?.(3);
        document.dispatchEvent(new CustomEvent('dex:elite', { detail: { stage: s, champion: last } }));
        tower = null; paintGyms();
        $('b-moves').innerHTML = (!last ? `<button type="button" class="b-move" data-elite-go="${s + 1}"><b>NEXT</b><small>${ELITE[s + 1].leader.toUpperCase()}</small></button>` : '') + '<button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>';
        $('tw-hud').hidden = false; $('tw-hud').textContent = last ? '🏆 CHAMPION OF THE INDIGO PLATEAU' : `🎖 ELITE FOUR ${eliteDone} / 4`;
    }
    function gymWin() {
        if (tower.gym.elite) return eliteWin();
        if (tower.gym.rival) return rivalWin();
        const g = tower.gym, i = tower.gymIdx;
        if (!gyms.includes(g.id)) { gyms.push(g.id); store.set('archive-gyms', gyms); }
        log(`${g.leader} is defeated! You earned the ${g.id.toUpperCase()} badge!`);
        window.Dex.sound?.force('ok'); toast(`🏅 ${g.id.toUpperCase()} BADGE earned!`, 4000);
        document.dispatchEvent(new CustomEvent('dex:gym', { detail: { badge: g.id, idx: i } }));
        tower = null; paintGyms();
        $('b-moves').innerHTML = (i < 7 ? `<button type="button" class="b-move" data-gym-go="${i + 1}"><b>NEXT GYM</b><small>${GYMS[i + 1].leader.toUpperCase()} · ${GYMS[i + 1].type.toUpperCase()}</small></button>` : '') + '<button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>';
        $('tw-hud').hidden = false; $('tw-hud').textContent = `🏅 ${g.leader.toUpperCase()} DEFEATED — ${gyms.length} / 8 BADGES`;
    }
    function endGym() {
        const g = tower.gym, i = tower.gymIdx;
        if (g.elite) {
            log(`${g.leader} wins this time. Train up and try again!`); window.Dex.sound?.force('bad'); tower = null;
            $('b-moves').innerHTML = `<button type="button" class="b-move" data-elite-go="${g.stage}"><b>REMATCH</b><small>${g.leader.toUpperCase()}</small></button><button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>`;
            $('tw-hud').hidden = false; $('tw-hud').textContent = `🏟 LOST TO ${g.leader.toUpperCase()}`; return;
        }
        if (g.rival) {
            const s = g.stage; log('Rival Blue: "Ha! Too easy. Come back when you are stronger."'); window.Dex.sound?.force('bad'); tower = null;
            $('b-moves').innerHTML = `<button type="button" class="b-move" data-rival-go="${s}"><b>REMATCH</b><small>RIVAL BLUE</small></button><button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>`;
            $('tw-hud').hidden = false; $('tw-hud').textContent = '⚔ LOST TO YOUR RIVAL'; return;
        }
        log(`${g.leader} wins this time. Train up and try again!`); window.Dex.sound?.force('bad');
        tower = null;
        $('b-moves').innerHTML = `<button type="button" class="b-move" data-gym-go="${i}"><b>REMATCH</b><small>${g.leader.toUpperCase()}</small></button><button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>`;
        $('tw-hud').hidden = false; $('tw-hud').textContent = `🏟 LOST TO ${g.leader.toUpperCase()}`;
    }
    function paintRival() {
        let box = $('rival-box');
        if (!box) { box = document.createElement('div'); box.id = 'rival-box'; box.className = 'gym'; $('gym-list').after(box); }
        const next = Math.min(rivalDone, RIVAL.length - 1), need = next * 2, ok = gyms.length >= need, all = rivalDone >= RIVAL.length;
        box.innerHTML = `<b>RIVAL BLUE</b><small>PALLET TOWN · FIGHT ${Math.min(rivalDone + 1, RIVAL.length)} OF ${RIVAL.length}${all ? ' · ALL BEATEN ✔' : ''}</small>` +
            `<button type="button" class="btn-sm" data-rival-go="${next}" ${ok ? '' : 'disabled'}>${all ? '✔ REMATCH' : ok ? 'BATTLE' : `🔒 NEEDS ${need} BADGES`}</button>`;
    }
    function paintElite() {
        let box = $('elite-box');
        if (!box) { box = document.createElement('div'); box.id = 'elite-box'; box.className = 'gyms-wrap elite'; $('rival-box').after(box); }
        const unlocked = gyms.length >= 8;
        box.innerHTML = `<h3 class="lb-h">ELITE FOUR &amp; CHAMPION ${unlocked ? '' : '🔒 (NEEDS 8 BADGES)'}</h3><div class="gym-list">` + ELITE.map((e, i) => {
            const done = i < eliteDone, open = unlocked && i <= eliteDone;
            return `<div class="gym${done ? ' done' : ''}"><b>${esc(e.leader.toUpperCase())}</b><small>${esc(e.city)} · <span class="tag t-${e.type}">${e.type.toUpperCase()}</span></small><button type="button" class="btn-sm" data-elite-go="${i}" ${open ? '' : 'disabled'}>${done ? '✔ REMATCH' : open ? 'CHALLENGE' : '🔒 LOCKED'}</button></div>`;
        }).join('') + '</div>';
    }
    function paintGyms() {
        paintRival(); paintElite();
        $('gym-list').innerHTML = GYMS.map((g, i) => {
            const done = gyms.includes(g.id), open = i === 0 || gyms.includes(GYMS[i - 1].id);
            return `<div class="gym${done ? ' done' : ''}"><b>${esc(g.leader.toUpperCase())}</b><small>${esc(g.city)} · <span class="tag t-${g.type}">${g.type.toUpperCase()}</span></small>` +
                `<span class="gym-team">${g.team.map(id => `<img width="40" height="40" loading="lazy" crossorigin="anonymous" src="${art(id)}" alt="${esc(window.Dex.mon(id).name)}">`).join('')}</span>` +
                `<button type="button" class="btn-sm" data-gym-go="${i}" ${open ? '' : 'disabled'}>${done ? '✔ REMATCH' : open ? 'CHALLENGE' : '🔒 BEAT THE ONE BEFORE'}</button></div>`;
        }).join('');
        $('gym-count').textContent = `${gyms.length} / 8`;
    }
    const grave = () => store.get('archive-grave', []);
    function fallen(m) {
        const g = grave(); if (!g.includes(m.id)) { g.push(m.id); store.set('archive-grave', g); }
        if (window.Dex.party.has(m.id)) window.Dex.party.toggle(m.id);
        log(`${nameOf(m)} is gone for good…`); paintGrave();
    }
    function paintGrave() {
        const g = grave(), el = $('tw-grave');
        el.hidden = !g.length;
        el.innerHTML = g.length ? `🪦 <b>FALLEN</b> ${g.map(id => `<span title="${esc(window.Dex.mon(id).name)}">${esc(window.Dex.mon(id).name)}</span>`).join(' · ')} <button type="button" class="btn-sm" id="tw-revive">REVIVE ALL</button>` : '';
    }
    function endTower(aborted) {
        if (tower.gym) return endGym();
        const floors = aborted ? Math.max(0, tower.floor - 1) : tower.floor - 1;
        log(`The run ends on floor ${tower.floor}. You cleared ${floors}.`);
        window.Dex.sound?.force('bad');
        document.dispatchEvent(new CustomEvent('dex:tower', { detail: { floors } }));
        $('b-moves').innerHTML = '<button type="button" class="b-move" data-act="tower-again"><b>CLIMB AGAIN</b><small>SAME PARTY, FLOOR 1</small></button><button type="button" class="b-move" data-act="tower-card"><b>⬇ SAVE RUN CARD</b><small>SHARE YOUR CLIMB</small></button><button type="button" class="b-move" data-act="new"><b>LEAVE</b><small>BACK TO SETUP</small></button>';
        lastRun = { floors, ids: tower.team.map(m => m.id) };
        const keepHud = floors; tower = null; $('tw-hud').hidden = false; $('tw-hud').textContent = `▲ RUN OVER · ${keepHud} FLOOR${keepHud === 1 ? '' : 'S'} CLEARED · BEST ${tbest}`;
    }
    /* ---------- choose your own moves ---------- */
    const mvCache = new Map();
    async function moveInfo(name) {
        if (!mvCache.has(name)) mvCache.set(name, window.Dex.fetchJSON(`https://pokeapi.co/api/v2/move/${name}`).then(m => ({ name: m.name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), type: m.type.name, power: m.power, acc: m.accuracy || 100, cat: m.damage_class.name })).catch(e => { mvCache.delete(name); throw e; }));
        return mvCache.get(name);
    }
    async function openPicker() {
        const id = +$('b-me').value, box = $('mv-pick'); box.hidden = false;
        box.innerHTML = '<p class="pf-wait">Loading this Pokémon\'s moves…</p>';
        try {
            const d = await window.Dex.getPokemon(id);
            const names = d.moves.filter(m => m.version_group_details.some(v => v.move_learn_method.name === 'level-up')).map(m => m.move.name).slice(0, 70);
            const out = []; const q = [...names];
            await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { const n = q.shift(); try { const i = await moveInfo(n); if (i.power && i.cat !== 'status') out.push(i); } catch { /* skip */ } } }));
            out.sort((a, b) => b.power - a.power);
            const cur = (setFor(id) || []).map(m => m.name);
            box.innerHTML = `<b>${esc(window.Dex.mon(id).name.toUpperCase())} — PICK UP TO 4 MOVES</b><div class="mv-grid">${out.map(m => `<label class="mv-opt t-${m.type}"><input type="checkbox" value="${esc(m.name)}" ${cur.includes(m.name) ? 'checked' : ''}><span><b>${esc(m.name.toUpperCase())}</b><small>${m.type.toUpperCase()} · ${m.cat.toUpperCase()} · PWR ${m.power} · ACC ${m.acc}</small></span></label>`).join('') || '<p>No damaging moves found.</p>'}</div>` +
                `<div class="mv-actions"><button type="button" class="btn-sm" id="mv-save">SAVE MOVES</button><button type="button" class="btn-sm" id="mv-reset">USE DEFAULTS</button><button type="button" class="btn-sm" id="mv-close">CLOSE</button><small id="mv-note" role="status"></small></div>`;
            const boxes = () => [...box.querySelectorAll('input[type=checkbox]')];
            box.onchange = () => { const n = boxes().filter(c => c.checked).length; boxes().forEach(c => { if (!c.checked) c.disabled = n >= 4; }); $('mv-note').textContent = `${n} / 4 chosen`; };
            box.onchange();
            $('mv-save').onclick = () => { const pick = boxes().filter(c => c.checked).map(c => out.find(m => m.name === c.value)); const all = sets(); if (pick.length) all[id] = pick; else delete all[id]; store.set('archive-moveset', all); toast(pick.length ? 'Moves saved for this Pokémon.' : 'Back to default moves.'); box.hidden = true; };
            $('mv-reset').onclick = () => { const all = sets(); delete all[id]; store.set('archive-moveset', all); toast('Back to default moves.'); box.hidden = true; };
            $('mv-close').onclick = () => { box.hidden = true; };
        } catch { box.innerHTML = '<p>Moves need an internet connection.</p>'; }
    }
    $('b-pickmoves').addEventListener('click', openPicker);
    $('b-me').addEventListener('change', () => { $('mv-pick').hidden = true; });

    $('b-tower').addEventListener('click', () => startTower());
    document.addEventListener('click', e => { const g = e.target.closest('[data-gym-go]'); if (g && !g.disabled) startTower(+g.dataset.gymGo); const r = e.target.closest('[data-rival-go]'); if (r && !r.disabled) startTower(undefined, +r.dataset.rivalGo); const el = e.target.closest('[data-elite-go]'); if (el && !el.disabled) startTower(undefined, undefined, +el.dataset.eliteGo); });
    paintGyms();
    $('tw-grave').addEventListener('click', e => { if (e.target.id === 'tw-revive') { store.set('archive-grave', []); paintGrave(); toast('Everyone is back — add them to your party again.'); } });
    paintGrave();
    $('tw-best').textContent = tbest;
    $('b-moves').addEventListener('click', e => {
        const p = e.target.closest('[data-pick]'); if (p && tower) { const swap = tower.mode === 'swap'; towerFloor(+p.dataset.pick, swap); }
        else if (e.target.closest('[data-act="tower-again"]')) startTower();
        else if (e.target.closest('[data-act="tower-card"]') && lastRun) window.Dex.saveTowerCard(lastRun.floors, lastRun.ids, tbest);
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
    window.Dex.battleLib = { build, damage, moveInfo, NAT, ITEMS, TM, rand, setFor, sets: () => sets() };
})();
