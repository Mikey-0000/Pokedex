# ポケモン図鑑 — Pokémon Archive

A retro, Japanese-inspired **Kanto Pokédex** for the original 151 Pokémon. Plain HTML, CSS and JavaScript — no build step, no dependencies.

**Live site:** https://mikey-0000.github.io/Pokedex/

## Features

| | |
|---|---|
| 🔴 **Pokédex lens header** | Glowing blue lens, blinking LEDs, pixel fonts and a day / night theme |
| 🃏 **Holographic cards** | 3D tilt + rainbow foil that follows your cursor; legendary Pokémon get a golden glow |
| 🔎 **Search, filter, sort** | By name (English / 日本語), number or type; type chips; four sort orders; press `/` to search |
| 🎲 **Wild encounter** | Opens a random Pokémon |
| 📖 **Rich profiles** | Pokédex entry, species, abilities, animated base stats, evolution chain, shiny toggle, cries, ◀ ▶ / arrow keys / swipe, shareable links (`#pokemon-25`) |
| ⭐ **Favourites** | Catch your favourites with the tiny Poké Ball button — saved in your browser |
| ❓ **Who's that Pokémon?** | Silhouette quiz with hints, score, streak and best streak |
| ⚡ **Pikachu Thunderbolt** | Tap Pikachu on the home screen |
| 🔊 **8-bit sound** | Off by default; toggle in the header |
| 📱 **PWA** | Installable and works offline once visited |
| 🧑‍🤝‍🧑 **Party builder** | Pick six, see shared weaknesses and which types you hit super effectively; save a party card |
| 🌗 **Type chart** | Attack / defend modes and the full 18 × 18 matrix |
| 🌅 **Pokémon of the Day** | Same Pokémon for everyone each day, with a countdown |
| ⚔️ **Compare** | Two Pokémon side by side with mirrored stat bars |
| 🥊 **Battle simulator** | Level 50 battles with real base stats, STAB, crits and type matchups |
| 🎯 **Catch game** | Time the needle, throw a ball, fill your persistent Box |
| 🏅 **Gym badges** | Eight achievements across the whole site |
| 🎧 **Quiz modes** | Silhouette, Name that Cry, and a Wordle-style Daily 5 you can copy and share |
| 🖼️ **Profile extras** | Japanese Pokédex text, Gen I moves, animated retro sprites, ⬇ trading-card export |
| 🌏 **Generations** | Switch between Kanto and Paldea (Gens I–IX) with region colour themes, powered by PokéAPI |
| 📍 **Kanto map** | Pick a Pokémon and see which routes, towns and caves it appears in (Red / Blue / Yellow) |
| 🎒 **Items & berries** | Searchable item database with sprites and effects |
| 🔎 **Moves database** | Search every move, filter by type/class, and see who learns it |
| 🧮 **Stat calculator** | Natures, EVs and IVs with live final stats |
| 🔊 **Cry soundboard** | Play any cry, plus a music-box mode |
| ✨ **Shiny hunt counter** | Track encounters per Pokémon with real odds |
| 🪪 **Trainer card** | Name, avatar, badges, party, PNG export and save-file import/export |
| 🏆 **Shared leaderboards** | Daily, weekly and all-time quiz boards plus a weekly/all-time Battle Tower board — see `worker/README.md` |
| 🗼 **Battle Tower** | Climb floors with your saved party; HP carries over, a boss every 5th floor |
| 📖 **Living Dex** | Tick off every Pokémon you own per region; catches count automatically |
| 🪪 **Card designs** | Unlock Ocean, Sunset, Forest, Holo and Champion card designs with badges |
| 🔥 **Visit streak** | Daily streak with milestone titles shown on your trainer card |
| ⬆️ **Higher or Lower** | Guess whether a mystery Pokémon's stat is higher or lower |
| 🔗 **Team links** | Copy a link to your party; friends can load it in one click |
| ⚔️ **Move & ability pages** | Click any move or ability in a profile to see what it does and who has it |
| 🌍 **Languages** | Pokédex entries, genus and names in nine languages |
| ⚙️ **Settings** | One panel for sound, music volume, theme, language, text size, motion, high contrast and catch-scene dimming |
| 🔎 **Search filters** | Type chips, generation tabs, stat-range filter and a random pick from your filtered list |
| ⭐ **Favourites** | Drag, arrow-button or sort by number, name, type or generation |
| 🌱 **Evolution trees** | Family tree on every profile with the level, item or condition for each step |
| 🧭 **Team analyser** | Shared weaknesses, type coverage and suggested Pokémon to add |
| 🎯 **Daily challenges** | Three goals a day; stars unlock Neon and Galaxy card designs |
| 💀 **Nuzlocke + items** | Natures and held items in battles; Nuzlocke Tower where fallen Pokémon are gone for good |
| 🔄 **Trading** | Swap Box Pokémon with a friend using a 6-character code |
| 🎄 **Seasonal events** | Halloween, Winter, Spring, Summer and Pokémon Day with featured types and a daily gift |
| 📴 **Offline** | Offline banner and one-tap saving of a whole generation |
| 🎵 **Music** | Looping 8-bit tracks that follow the section you are in (off by default) |
| 🕹️ **Secret** | Try the classic cheat code… |

## Project structure

```
index.html            page shell
style.css             design tokens, layout, components
data.js               Generation I dataset (names, Japanese names, types)
app.js                cards, search, favourites, theme
audio.js              Web Audio sound effects + cries
splash.js             Poké Ball boot screen
explore.js            type chips, sorting, random encounter, card tilt
profile.js            Pokédex entry pop-up
types.js              type effectiveness engine + chart
team.js               party builder & coverage analysis
potd.js               Pokémon of the Day
compare.js            side-by-side comparison
share.js              canvas trading-card export
badges.js             gym badge achievements
battle.js             battle simulator
catch.js              catch mini-game & Box
quiz.js               silhouette / cry / daily quiz
fx.js                 Thunderbolt, parallax, progress bar, easter egg
sw.js                 service worker (offline)
.github/workflows/    CI + GitHub Pages deployment
```

## Hosting

The site is served from GitHub Pages and from Cloudflare Pages (https://pokedex-f39.pages.dev, auto-deployed from `main`). Both origins are allowed by the leaderboard Worker.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: scripts are syntax-checked, a smoke test (`tests/smoke.mjs`) checks files, ids and the service-worker cache list, and the site is published to GitHub Pages.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Credits

Designed & developed by [@Mikey0000](https://github.com/Mikey-0000).
Data, artwork and cries from [PokéAPI](https://pokeapi.co). Unofficial fan project — Pokémon and its characters belong to their respective rights holders.

## Newer features

- **Quiz packs** (legendaries, starters, Eeveelutions, fossils, dual-types, per-type), **Contests** (appeal, performance, trainer quiz, ribbons), **Eggs** (one per day, hatch after a few visit days, 1/64 shiny), and a shareable **Battle Tower run card**.
- CI runs a syntax check, `tests/smoke.mjs`, and a Playwright click-through (`tests/browser.py`) before deploying.
- **Also:** trophy shelf on the trainer card, keyboard shortcuts (press `?`), abilities explorer, move tutor planner, wishlist, rival battles that unlock with badges, friend ribbon codes, alternate forms (Mega/Gigantamax/regional), a daycare that produces eggs with inherited moves, and backup/restore of all progress (file or code) from Settings.
- **More:** Elite Four & Champion (after 8 badges), daily spotlight, item bag, evolution lab, team comparison, friend board (codes, no accounts), Showdown-format team text, double battles, story mode, install/update controls, and a translated menu for the nine Pokédex languages.

## Build

The repository serves as-is (separate script files, handy for development). GitHub Pages is deployed from `node tools/build.mjs`, which bundles all scripts into one `app.bundle.js` (about 335 KB, roughly 100 KB gzipped) and updates the service worker's precache list to match. The browser test runs against that built output.
