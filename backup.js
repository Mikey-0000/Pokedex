'use strict';
/* Backup / restore: all progress (archive-* keys) as a downloadable file or a copyable code, so it can move between devices without an account. */
(function () {
    const { $, toast } = window.Dex;
    const SKIP = new Set(['archive-stats']);   /* rebuildable cache */
    const MAX = 400000;
    const snapshot = () => {
        const out = {};
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k.startsWith('archive-') || SKIP.has(k)) continue;
            const v = localStorage.getItem(k);
            if (v != null && v.length <= MAX) out[k] = v;
        }
        return { app: 'pokedex', v: 1, saved: new Date().toISOString(), data: out };
    };
    const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    async function toCode(obj) {
        const raw = new TextEncoder().encode(JSON.stringify(obj));
        if (!('CompressionStream' in window)) return 'PKX0.' + b64(raw);
        const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
        return 'PKX1.' + b64(new Uint8Array(buf));
    }
    async function fromCode(code) {
        code = code.trim();
        const [tag, body] = [code.slice(0, 5), code.slice(5)];
        let bytes = unb64(body);
        if (tag === 'PKX1.') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
        else if (tag !== 'PKX0.') throw new Error('tag');
        return JSON.parse(new TextDecoder().decode(bytes));
    }
    function apply(obj) {
        if (!obj || obj.app !== 'pokedex' || typeof obj.data !== 'object') throw new Error('shape');
        const keys = Object.keys(obj.data).filter(k => k.startsWith('archive-') && typeof obj.data[k] === 'string' && obj.data[k].length <= MAX && !SKIP.has(k));
        if (!keys.length) throw new Error('empty');
        if (!confirm(`Restore ${keys.length} saved items from this backup? It replaces the progress on this device.`)) return false;
        keys.forEach(k => localStorage.setItem(k, obj.data[k]));
        return true;
    }
    const msg = t => { const m = $('st-bk-msg'); if (m) m.textContent = t; toast(t); };

    document.addEventListener('click', async e => {
        const id = e.target.id;
        try {
            if (id === 'st-export') {
                const blob = new Blob([JSON.stringify(snapshot(), null, 1)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = Object.assign(document.createElement('a'), { href: url, download: `pokedex-backup-${new Date().toISOString().slice(0, 10)}.json` });
                document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
                msg('Backup file downloaded.');
            } else if (id === 'st-copycode') {
                const code = await toCode(snapshot());
                try { await navigator.clipboard.writeText(code); msg(`Code copied (${code.length} characters). Paste it on your other device.`); }
                catch { $('st-code').value = code; $('st-code').select(); msg('Copy the code from the box.'); }
            } else if (id === 'st-import') {
                const v = $('st-code').value.trim();
                if (!v) return msg('Paste a backup code first.');
                if (apply(await fromCode(v))) { msg('Restored! Reloading…'); setTimeout(() => location.reload(), 800); }
            }
        } catch { msg('That backup could not be read.'); }
    });
    document.addEventListener('change', async e => {
        if (e.target.id !== 'st-file' || !e.target.files[0]) return;
        try {
            const f = e.target.files[0]; if (f.size > 3e6) throw new Error('big');
            if (apply(JSON.parse(await f.text()))) { msg('Restored! Reloading…'); setTimeout(() => location.reload(), 800); }
        } catch { msg('That file is not a Pokédex backup.'); }
        e.target.value = '';
    });
    window.Dex.backup = { snapshot, toCode, fromCode };
})();
