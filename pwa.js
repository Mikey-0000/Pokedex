'use strict';
/* App polish: install button, manual update check and an "installed" note. */
(function () {
    const { toast } = window.Dex;
    let deferred = null;
    const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; const b = document.getElementById('st-install'); if (b) b.hidden = false; });
    window.addEventListener('appinstalled', () => { deferred = null; toast('📲 Installed! Find it on your home screen.'); });
    window.Dex.pwa = { canInstall: () => !!deferred, installed: standalone };
    document.addEventListener('click', async e => {
        if (e.target.id === 'st-install' && deferred) { deferred.prompt(); try { await deferred.userChoice; } catch { /* ignore */ } deferred = null; e.target.hidden = true; }
        else if (e.target.id === 'st-update') {
            const note = document.getElementById('st-pwa-note');
            try {
                if (!window.Dex.swReg) throw new Error('none');
                await window.Dex.swReg.update();
                if (note) note.textContent = 'Checked — if a new version exists you will be asked to reload.';
            } catch { if (note) note.textContent = 'Updates are checked automatically when online.'; }
        }
    });
})();
