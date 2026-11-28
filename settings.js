'use strict';
/* One settings dialog: sound, music, volume, theme, language, motion, text size, contrast, catch dimming. */
(function () {
    const { $, store, toast } = window.Dex;
    const root = document.documentElement;
    const dlg = $('settings'), body = $('settings-body');
    const S = Object.assign({ motion: 'auto', text: 100, contrast: false, dim: false }, store.get('archive-settings', {}));
    const save = () => store.set('archive-settings', S);

    function apply() {
        const rm = S.motion === 'reduce' || (S.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
        window.Dex.reduceMotion = rm; root.classList.toggle('rm', rm);
        root.style.zoom = S.text === 100 ? '' : String(S.text / 100);
        root.classList.toggle('hc', !!S.contrast); root.classList.toggle('dim-catch', !!S.dim);
    }
    apply();

    const row = (label, inner, id) => `<div class="st-row"><label${id ? ` for="${id}"` : ''}>${label}</label><div class="st-ctl">${inner}</div></div>`;
    const opts = (list, cur) => list.map(([v, n]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${n}</option>`).join('');

    function build() {
        const lang = window.Dex.lang?.() || store.get('archive-lang', 'en');
        body.innerHTML = `<h3 class="st-h">⚙ SETTINGS</h3>
            <div class="st-group"><h4>SOUND</h4>
                ${row('SOUND EFFECTS', '<span id="st-sound-slot"></span>')}
                ${row('MUSIC', '<span id="st-music-slot"></span>')}
                ${row('MUSIC VOLUME', `<input id="st-vol" type="range" min="0" max="100" value="${Math.round((window.Dex.music?.volume ?? 0.5) * 100)}" aria-label="Music volume">`, 'st-vol')}
            </div>
            <div class="st-group"><h4>DISPLAY</h4>
                ${row('THEME', '<span id="st-theme-slot"></span>')}
                ${row('TEXT SIZE', `<select id="st-text">${opts([[100, 'Normal'], [115, 'Large'], [130, 'Extra large']], S.text)}</select>`, 'st-text')}
                ${row('MOTION', `<select id="st-motion">${opts([['auto', 'Follow my device'], ['reduce', 'Reduce motion'], ['full', 'Full animation']], S.motion)}</select>`, 'st-motion')}
                ${row('HIGH CONTRAST', `<input id="st-hc" type="checkbox"${S.contrast ? ' checked' : ''}>`, 'st-hc')}
                ${row('DIM THE CATCH SCENE', `<input id="st-dim" type="checkbox"${S.dim ? ' checked' : ''}>`, 'st-dim')}
            </div>
            <div class="st-group"><h4>LANGUAGE</h4>
                ${row('POKÉDEX LANGUAGE', `<select id="st-lang">${opts(window.Dex.LANGS || [['en', 'English']], lang)}</select>`, 'st-lang')}
            </div>
            <div class="st-group"><h4>DATA</h4>
                ${row('TRAINER SAVE FILE', '<a class="btn-sm" href="#trainer" id="st-save">OPEN TRAINER CARD</a>')}
            </div>`;
        $('st-sound-slot').append($('sound')); $('st-music-slot').append($('music')); $('st-theme-slot').append($('theme'));
    }
    function park() { $('quick-controls').append($('sound'), $('theme')); const m = $('music'); if (m) $('quick-controls').append(m); }

    $('settings-btn').addEventListener('click', () => { build(); dlg.showModal(); });
    const closeIt = () => { dlg.close(); };
    $('settings-close').addEventListener('click', closeIt);
    dlg.addEventListener('close', park);
    dlg.addEventListener('click', e => { if (e.target === dlg) closeIt(); if (e.target.id === 'st-save') closeIt(); });
    body.addEventListener('input', e => { if (e.target.id === 'st-vol') window.Dex.music?.setVolume(e.target.value / 100); });
    body.addEventListener('change', e => {
        const id = e.target.id;
        if (id === 'st-text') S.text = +e.target.value;
        else if (id === 'st-motion') S.motion = e.target.value;
        else if (id === 'st-hc') S.contrast = e.target.checked;
        else if (id === 'st-dim') S.dim = e.target.checked;
        else if (id === 'st-lang') { store.set('archive-lang', e.target.value); document.dispatchEvent(new CustomEvent('dex:lang', { detail: { lang: e.target.value } })); toast('Language updated.'); return; }
        else return;
        save(); apply();
    });
    park();
})();
