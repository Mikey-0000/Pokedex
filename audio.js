'use strict';
/* ==========================================================================
   8-bit sound engine — tiny Web Audio synth + Pokémon cries from PokéAPI.
   Sound is OFF by default and remembered once the visitor turns it on.
   ========================================================================== */
(function () {
    const { $, store, toast } = window.Dex;
    let ctx = null;
    let on = !!store.get('archive-sound', false);

    function audio() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }

    function tone(freq, start, dur, type = 'square', vol = 0.045, slideTo) {
        const c = audio();
        if (!c) return;
        const t = c.currentTime + start;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(c.destination);
        osc.start(t);
        osc.stop(t + dur + 0.03);
    }

    function noise(dur, vol = 0.12) {
        const c = audio();
        if (!c) return;
        const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        const src = c.createBufferSource();
        const gain = c.createGain();
        gain.gain.value = vol;
        src.buffer = buf;
        src.connect(gain).connect(c.destination);
        src.start();
    }

    const sfx = {
        select: () => { tone(660, 0, 0.05); tone(990, 0.05, 0.07); },
        open: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.055, 0.09)),
        fav: () => { tone(784, 0, 0.08); tone(1175, 0.08, 0.2, 'triangle', 0.08); },
        unfav: () => { tone(440, 0, 0.08); tone(294, 0.07, 0.14); },
        ok: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.12, 'square', 0.05)),
        bad: () => { tone(200, 0, 0.18, 'sawtooth', 0.05, 90); },
        ball: () => { tone(300, 0, 0.12, 'square', 0.05, 900); tone(900, 0.12, 0.06); },
        hit: () => { noise(0.12, 0.15); tone(180, 0, 0.12, 'square', 0.06, 70); },
        faint: () => { tone(500, 0, 0.5, 'triangle', 0.07, 60); },
        hatch: () => { [392, 523, 659, 523, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.14, 'triangle', 0.07)); },
        cheer: () => { noise(0.5, 0.05); [659, 784, 988].forEach((f, i) => tone(f, i * 0.06, 0.3, 'square', 0.03)); },
        ribbon: () => { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.18, 'square', 0.05)); },
        thunder: () => { noise(0.35); tone(1400, 0, 0.25, 'sawtooth', 0.05, 120); tone(90, 0.05, 0.3, 'square', 0.06); }
    };

    const sound = {
        get on() { return on; },
        play(name) { if (on) sfx[name]?.(); },
        force(name) { sfx[name]?.(); },
        set(value) {
            on = value;
            store.set('archive-sound', on);
            paint();
            if (on) sfx.ok();
        },
        cry(id, quiet = false) {
            const a = new Audio(`https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`);
            a.volume = 0.4;
            a.play().catch(() => { if (!quiet) toast('Cry unavailable in this browser.'); });
            return a;
        }
    };
    Dex.sound = sound;

    const btn = $('sound');
    function paint() {
        btn.textContent = on ? '♪ SOUND: ON' : '♪ SOUND: OFF';
        btn.setAttribute('aria-pressed', on);
    }
    btn.addEventListener('click', () => sound.set(!on));
    paint();

    document.addEventListener('dex:fav', e => sound.play(e.detail.on ? 'fav' : 'unfav'));
    document.addEventListener('click', e => {
        if (e.target.closest('[data-save]') || e.target.closest('#sound')) return;
        if (e.target.closest('[data-open]')) sound.play('open');
        else if (e.target.closest('button, nav a, .button')) sound.play('select');
    });
})();
