// Read-only health check for the live Worker: node worker/check.mjs
const BASE = 'https://pokedex-leaderboard.michaeldedeji.workers.dev';
const ORIGINS = ['https://mikey-0000.github.io', 'https://pokedex-f39.pages.dev'];
let bad = 0;
const ok = (n, c) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
for (const o of ORIGINS) {
    const r = await fetch(`${BASE}/tower?period=week`, { headers: { origin: o } });
    ok(`/tower from ${o}`, r.ok && r.headers.get('access-control-allow-origin') === o && Array.isArray((await r.json()).scores));
}
const t = await fetch(`${BASE}/trade?code=ZZZZZZ`);
ok('/trade unknown code is 404', t.status === 404);
const s = await fetch(`${BASE}/scores?day=2000-1-1`);
ok('/scores responds', s.ok);
process.exit(bad ? 1 : 0);
