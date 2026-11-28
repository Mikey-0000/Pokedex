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
