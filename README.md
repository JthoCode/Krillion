# OpenKrillion — GitHub Pages static edition

This edition is entirely static. It runs in the browser and requires no backend, Node server, Worker, database, or API service.

## Deploy to GitHub Pages

1. Upload the **contents** of this folder to the root of the repository (the folder containing `index.html`).
2. In GitHub, open **Settings → Pages**.
3. Select **Deploy from a branch**, choose your branch (usually `main`) and `/ (root)`, then save.
4. Open the Pages URL over HTTPS.

If you publish from a `/docs` folder, place all these files in `/docs` instead.

## Daily puzzles

The game uses an independently assembled local question bank. Each date (Eastern Time) deterministically selects and orders seven prompts from that bank, so everyone using this exact release sees the same daily set and it changes at the next Eastern midnight. Practice mode uses a separate daily shuffle. To expand or edit content, edit `daily-bank.mjs`.

This is not a live feed from Krillion. A static GitHub Pages site cannot fetch and validate a private daily answer key from a server without introducing a backend. The answer key is included in the static files and can be inspected by visitors. Scores, history, settings, and active dives are saved in the current browser using localStorage. They do not sync across devices and there is no global leaderboard or server-side feedback.

## Files

- `index.html` — game shell
- `app.mjs`, `local-api.mjs`, `daily-bank.mjs` — browser game, local state, and daily puzzle selection
- `rules.mjs`, `ocean.mjs`, `sound.mjs`, `presentation.mjs`, `seascape.mjs` — game rules and presentation
- `style.css`, `assets/` — styles, fonts, and artwork
- `about.html`, `privacy.html` — information pages

No build step is required. Keep the folder structure intact.
