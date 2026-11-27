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
        if (url.pathname !== '/scores') return json({ ok: true, service: 'pokedex-leaderboard', try: '/scores?day=YYYY-M-D' }, 200, h);

        if (req.method === 'GET') {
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
