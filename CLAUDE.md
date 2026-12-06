# Agent guide — No Entry! (`hasina-game`, formerly "Keep Them Out!")

Start here if you are an AI agent (or a new developer) picking up this project.
Read this file fully, then `docs/ARCHITECTURE.md` before changing engine code.

## What this is
A satirical, **English-only** (Bangla was removed 2026-11-28) browser game, shipped as a
static PWA. Two modes: **Catch 'Em** (primary; internal id `lasso`, formerly "Rope 'Em!") and
**Kick 'Em** (the original tap-defense; internal id `classic`, formerly "Keep Them Out"). The
game is named **No Entry!** (logo: `icons/logo.webp`). A simplified map of Bangladesh is in the centre of the screen; intruders
spawn on the India side of the border and walk toward Dhaka. The player taps them
before they cross. **Kick 'Em** ("Kick Rush" rules since 2026-12-05): 45 seconds of crooks
(score = crooks kicked out), then Hasina comes with everyone who got in as her gang; kick her
back to win. **Catch 'Em**: rope crooks into the jail, 3 sneak-ins end the run; after 12
lockups Hasina arrives with all crooks lined up behind her, and jailing her wins.
The menu says "Caught Studio Bangla presents" (the user's studio; logo `icons/studio-logo.webp`).

- Player-facing overview, game rules, point tables: `README.md`
- Engine internals, data flow, coordinate system, tuning knobs: `docs/ARCHITECTURE.md`
- Running log of what changed and why: `docs/CHANGELOG.md`
- Known issues and open ideas: `docs/TODO.md`

## Tech stack (deliberately tiny)
- Vanilla JS ES modules, HTML, CSS. **No build step, no dependencies, no npm.**
- Rendering: a single full-screen `<canvas>` with 2D context. UI screens are HTML overlays.
- Audio: synthesized with WebAudio (`js/audio.js`), no audio files.
- Offline/installable: `sw.js` (stale-while-revalidate cache) + `manifest.webmanifest`.
- Hosting: GitHub Pages via `.github/workflows/pages.yml` (deploys on push to `main`).

## Run / check
```bash
python3 -m http.server 8080      # then open http://localhost:8080
```
ES modules and the service worker do not work over `file://`.
There is no test suite. Quick syntax check of every module:
```bash
for f in js/*.js sw.js; do node --check "$f"; done
```
In the browser console, `window.__game` is the live `Game` instance (e.g.
`__game.clock = 3` → Hasina's finale in 3 s, `__game.gang = ['nazmul', 'quader']` before
that gives her a gang, `__game.spawn('nazmul')`).
`__game` is the game of the active mode; in Catch 'Em mode try `__game.locked = 12`
(Hasina gets scheduled; `__game.mainAt = 0.1` brings her now), `__game.startSneak()`,
`__game.lives = 1`, `__game.mainT = 29`.
If the Chrome extension isn't available, a headless Chromium from the Playwright cache
(`~/.cache/ms-playwright/chromium_headless_shell-*`) driven over CDP with Node's built-in
`WebSocket` works for screenshots and `Runtime.evaluate` checks (no npm install needed).
Port 8080 is often already taken on the user's machine; use another (e.g. 8765).
Tip: when testing with a service worker active, hard-reload or use DevTools →
Application → "Update on reload", otherwise you may see the cached old version.

## File map
| File | Role |
|---|---|
| `index.html` | All screens (menu, how-to, pause, game over), HUD. Static text uses `data-i18n="key"`. The menu has CSS-only motion (`#motes`, `.waves`, bobbing logo; styles at the end of `css/style.css`) |
| `css/style.css` | Styling, responsive, safe-area insets |
| `js/main.js` | UI glue: screen switching, HUD updates, high score (`localStorage`), game-over/share buttons, `?c=`/`?play=` links (`#quick` screen), keyboard, PWA install, SW registration, renders how-to tables from data |
| `js/game.js` | `Game` class = engine + Kick 'Em rules (`CONFIG.rush`: rush clock, gang, Hasina finale): spawning, movement, input, scoring, rendering, main loop |
| `js/lasso.js` | `LassoGame extends Game`: the "Catch 'Em" mode (lurkers outside BD, hero orbit + chase, rope, jail, sneak-ins, Hasina finale: line-up + tug of war = win). Tunables `CONFIG.lasso` (+ `.finale`); design `docs/PLAN-lasso.md`, `docs/PLAN-v4.md` §5 |
| `js/config.js` | **`CONFIG`: every global tunable** (layout, spawn, waves, scoring, input, combat, power-ups, kick, sprites, audio, fun, lasso, rush, share) with units |
| `js/data/enemies.js` | **Roster + per-character balance**: `TIERS`, `CHARACTERS` (stats, behaviours, `sprites`, `sound`), `POWERUPS`, `MAIN_ID`, `isMainWave` |
| `js/data/heroes.js` | `HEROES`: the 4 self characters (sprites/sound; gameplay use comes in plan phase D) |
| `js/data/sounds.js` | `SOUNDS`: sound id → optional `file` + `synth` fallback + volume |
| `js/assets.js` | `preloadImages(onLoad)`, `getSprite(def, pose)` (null → draw emoji); only loads manifest files |
| `js/data/asset-manifest.js` | **Generated** list of art/sound files present in `assets/` + `spritePaths()`. Run `node tools/build-assets.mjs` after adding files |
| `assets/ref_image/<name>/` | Reference photos of the real people (3 each). **Git-ignored**: never commit or publish them. Used only for the prompts in `docs/prompts/sprite-video-stars.md` (Hasina + 5 seniors, video) and `docs/prompts/sprite-animation.md` (11 small leaders, heroes, hole; image sheets) |
| `assets/` | Art (`enemies/<id>/`, `heroes/<id>/`), sounds (`sfx/enemies|heroes|game/`), music. Layout in `assets/README.md`, prompts in `docs/prompts/` |
| `tools/build-assets.mjs` | Scans `assets/`, writes the manifest, reports missing files per character |
| `tools/gen-art.mjs`, `tools/chroma-key.mjs`, `tools/art/` | **Automated art**: agy image-generator → `art-src/` (git-ignored) → green-screen removal in headless Chromium → `assets/`. See `tools/art/README.md` |
| `tools/cdp.mjs` | Headless-Chromium driver for smoke tests/screenshots: `SHOTS=<dir> W= H= node tools/cdp.mjs <script.mjs>` (`CHROME_BIN=` for full Chrome). Runs muted (`--mute-audio`; the user doesn't want test sound on the PC speakers), `SOUND=1` to hear it |
| `js/share.js` | Share loop: `drawCard` (share cards + link preview), `rankOf`, `headline`, `shareResult`, challenge / WhatsApp / Facebook URLs. Tunables `CONFIG.share` |
| `tools/build-frames.mjs` | Art v3: Flow clips/sheets in `art-src/enemies/<id>/` (green) and `art-src/heroes/<id>/` (magenta) → `assets/<kind>/<id>/<anim>-strip.webp` animation strips + 384 px PNG stills. `URL=about:blank node tools/cdp.mjs tools/build-frames.mjs` (env `ONLY=ids`), then `node tools/build-assets.mjs` |
| `tools/build-logo.mjs` | Logo + app icons from `art-src/logo/logo_c.jpg` (magenta keyed) → `icons/logo.webp`, `icons/icon-*.png`, `apple-touch-icon.png`: `URL=about:blank node tools/cdp.mjs tools/build-logo.mjs` |
| `tools/gen-sfx.mjs`, `tools/sfx/list.mjs` | Sound generation with ElevenLabs (key in git-ignored `.env`): list → `art-src/sfx/` raw → `assets/sfx/<out>.mp3`. Files in `assets/sfx/react/` form the random crook-reaction pool (`playReact`). Then `node tools/build-assets.mjs` |
| `tools/og-image.mjs` | Renders `icons/og-image.jpg` (link preview) with `drawCard`: `node tools/cdp.mjs tools/og-image.mjs` |
| `js/perks.js` | `BASE_MODS`: per-run modifiers copied to `game.mods` (the upgrade screen was removed 2026-11-12) |
| `js/map.js` | Projection, projected map shapes (`BD`, `INDIA_EDGES`, neighbours, islands), labels, geometry helpers. Built from `js/data/map-bd.js` |
| `js/data/map-bd.js` | **Generated** map data (Natural Earth 10m). Don't edit; run `tools/build-map.mjs` |
| `tools/build-map.mjs` | Node script: Natural Earth GeoJSON → `js/data/map-bd.js` (+ optional preview SVG). See `tools/README.md` |
| `js/i18n.js` | All UI strings (`en` only), `t(key, vars)`, `fmt(n)` |
| `js/audio.js` | `sfx.*` sound effects, mute state |
| `sw.js` | Service worker; `VERSION` + `ASSETS` list |

## Conventions & rules (follow these)
1. **Keep it build-free.** Don't introduce bundlers, frameworks or npm deps unless the
   user explicitly asks. All paths stay relative (site runs under `/hasina-game/`).
2. **Every user-visible string goes in `js/i18n.js`** (English only; one `en` table). Use
   `t('key')` in JS or `data-i18n="key"` in HTML. Numbers shown to players go through
   `fmt()` (or pass numbers as `t()` vars, which are auto-formatted).
3. **Balance lives in data, not code.** Character stats → `js/data/enemies.js`. Global
   tunables → `CONFIG` in `js/config.js` (never add magic numbers to `game.js`; rendering-only
   pixel/colour values are the exception). Per-run modifiers → `BASE_MODS` in
   `js/perks.js` (read via `game.mods.*`, never a constant). Kick 'Em numbers → `CONFIG.rush`.
4. **New character** = add entry in `CHARACTERS` + `char.<id>` and `trait.<id>` in
   `js/i18n.js`. The how-to roster table and the mix of both modes pick it up automatically.
   Keep it simple: the user wants a fun game for all ages (2 power-ups, no upgrade screens).
5. **Assets**: paths are by convention (`assets/enemies/<id>/<pose>.png`,
   `assets/sfx/enemies/<id>.mp3`, …; see `docs/prompts/`). Drop files in, then run
   `node tools/build-assets.mjs`; only manifest-listed files are requested, everything else
   falls back to emoji / synth. The SW caches assets at runtime; new **JS** files must be
   added to `ASSETS` in `sw.js`.
6. **Test in a real browser module context.** `node --check` treats `.js` as a script and
   misses module errors (e.g. a duplicate import binding broke the whole page once). Use
   `node --input-type=module --check < file.js` and a headless-Chromium smoke test.
7. **Any shipped change → bump `VERSION` in `sw.js`** (e.g. `kto-v3` → `kto-v4`), or
   installed players keep the old cached build. With a new VERSION, open games reload
   themselves onto the new build on their next visit (see ARCHITECTURE "Instant updates").
8. Keep README's rule/point tables in sync with the code when balance changes
   (README is what players/maintainers read; it currently matches the code).
9. Style: 2-space indent, single quotes, semicolons, small focused functions, short
   comments explaining *why*.

## Team workflow (since 2026-11-09)
The user's rule: **Claude is code inspector + project manager.** Bulk/initial coding is
delegated, then Claude reviews diffs in detail, runs tests, fixes small issues itself and
sends larger corrections back to the tools.
- **Default coder (user, 2026-11-10): GLM-5.3 via the user's Z.AI Coding Plan:**
  `opencode run -m zai-coding-plan/glm-5.3 --auto --title "<t>" "<brief>"`. (The
  `console-z-ai/glm-5.3` id fails with an auth error; `crouton-alpha-free` is gone.)
- **agy is used for image generation** (`node tools/gen-art.mjs`): its image-generator
  subagent needs no permission, and the script picks the file up from
  `~/.gemini/antigravity-cli/brain/<conversation>/`. The image quota is limited per day
  (2026-11-12: about 11 images, then `QUOTA_EXHAUSTED` with a reset time in
  `~/.gemini/antigravity-cli/cli.log`); rerun the script later and it skips what exists.
- `agy -p "<brief>" --model claude-opus-4-6-thinking --mode accept-edits`; when its limit
  is reached use `--model gemini-3.8-flash-high`. **Caveat (2026-11-09):** in print mode
  agy stops at its first permission prompt (even listing a folder), `--mode auto` isn't
  available on this account, and `--dangerously-skip-permissions` is blocked by Claude's
  safety rules. So agy currently can't finish file-writing tasks unattended; use opencode
  unless the user runs agy interactively. Also never let an agent open the 13 MB GeoJSON.
- Two agents can run in parallel only on disjoint files (say so in each brief).
- Briefs: precise file list, exact values, "don't" list (no docs edits, no commits, no
  deps), and "done when" checks. Keep briefs in the session scratchpad, not the repo.
- **`docs/PLAN-v4.md`** (gameplay rework: map size, Kick 'Em "Kick Rush", Catch 'Em Hasina
  finale) was built and went live 2026-12-05 (see CHANGELOG).
  Open from it: the sound reset (§3: the user decides about the generated effects and records
  their own clips) and real-phone tuning (`docs/TODO.md`).
- Earlier roadmap: **`docs/PLAN-v3.md`** (share loop, topical satire, daily challenge, live
  events; proposed 2026-11-17). Older: `docs/PLAN-v2.md` (done except phase F, folded into v3) and
  `docs/PLAN-lasso.md` (Catch 'Em, live). Sound: `docs/PLAN-sound.md` (proposed). Art/sound prompts for the user: `docs/prompts/`.

## Documentation upkeep (mandatory)
These docs exist so the next agent can pick up context fast. When you change the
project, update the docs **in the same change**:
- Behaviour/balance/rules changed → `README.md` tables + `docs/ARCHITECTURE.md` section.
- Architecture, new module, new state field, new hook → `docs/ARCHITECTURE.md` and the
  file map above.
- Every session of work → add a dated entry at the top of `docs/CHANGELOG.md`
  (what changed, why, anything left unfinished).
- Found a bug you didn't fix, or finished a TODO → update `docs/TODO.md`.

## Repo / git state
- Remote: `https://github.com/mrashidbd/hasina-game.git`
- Branches: `main` (live; pushes deploy via the Pages workflow), `v2` (v2 work branch,
  merged into `main` 2026-11-09), `lasso` (Catch 'Em mode + simplification + 3D art; merged into `main` and live
  since 2026-11-12) and `claude/modest-bohr-vzpqz0` (original branch, stale).
  The GitHub *default* branch is still `claude/modest-bohr-vzpqz0`.
- **Live site: https://mrashidbd.github.io/hasina-game/** — every push to `main` deploys
  (GitHub Pages, source: GitHub Actions; the `github-pages` environment allows `main` only).
  Work on a branch and merge to `main` when the user wants it live.
- Push as the `mrashidbd` GitHub account (`gh auth switch`); the other local account
  `zuviarbd` has no write access.
- Content note: this is a political satire / fan game. Character names other than the
  tier-1 target are intentional placeholders; the user will decide the real roster.
