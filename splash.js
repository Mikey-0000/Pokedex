'use strict';
/* Poké Ball boot screen: the ball wobbles, then the screen splits open.
   Shown once per browser session; skipped for reduced-motion users. Click or press a key to skip. */
(function () {
    const boot = document.getElementById('boot');
    if (!boot) return;
    const finish = () => boot.remove();
    if (window.Dex.reduceMotion || document.documentElement.classList.contains('no-boot')) return finish();
    try { sessionStorage.setItem('boot', '1'); } catch { /* ignore */ }

    let opened = false;
    const open = () => {
        if (opened) return;
        opened = true;
        window.Dex.sound?.play('ball');
        boot.classList.add('open');
        setTimeout(finish, 950);
    };
    setTimeout(open, 1800);
    boot.addEventListener('click', open);
    document.addEventListener('keydown', open, { once: true });
})();
