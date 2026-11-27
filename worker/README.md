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
