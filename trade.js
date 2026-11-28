'use strict';
/* Friend-code trading: offer a Pokémon from your Box, share the code, and swap when a friend answers. */
(function () {
    const { $, store, esc, art, toast } = window.Dex;
    const api = (window.DEX_API || '').replace(/\/$/, '');
    const anchor = $('box'); if (!anchor || !api) return;
    const client = store.get('archive-client', null) || (() => { const c = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2); store.set('archive-client', c); return c; })();
    const nm = id => window.Dex.mon(id).name;

    const panel = document.createElement('div'); panel.className = 'trade'; panel.id = 'trade';
    panel.innerHTML = `<h3 class="lb-h">TRADE WITH A FRIEND</h3>
        <p class="st-note">Offer a Pokémon from your Box and share the code, or enter a friend's code. Trades are friendly and on the honour system.</p>
        <div class="trade-cols">
            <form id="tr-offer" class="trade-box"><b>OFFER</b>
                <label>YOUR POKÉMON <select id="tr-mon"></select></label>
                <label>YOUR NAME <input id="trade-name" maxlength="14" minlength="2" required></label>
                <button class="btn-sm" type="submit">GET A TRADE CODE</button></form>
            <form id="tr-accept" class="trade-box"><b>ACCEPT</b>
                <label>FRIEND'S CODE <input id="tr-code" maxlength="6" minlength="6" required autocapitalize="characters" autocomplete="off" pattern="[A-Za-z2-9]{6}"></label>
                <label>YOUR POKÉMON <select id="tr-mon2"></select></label>
                <button class="btn-sm" type="submit">CHECK THE OFFER</button></form>
        </div>
        <div id="tr-out" role="status" class="trade-out"></div>`;
    anchor.after(panel);
    const out = $('tr-out');

    const fill = () => {
        const ids = window.Dex.box.ids.sort((a, b) => a - b);
        const o = ids.length ? ids.map(id => `<option value="${id}">#${id} ${esc(nm(id))}</option>`).join('') : '<option value="">Your Box is empty</option>';
        $('tr-mon').innerHTML = o; $('tr-mon2').innerHTML = o;
    };
    fill();
    $('trade-name').value = (store.get('archive-trainer', null) || {}).name || '';
    document.addEventListener('dex:catch', fill);

    const post = async (path, body) => { const r = await fetch(`${api}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, client }) }); return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }; };
    const swap = (give, get, who) => { window.Dex.box.remove(give); window.Dex.box.add(get); out.innerHTML = `<p class="cov-note good">✔ Trade complete! You sent <b>${esc(nm(give))}</b> and received <b>${esc(nm(get))}</b>${who ? ` from ${esc(who)}` : ''}.</p><img width="96" height="96" crossorigin="anonymous" src="${art(get)}" alt="${esc(nm(get))}">`; toast(`Traded for ${nm(get)}!`); };

    /* ----- pending offer (creator side) ----- */
    let pend = store.get('archive-trade', null), timer = 0;
    function showPending() {
        if (!pend) return;
        out.innerHTML = `<p class="cov-note">Your code: <b class="trade-code">${pend.code}</b> — offering <b>${esc(nm(pend.mon))}</b>. Waiting for a friend…<br><button type="button" class="btn-sm" id="tr-cancel">CANCEL</button></p>`;
        $('tr-cancel').onclick = () => { clearInterval(timer); store.set('archive-trade', null); pend = null; out.textContent = 'Offer cancelled.'; };
    }
    async function poll() {
        if (!pend) return;
        try {
            const r = await fetch(`${api}/trade?code=${pend.code}&client=${encodeURIComponent(client)}`); if (!r.ok) return;
            const t = await r.json();
            if (t.status === 'done' && window.Dex.box.has(pend.mon)) { clearInterval(timer); const p = pend; pend = null; store.set('archive-trade', null); swap(p.mon, t.reply, t.replier); }
        } catch { /* try again later */ }
    }
    if (pend) { showPending(); poll(); timer = setInterval(poll, 8000); }

    $('tr-offer').addEventListener('submit', async e => {
        e.preventDefault();
        const mon = +$('tr-mon').value; if (!mon) return toast('Catch something first — your Box is empty.');
        out.textContent = 'Creating code…';
        try {
            const r = await post('/trade', { mon, name: $('trade-name').value.trim() });
            if (!r.ok) throw r;
            pend = { code: r.data.code, mon }; store.set('archive-trade', pend); showPending(); clearInterval(timer); timer = setInterval(poll, 8000);
        } catch (x) { out.textContent = x.status === 429 ? 'You have too many open offers. Wait for one to finish.' : 'Could not create a code. Use a 2–14 letter name and check your connection.'; }
    });

    $('tr-accept').addEventListener('submit', async e => {
        e.preventDefault();
        const code = $('tr-code').value.trim().toUpperCase(), mine = +$('tr-mon2').value;
        if (!mine) return toast('Catch something first — your Box is empty.');
        out.textContent = 'Looking up the offer…';
        try {
            const r = await fetch(`${api}/trade?code=${code}&client=${encodeURIComponent(client)}`);
            if (r.status === 404) { out.textContent = 'No trade found for that code.'; return; }
            const t = await r.json();
            if (t.mine) { out.textContent = 'That is your own offer — share the code with a friend.'; return; }
            if (t.status !== 'open') { out.textContent = 'That trade has already been taken.'; return; }
            out.innerHTML = `<p class="cov-note"><b>${esc(t.offerer)}</b> offers <b>${esc(nm(t.offer))}</b> <img width="56" height="56" crossorigin="anonymous" src="${art(t.offer)}" alt=""> for your <b>${esc(nm(mine))}</b>. <button type="button" class="btn-sm" id="tr-go">TRADE!</button> <button type="button" class="btn-sm" id="tr-no">NO THANKS</button></p>`;
            $('tr-no').onclick = () => { out.textContent = 'Trade declined.'; };
            $('tr-go').onclick = async () => {
                const a = await post('/trade/accept', { code, mon: mine, name: ($('trade-name').value.trim() || 'Trainer') });
                if (a.ok) swap(mine, a.data.offer, a.data.offerer);
                else out.textContent = a.status === 409 ? 'Someone else got there first.' : 'The trade could not be completed. Check the name is 2–14 letters.';
            };
        } catch { out.textContent = 'Trading needs an internet connection.'; }
    });
})();
