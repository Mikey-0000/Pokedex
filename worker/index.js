/* Pokédex daily-quiz leaderboard — Cloudflare Worker + D1. */
const cors = o => ({ 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' });
const json = (data, status, h) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const DAY = /^\d{4}-\d{1,2}-\d{1,2}$/;
const BAD = /https?:|www\.|\.com|<|>/i;

export default {
    async fetch(req, env) {
        const allowed = (env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim());
        const origin = req.headers.get('origin') || '';
        const h = cors(allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : allowed[0]);
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
        const url = new URL(req.url);
        if (url.pathname === '/tower') return tower(req, env, url, h);
        if (url.pathname === '/trade' || url.pathname === '/trade/accept') return trade(req, env, url, h);
        if (url.pathname !== '/scores') return json({ ok: true, service: 'pokedex-leaderboard', try: '/scores?day=YYYY-M-D' }, 200, h);

        if (req.method === 'GET') {
            const period = url.searchParams.get('period');
            if (period === 'all' || period === 'week') {
                let q = 'SELECT name, SUM(score) AS score, COUNT(*) AS days FROM scores';
                const args = [];
                if (period === 'week') {
                    const days = (url.searchParams.get('days') || '').split(',').filter(d => DAY.test(d)).slice(0, 7);
                    if (!days.length) return json({ error: 'bad days' }, 400, h);
                    q += ` WHERE day IN (${days.map(() => '?').join(',')})`; args.push(...days);
                }
                const { results } = await env.DB.prepare(q + ' GROUP BY client ORDER BY score DESC, days DESC LIMIT 10').bind(...args).all();
                return json({ period, scores: results }, 200, h);
            }
            const day = url.searchParams.get('day') || '';
            if (!DAY.test(day)) return json({ error: 'bad day' }, 400, h);
            const { results } = await env.DB.prepare('SELECT name, score, marks FROM scores WHERE day = ? ORDER BY score DESC, created_at ASC LIMIT 10').bind(day).all();
            return json({ day, scores: results }, 200, h);
        }
        if (req.method === 'POST') {
            let b; try { b = await req.json(); } catch { return json({ error: 'bad json' }, 400, h); }
            const name = String(b.name || '').replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 14);
            const marks = String(b.marks || '');
            const client = String(b.client || '');
            if (!DAY.test(String(b.day)) || !/^[01]{5}$/.test(marks) || !/^[\w-]{8,64}$/.test(client) || name.length < 2 || BAD.test(name)) return json({ error: 'invalid' }, 400, h);
            const score = [...marks].filter(c => c === '1').length; // derived server-side
            const res = await env.DB.prepare('INSERT OR IGNORE INTO scores (day, name, score, marks, client, created_at) VALUES (?,?,?,?,?,?)')
                .bind(b.day, name, score, marks, client, Date.now()).run();
            return json({ ok: true, saved: res.meta.changes > 0 }, 200, h);
        }
        return json({ error: 'method' }, 405, h);
    }
};

/* Battle tower: best floor per trainer per week. Floors are self-reported, so they are capped and rate-limited by one row per client per week. */
async function tower(req, env, url, h) {
    const week = Math.floor(Date.now() / 604800000);
    if (req.method === 'GET') {
        const period = url.searchParams.get('period') === 'all' ? 'all' : 'week';
        const q = period === 'week'
            ? env.DB.prepare('SELECT name, floors FROM tower WHERE week = ? ORDER BY floors DESC, updated_at ASC LIMIT 10').bind(week)
            : env.DB.prepare('SELECT name, MAX(floors) AS floors FROM tower GROUP BY client ORDER BY floors DESC, MIN(updated_at) ASC LIMIT 10');
        const { results } = await q.all();
        return json({ period, scores: results }, 200, h);
    }
    if (req.method === 'POST') {
        let b; try { b = await req.json(); } catch { return json({ error: 'bad json' }, 400, h); }
        const name = String(b.name || '').replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 14);
        const client = String(b.client || '');
        const floors = Math.floor(Number(b.floors));
        if (!/^[\w-]{8,64}$/.test(client) || name.length < 2 || BAD.test(name) || !(floors >= 1 && floors <= 60)) return json({ error: 'invalid' }, 400, h);
        await env.DB.prepare('INSERT INTO tower (week, client, name, floors, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(week, client) DO UPDATE SET floors = MAX(floors, excluded.floors), name = excluded.name, updated_at = excluded.updated_at')
            .bind(week, client, name, floors, Date.now()).run();
        return json({ ok: true }, 200, h);
    }
    return json({ error: 'method' }, 405, h);
}

/* Friend-code trades. One person offers a Pokémon and gets a 6-character code; a friend enters the code and offers one back.
   Ownership is not verified server-side — it is a friendly swap, not a secure exchange. Rows expire after 7 days. */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MON = n => Number.isInteger(n) && n >= 1 && n <= 1025;
async function trade(req, env, url, h) {
    if (req.method === 'GET') {
        const code = (url.searchParams.get('code') || '').toUpperCase();
        if (!/^[A-Z2-9]{6}$/.test(code)) return json({ error: 'bad code' }, 400, h);
        const r = await env.DB.prepare('SELECT code, offer, offerer, status, reply, replier, client FROM trades WHERE code = ?').bind(code).first();
        if (!r) return json({ error: 'not found' }, 404, h);
        return json({ code: r.code, offer: r.offer, offerer: r.offerer, status: r.status, reply: r.reply, replier: r.replier, mine: (url.searchParams.get('client') || '') === r.client }, 200, h);
    }
    if (req.method !== 'POST') return json({ error: 'method' }, 405, h);
    let b; try { b = await req.json(); } catch { return json({ error: 'bad json' }, 400, h); }
    const name = String(b.name || '').replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 14);
    const client = String(b.client || ''), mon = Math.floor(Number(b.mon));
    if (!/^[\w-]{8,64}$/.test(client) || name.length < 2 || BAD.test(name) || !MON(mon)) return json({ error: 'invalid' }, 400, h);
    if (url.pathname === '/trade/accept') {
        const code = String(b.code || '').toUpperCase();
        const r = await env.DB.prepare('SELECT status, client, offer, offerer FROM trades WHERE code = ?').bind(code).first();
        if (!r) return json({ error: 'not found' }, 404, h);
        if (r.status !== 'open') return json({ error: 'taken' }, 409, h);
        if (r.client === client) return json({ error: 'own' }, 400, h);
        const res = await env.DB.prepare("UPDATE trades SET reply = ?, replier = ?, rclient = ?, status = 'done' WHERE code = ? AND status = 'open'").bind(mon, name, client, code).run();
        if (!res.meta.changes) return json({ error: 'taken' }, 409, h);
        return json({ ok: true, offer: r.offer, offerer: r.offerer }, 200, h);
    }
    await env.DB.prepare('DELETE FROM trades WHERE created_at < ?').bind(Date.now() - 7 * 864e5).run();
    const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM trades WHERE client = ? AND status = 'open'").bind(client).first();
    if (open.n >= 5) return json({ error: 'too many' }, 429, h);
    for (let i = 0; i < 6; i++) {
        const bytes = crypto.getRandomValues(new Uint8Array(6));
        const code = [...bytes].map(x => CODE_CHARS[x % CODE_CHARS.length]).join('');
        const res = await env.DB.prepare("INSERT OR IGNORE INTO trades (code, offer, offerer, client, status, created_at) VALUES (?,?,?,?,'open',?)").bind(code, mon, name, client, Date.now()).run();
        if (res.meta.changes) return json({ ok: true, code }, 200, h);
    }
    return json({ error: 'busy' }, 503, h);
}
