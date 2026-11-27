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
quiz.js               Who's that Pokémon?
fx.js                 Thunderbolt, parallax, progress bar, easter egg
sw.js                 service worker (offline)
.github/workflows/    CI + GitHub Pages deployment
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: scripts are syntax-checked and the site is published to GitHub Pages.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Credits

Designed & developed by [@Mikey0000](https://github.com/Mikey-0000).
Data, artwork and cries from [PokéAPI](https://pokeapi.co). Unofficial fan project — Pokémon and its characters belong to their respective rights holders.
