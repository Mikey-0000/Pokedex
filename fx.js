'use strict';
/* Delight layer: Pikachu's Thunderbolt, hero parallax, scroll progress, back-to-top Poké Ball,
   section reveals and a classic cheat code. Everything respects prefers-reduced-motion. */
(function () {
    const { $, store, toast, art, reduceMotion } = window.Dex;
    const sound = () => window.Dex.sound;

    /* ---------- Pikachu: tap for Thunderbolt ---------- */
    const hero = $('home');
    const heroArt = hero.querySelector('.hero-art');
    let zaps = store.get('archive-zaps', 0) | 0;

    function thunderbolt() {
        zaps++;
        store.set('archive-zaps', zaps);
        sound()?.play('thunder');
        if (sound()?.on) sound().cry(25, true);

        if (!reduceMotion) {
            hero.classList.remove('zap');
            void hero.offsetWidth; // restart the animation
            hero.classList.add('zap');
            const flash = document.createElement('div');
            flash.className = 'flash';
            document.body.appendChild(flash);
            setTimeout(() => flash.remove(), 520);
            for (let i = 0; i < 9; i++) {
                const bolt = document.createElement('i');
                bolt.className = 'bolt';
                const angle = (Math.PI * 2 * i) / 9 + Math.random() * 0.5;
                const dist = 90 + Math.random() * 130;
                bolt.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
                bolt.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
                bolt.style.setProperty('--r', Math.round(Math.random() * 60 - 30) + 'deg');
                heroArt.appendChild(bolt);
                setTimeout(() => bolt.remove(), 650);
            }
        }
        document.dispatchEvent(new CustomEvent('dex:zap', { detail: { zaps } }));
        const lines = ['PIKA PIKA!', 'PIKACHUUU!', 'PI-KA-CHU!', 'CHAAAA!'];
        const milestone = zaps % 10 === 0 ? `  ★ ${zaps} ZAPS — FULLY CHARGED!` : '';
        toast(`⚡ ${lines[zaps % lines.length]}  THUNDERBOLT × ${zaps}${milestone}`);
    }
    $('pika-btn').addEventListener('click', () => { if (!window.Dex.heroPika || window.Dex.heroPika()) thunderbolt(); });

    /* ---------- hero parallax ---------- */
    if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        hero.addEventListener('pointermove', e => {
            const r = hero.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            heroArt.style.setProperty('--px', (x * 28).toFixed(1) + 'px');
            heroArt.style.setProperty('--py', (y * 20).toFixed(1) + 'px');
        });
        hero.addEventListener('pointerleave', () => {
            heroArt.style.setProperty('--px', '0px');
            heroArt.style.setProperty('--py', '0px');
        });
    }

    /* ---------- scroll progress & back-to-top ---------- */
    const toTop = $('to-top');
    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const max = document.documentElement.scrollHeight - innerHeight;
            document.documentElement.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
            toTop.hidden = scrollY < 700;
            ticking = false;
        });
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', () => {
        sound()?.play('ball');
        scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    /* ---------- reveal sections as they scroll in ---------- */
    if (!reduceMotion && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
            for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        }, { rootMargin: '0px 0px -8% 0px' });
        document.querySelectorAll('main > section:not(#home)').forEach(s => { s.classList.add('reveal'); io.observe(s); });
    }

    /* ---------- cheat code: ↑ ↑ ↓ ↓ ← → ← → B A ---------- */
    const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let progress = 0;
    document.addEventListener('keydown', e => {
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        progress = key === code[progress] ? progress + 1 : (key === code[0] ? 1 : 0);
        if (progress === code.length) { progress = 0; rain(); document.dispatchEvent(new CustomEvent('dex:code')); }
    });

    function rain() {
        toast('↑↑↓↓←→←→ B A — CODE ACCEPTED! POKÉ BALLS ×999');
        sound()?.force('ok');
        if (reduceMotion) return;
        for (let i = 0; i < 28; i++) {
            const img = document.createElement('img');
            img.className = 'rain';
            img.alt = '';
            img.src = art(1 + Math.floor(Math.random() * 151));
            img.style.cssText = `left:${Math.random() * 96}%;width:${60 + Math.random() * 60}px;animation-duration:${3 + Math.random() * 3}s;animation-delay:${Math.random() * 1.6}s;--r:${Math.round(Math.random() * 360)}deg`;
            document.body.appendChild(img);
            setTimeout(() => img.remove(), 7500);
        }
    }

    console.log('%c ポケモン図鑑 %c Gotta catch \'em all — try ↑↑↓↓←→←→BA ', 'background:#b62930;color:#fff;padding:4px 8px;font-weight:bold', 'color:#b62930');
})();
