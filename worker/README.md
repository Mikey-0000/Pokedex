# Leaderboard Worker

The D1 database `pokedex-leaderboard` and its `scores` table already exist. To deploy the API:

```sh
cd worker
npx wrangler login
npx wrangler deploy
```

Wrangler prints a URL like `https://pokedex-leaderboard.<you>.workers.dev`. Put it in `/config.js`:

```js
window.DEX_API = 'https://pokedex-leaderboard.<you>.workers.dev';
```

Commit and push. Until `DEX_API` is set the quiz works normally without a leaderboard.
Scores are derived server-side from the 5 answer marks; one entry per player per day.

## Extra endpoints

- `GET /scores?period=week&days=…` / `?period=all` — weekly and all-time quiz boards
- `GET|POST /tower` — Battle Tower weekly and all-time boards (table `tower`)
- `GET /trade?code=…`, `POST /trade`, `POST /trade/accept` — friend-code trading (table `trades`, rows expire after 7 days)

Run `worker/schema.sql` once to create all tables.

## Source of truth

`index.js` here is the reference implementation (origins come from `ALLOWED_ORIGINS`). The copy deployed through the Cloudflare dashboard is a compact hand-typed equivalent with the allowed origins hard-coded; behaviour and endpoints are identical. If you change the Worker, deploy this file with `wrangler deploy`.

`deployed.js` is a snapshot of what is live right now (taken from the Cloudflare dashboard). If `index.js` and `deployed.js` ever behave differently, `deployed.js` is what visitors get.
