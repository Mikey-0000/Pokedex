'use strict';
/* Looping 8-bit background tracks that change with the section you are reading. Off by default. */
(function () {
    const { $, store, toast } = window.Dex;
    const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    /* note string: letter, optional #/b, octave, then length in 8ths ("C4:2"); "-:2" is a rest */
    const hz = n => { if (n[0] === '-') return 0; const m = n.match(/^([A-G])([#b]?)(\d)$/); return 440 * Math.pow(2, (N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12); };
    const parse = s => s.trim().split(/\s+/).map(x => { const [n, l] = x.split(':'); return [hz(n), +l || 1]; });
    const TRACKS = {
        town: { bpm: 112, lead: 'E4:2 G4:2 C5:2 G4:2 A4:2 C5:2 E5:4 D5:2 B4:2 G4:2 B4:2 C5:4 -:4 E4:2 G4:2 C5:2 G4:2 F4:2 A4:2 C5:4 B4:2 G4:2 D4:2 G4:2 C4:4 -:4', bass: 'C3:4 G2:4 A2:4 E3:4 F2:4 C3:4 G2:4 C3:4 C3:4 G2:4 F2:4 C3:4 F2:4 G2:4 C3:4 -:4' },
        battle: { bpm: 160, lead: 'A4:1 A4:1 C5:1 A4:1 E5:2 D5:2 A4:1 A4:1 C5:1 A4:1 G5:2 E5:2 F5:1 F5:1 A5:1 F5:1 E5:2 D5:2 C5:1 D5:1 E5:1 C5:1 A4:4', bass: 'A2:2 A2:2 A2:2 A2:2 A2:2 A2:2 A2:2 A2:2 F2:2 F2:2 F2:2 F2:2 E2:2 E2:2 A2:2 A2:2' },
        catch: { bpm: 100, lead: 'G4:2 C5:2 E5:2 C5:2 D5:2 B4:2 G4:4 A4:2 D5:2 F5:2 D5:2 E5:2 C5:2 G4:4', bass: 'C3:4 C3:4 G2:4 G2:4 D3:4 D3:4 C3:4 G2:4' },
        quiz: { bpm: 132, lead: 'C5:1 E5:1 G5:1 E5:1 C5:1 E5:1 G5:2 D5:1 F5:1 A5:1 F5:1 D5:1 F5:1 A5:2 E5:1 G5:1 B5:1 G5:1 C6:4 -:4', bass: 'C3:2 G3:2 C3:2 G3:2 D3:2 A3:2 D3:2 A3:2 E3:2 B3:2 C3:4 -:4' },
        calm: { bpm: 84, lead: 'E5:4 D5:4 C5:4 D5:4 E5:4 E5:4 E5:8 D5:4 D5:4 D5:8 E5:4 G5:4 G5:8', bass: 'C3:8 G2:8 C3:8 G2:8 C3:8 G2:8' }
    };
    const MAP = { battle: 'battle', catch: 'catch', quiz: 'quiz', hilo: 'quiz', hunt: 'catch', cries: 'calm', map: 'calm', about: 'calm', trainer: 'calm', badges: 'calm', living: 'calm' };

    let vol = Math.min(1, Math.max(0, +store.get('archive-musicvol', 0.5))), on = !!store.get('archive-music', false), ctx = null, master = null, cur = 'town', timer = 0, next = 0, i = [0, 0], lead = null, bass = null, visible = false;
    const trackFor = id => MAP[id] || 'town';

    function ensure() {
        if (ctx) return ctx.state === 'suspended' ? (ctx.resume(), ctx) : ctx;
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination); return ctx;
    }
    function note(f, t, d, type, vol) {
        if (!f) return;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.95);
        o.connect(g).connect(master); o.start(t); o.stop(t + d);
    }
    function setTrack(name) {
        const t = TRACKS[name]; lead = parse(t.lead); bass = parse(t.bass); i = [0, 0]; cur = name; next = ctx ? ctx.currentTime + 0.08 : 0;
    }
    function pump() {
        if (!on || !ctx) return;
        const eighth = 60 / TRACKS[cur].bpm / 2, ahead = ctx.currentTime + 0.4;
        /* each voice keeps its own clock so uneven loop lengths still line up bar by bar */
        pump.t = pump.t || [next, next];
        for (let v = 0; v < 2; v++) {
            const seq = v ? bass : lead;
            while (pump.t[v] < ahead) {
                const [f, len] = seq[i[v] % seq.length]; const d = len * eighth;
                note(f, pump.t[v], d, v ? 'triangle' : 'square', v ? 0.09 : 0.035);
                pump.t[v] += d; i[v]++;
            }
        }
    }
    function start() { if (!ensure()) return; setTrack(cur); pump.t = null; clearInterval(timer); timer = setInterval(pump, 120); pump(); }
    function stop() { clearInterval(timer); timer = 0; pump.t = null; if (ctx && master) { master.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => { try { ctx.suspend(); master.gain.value = vol; } catch {} }, 300); } }
    function switchTo(name) { if (name === cur) return; cur = name; if (on && ctx) { pump.t = null; setTrack(name); } }

    const btn = document.createElement('button');
    btn.id = 'music'; btn.type = 'button'; btn.className = 'ghost'; btn.title = 'Toggle looping 8-bit background music';
    $('sound').after(btn);
    function paint() { btn.textContent = on ? '♫ MUSIC: ON' : '♫ MUSIC: OFF'; btn.setAttribute('aria-pressed', on); }
    btn.addEventListener('click', () => { on = !on; store.set('archive-music', on); paint(); if (on) { start(); toast('♫ Music on — it follows the section you are in.'); } else stop(); });
    paint();
    document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) { clearInterval(timer); ctx?.suspend(); } else { ctx?.resume(); pump.t = null; setTrack(cur); timer = setInterval(pump, 120); } });

    const vis = new Map();
    const io = new IntersectionObserver(es => {
        es.forEach(e => vis.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
        let best = '', r = 0.15; vis.forEach((v, k) => { if (v > r) { r = v; best = k; } });
        if (best) switchTo(trackFor(best));
    }, { threshold: [.15, .4, .7] });
    document.querySelectorAll('main section[id], section[id]').forEach(s => io.observe(s));
    /* browsers only allow audio after a gesture: resume on the first tap if the saved setting is on */
    if (on) addEventListener('pointerdown', function once() { removeEventListener('pointerdown', once); if (on) start(); }, { once: true });
    window.Dex.music = { get on() { return on; }, track: () => cur, get volume() { return vol; }, setVolume(v) { vol = Math.min(1, Math.max(0, +v)); store.set('archive-musicvol', vol); if (master) master.gain.value = vol; } };
})();
