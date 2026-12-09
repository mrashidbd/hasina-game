# Agent guide — No Entry! (`hasina-game`, formerly "Keep Them Out!")

Start here if you are an AI agent (or a new developer) picking up this project.
Read this file fully, then `docs/ARCHITECTURE.md` before changing engine code.

## What this is
A satirical browser game, shipped as a static PWA. The **UI text is English only** (the Bangla
translation was removed 2026-11-28), but since 2026-12-07 every character's **display name is a
Bangla nickname** (`char.*` in `js/i18n.js`; Hasina is shown as `ফেরাউন`, const `BOSS`). The
ids in the code and these docs keep the old names (`hasina`, `quader`, …). Two modes: **Catch 'Em** (primary; internal id `lasso`, formerly "Rope 'Em!") and
**Kick 'Em** (the original tap-defense; internal id `classic`, formerly "Keep Them Out"). The
game is named **No Entry!** (logo: `icons/logo.webp`). A simplified map of Bangladesh is in the centre of the screen; intruders
spawn on the India side of the border and walk toward Dhaka. The player taps them
before they cross. **Kick 'Em** ("Kick Rush" rules since 2026-12-05): 45 seconds of crooks
(score = crooks kicked out), then Hasina's hole opens at once with no announcement, and the
crooks still on the map (max 8) run in behind her as her gang; kick her back to win. Crooks that
get in still count as GOT IN, and a police officer drags each one into the jail at Dhaka (2026-12-09).
**Catch 'Em** (rules since 2026-12-07): 45 seconds of roping crooks into the jail, then Hasina
comes once with everyone on the map lined up behind her; jail her within 30 s to win, or she
gets away and the run is lost. There are no power-ups, sneak-ins or lives any more.
The menu says "Caught Studio Bangla presents" (the user's studio; logo `icons/studio-logo.webp`).

- Player-facing overview, game rules, point tables: `README.md`
- Engine internals, data flow, coordinate system, tuning knobs: `docs/ARCHITECTURE.md`
- Running log of what changed and why: `docs/CHANGELOG.md`
- Known issues and open ideas: `docs/TODO.md`

## Tech stack (deliberately tiny)
- Vanilla JS ES modules, HTML, CSS. **No build step, no dependencies, no npm.**
- Rendering: a single full-screen `<canvas>` with 2D context. UI screens are HTML overlays.
- Audio: WebAudio (`js/audio.js`): files from `assets/sfx/` when present, synthesized fallback otherwise.
- Offline/installable: `sw.js` (stale-while-revalidate cache) + `manifest.webmanifest`.
- Hosting: **https://game.caughtstudiobangla.com/** (the user's own cPanel hosting, since
  2026-12-08). Deploy with `tools/deploy.sh` (see "Repo / git state"). GitHub Pages was removed
  2026-12-07; GitHub is only the code repository now.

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
`__game.spawn('nazmul')`). `__game` is the game of the active mode. In both modes
`__game.clock = 3` brings Hasina in 3 s (in Kick 'Em her gang is whoever is on the map at that
moment). In Catch 'Em, once she is on the map, `__game.mainT = 29` makes her get away in 1 s
(= the run is lost).
If the Chrome extension isn't available, a headless Chromium from the Playwright cache
(`~/.cache/ms-playwright/chromium_headless_shell-*`) driven over CDP with Node's built-in
`WebSocket` works for screenshots and `Runtime.evaluate` checks (no npm install needed).
Port 8080 is often already taken on the user's machine; use another (e.g. 8765).
Tip: when testing with a service worker active, hard-reload or use DevTools →
Application → "Update on reload", otherwise you may see the cached old version.
Bangla names in screenshots: this machine has no Bangla font for headless Chromium (the names
come out as boxes). Set `FONTCONFIG_FILE` to a `fonts.conf` that adds a folder holding a copy
of `/mnt/c/Windows/Fonts/Nirmala.ttc` before running `tools/cdp.mjs`.

## File map
| File | Role |
|---|---|
| `index.html` | All screens (menu, how-to, pause, game over), HUD (SCORE, TIME in both modes; GOT IN in Kick 'Em; JAILED + combo in Catch 'Em). Static text uses `data-i18n="key"`. The menu (`#menu`, phone-first since 2026-12-07): `.menuTop` (big studio logo + "presents", game logo), `#menuMute` sound button top right, `.menuMid` (question + `.modes`: the two mode cards side by side, hero image + name + one line), `.menuBot` (How to play / Install pills, best line; the placeholder disclaimer was removed 2026-12-09); no boxed panel on screens ≤560 px, Caught Studio Bangla red backdrop (2026-12-09; the studio logo also sits faint behind every panel, on the game-over panel and bottom-left in play); CSS-only motion (`#motes`, `.waves`, bobbing logo). Styles: the menu block at the end of `css/style.css` |
| `css/style.css` | Styling, responsive, safe-area insets |
| `js/main.js` | UI glue: screen switching, HUD updates, high score (`localStorage`), game-over/share buttons, `?c=`/`?play=` links (`#quick` screen), keyboard, PWA install, SW registration, renders how-to tables from data |
| `js/game.js` | `Game` class = engine + Kick 'Em rules (`CONFIG.rush`: 45 s clock, then Hasina at once with the crooks still on the map as her gang): spawning, movement, input, scoring, rendering, main loop |
| `js/lasso.js` | `LassoGame extends Game`: the "Catch 'Em" mode (lurkers outside BD, hero starts on the jail roof and idles, runs into reach on a tap, rope, jail, 45 s clock `rushTime` → Hasina finale: line-up + tug of war; jailed = win, not jailed in `mainStay` 30 s = lost). No sneak-ins, lives or power-ups. Tunables `CONFIG.lasso` (+ `.finale`); design history `docs/PLAN-lasso.md`, `docs/PLAN-v4.md` §5 (both older than the 2026-12-07 rules) |
| `js/config.js` | **`CONFIG`: every global tunable** (layout, spawn, waves, scoring, input, combat, kick, sprites, audio, fun, lasso, rush, share) with units |
| `js/data/enemies.js` | **Roster + per-character balance**: `TIERS`, `CHARACTERS` (stats, behaviours, `sprites`, `sound`, `clips`), `MAIN_ID` (power-ups were removed 2026-12-07) |
| `js/data/heroes.js` | `HEROES`: the 4 self characters (sprites/sound), plus `POLICE` (Kick 'Em jail officer, not in the picker; art `assets/heroes/police/`, run + drag strips) |
| `js/data/sounds.js` | `SOUNDS`: sound id → optional `file` + `synth` fallback + volume |
| `js/assets.js` | `preloadImages(onLoad)`, `getSprite(def, pose)` (null → draw emoji); only loads manifest files |
| `js/data/asset-manifest.js` | **Generated** list of art/sound files present in `assets/` + `spritePaths()`. Run `node tools/build-assets.mjs` after adding files |
| `assets/ref_image/<name>/` | Reference photos of the real people (3 each). **Git-ignored**: never commit or publish them. Used only for the prompts in `docs/prompts/sprite-video-stars.md` (Hasina + 5 seniors, video) and `docs/prompts/sprite-animation.md` (11 small leaders, heroes, hole; image sheets) |
| `assets/` | Art (`enemies/<id>/`, `heroes/<id>/`), sounds (`sfx/enemies|heroes|game/`), music. Layout in `assets/README.md`, prompts in `docs/prompts/` |
| `tools/build-assets.mjs` | Scans `assets/`, writes the manifest, reports missing files per character |
| `tools/gen-art.mjs`, `tools/chroma-key.mjs`, `tools/art/` | **Automated art**: agy image-generator → `art-src/` (git-ignored) → green-screen removal in headless Chromium → `assets/`. See `tools/art/README.md` |
| `tools/cdp.mjs` | Headless-Chromium driver for smoke tests/screenshots: `SHOTS=<dir> W= H= node tools/cdp.mjs <script.mjs>` (`CHROME_BIN=` for full Chrome). Runs muted (`--mute-audio`; the user doesn't want test sound on the PC speakers), `SOUND=1` to hear it |
| `assets/share/` | Painted share-card scenes per mode (`kick.webp`, `catch.webp`, Google Flow; sources in git-ignored `art-src/share/`) |
| `assets/fonts/` | Baloo Da 2 woff2 (Bengali + Latin subsets, SIL OFL, `OFL.txt`): `@font-face` `NE Bangla` / `NE Display` in `css/style.css`; canvas uses `UI_FONT` (`js/game.js`) |
| `js/share.js` | Share loop: `drawCard` (share cards + link preview, the mode's painted scene behind the text), `rankOf`, `headline`, `shareResult`, challenge / WhatsApp / Facebook URLs. Tunables `CONFIG.share` |
| `tools/build-frames.mjs` | Art v3: Flow clips/sheets in `art-src/enemies/<id>/` (green) and `art-src/heroes/<id>/` (magenta) → `assets/<kind>/<id>/<anim>-strip.webp` animation strips + 384 px PNG stills. `URL=about:blank node tools/cdp.mjs tools/build-frames.mjs` (env `ONLY=ids`), then `node tools/build-assets.mjs` |
| `tools/build-logo.mjs` | Logo + app icons from `art-src/logo/logo_c.jpg` (magenta keyed) → `icons/logo.webp`, `icons/icon-*.png`, `apple-touch-icon.png`: `URL=about:blank node tools/cdp.mjs tools/build-logo.mjs` |
| `tools/gen-sfx.mjs`, `tools/sfx/list.mjs` | Sound generation with ElevenLabs (key in git-ignored `.env`): list → `art-src/sfx/` raw → `assets/sfx/<out>.mp3`. Files in `assets/sfx/react/` form the random crook-reaction pool (`playReact`). Then `node tools/build-assets.mjs` |
| `tools/deploy.sh` | Uploads the tracked runtime files to the live site (`game.caughtstudiobangla.com`) by tar over SSH; see "Repo / git state" |
| `tools/og-image.mjs` | Renders the link previews `icons/og-kick.jpg` + `icons/og-catch.jpg` with `drawCard`: `node tools/cdp.mjs tools/og-image.mjs` |
| `kick/index.html`, `catch/index.html` | Share-link landing pages (`CONFIG.share.pages`): that mode's preview tags, then `location.replace('../?c=…')` into the game. Deployed with the rest |
| `js/perks.js` | `BASE_MODS`: per-run modifiers copied to `game.mods` (the upgrade screen was removed 2026-11-12) |
| `js/map.js` | Projection, projected map shapes (`BD`, `INDIA_EDGES`, neighbours, islands), labels, geometry helpers. Built from `js/data/map-bd.js` |
| `js/data/map-bd.js` | **Generated** map data (Natural Earth 10m). Don't edit; run `tools/build-map.mjs` |
| `tools/build-map.mjs` | Node script: Natural Earth GeoJSON → `js/data/map-bd.js` (+ optional preview SVG). See `tools/README.md` |
| `js/i18n.js` | All UI strings (`en` only), `t(key, vars)`, `fmt(n)`. `char.*` = the Bangla nicknames shown in the game; `BOSS` = Hasina's, used inside sentences. How-to rules: `lRules`, `kRules` (3 short lines each) |
| `js/audio.js` | `sfx.*` sound effects, mute state, Hasina's voice: `playTaunt` (3 lines, once each), `playFinalLine` (her last line, then the ending sound), `resetTaunts`, `hushTaunts` |
| `sw.js` | Service worker; `VERSION` (= the build, kept in sync by `set-version.mjs`) + `ASSETS` list |
| `js/version.js` | `BUILD` (the release name, e.g. `kto-v27`) and `bust(url)` → `url?v=BUILD`: every loaded file carries it (cache busting) |
| `tools/set-version.mjs` | Bumps `BUILD` and rewrites every `kto-vNN` in `index.html`, `css/style.css`, `manifest.webmanifest`, `sw.js`. Run before every deploy |

## Conventions & rules (follow these)
1. **Keep it build-free.** Don't introduce bundlers, frameworks or npm deps unless the
   user explicitly asks. All paths stay relative (the site must work in a sub-folder as well as at a domain root).
2. **Every user-visible string goes in `js/i18n.js`** (English only, except the character
   names, which are Bangla nicknames; one `en` table). Use
   `t('key')` in JS or `data-i18n="key"` in HTML. Numbers shown to players go through
   `fmt()` (or pass numbers as `t()` vars, which are auto-formatted).
3. **Balance lives in data, not code.** Character stats → `js/data/enemies.js`. Global
   tunables → `CONFIG` in `js/config.js` (never add magic numbers to `game.js`; rendering-only
   pixel/colour values are the exception). Per-run modifiers → `BASE_MODS` in
   `js/perks.js` (read via `game.mods.*`, never a constant). Kick 'Em numbers → `CONFIG.rush`.
4. **New character** = add entry in `CHARACTERS` + `char.<id>` and `trait.<id>` in
   `js/i18n.js`. The how-to roster table and the mix of both modes pick it up automatically.
   Keep it simple: the user wants a fun game for all ages (no power-ups, no upgrade screens).
5. **Assets**: paths are by convention (`assets/enemies/<id>/<pose>.png`,
   `assets/sfx/enemies/<id>.mp3`, …; see `docs/prompts/`). Drop files in, then run
   `node tools/build-assets.mjs`; only manifest-listed files are requested, everything else
   falls back to emoji / synth. The SW caches assets at runtime; new **JS** files must be
   added to `ASSETS` in `sw.js`.
6. **Test in a real browser module context.** `node --check` treats `.js` as a script and
   misses module errors (e.g. a duplicate import binding broke the whole page once). Use
   `node --input-type=module --check < file.js` and a headless-Chromium smoke test.
7. **Any shipped change → `node tools/set-version.mjs`** (new build, e.g. `kto-v27` → `kto-v28`;
   `tools/deploy.sh` refuses a build that is already live). It updates `js/version.js`, the SW cache
   name and every `?v=` file URL, so nothing old comes from any cache, and open games reload
   themselves onto the new build on their next visit (ARCHITECTURE "PWA"). A new file URL in HTML/CSS
   needs `?v=kto-vNN`; one loaded from JS goes through `bust()`.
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
- Branches: `main` (the current build; pushes no longer deploy anything), `v2` (v2 work branch,
  merged into `main` 2026-11-09), `lasso` (Catch 'Em mode + simplification + 3D art; merged into `main`
  2026-11-12) and `claude/modest-bohr-vzpqz0` (original branch, stale).
  The GitHub *default* branch is still `claude/modest-bohr-vzpqz0`.
- **Live site: https://game.caughtstudiobangla.com/** (since 2026-12-08). The user's
  own cPanel hosting, document root `~/game.caughtstudiobangla.com`. This repo is **public**:
  keep the server name, account and SSH details out of it (they are in Claude's memory file
  `hosting-own-subdomain.md` and in `git config deploy.host`, the local SSH alias). The account
  holds the user's other sites too: touch nothing outside the game's folder.
  **"Go live" = `node tools/set-version.mjs`, commit, `tools/deploy.sh`** (tar over SSH of the tracked runtime files only: `index.html`, `kick/`, `catch/`,
  `css/`, `js/`, `assets/`, `icons/`, `sw.js`, manifest; no rsync on the server), then check the
  site, then commit and push `main` so GitHub matches what is live. A push alone deploys nothing.
  The folder's `.htaccess` on the server (not in the repo; the top block is cPanel's) has the
  game's rules: HTTP → HTTPS, `Cache-Control: no-cache` for html/js/css/webmanifest, manifest
  MIME type. Images and sounds are cached 7 days by the host; the `?v=<build>` on every URL (2026-12-09)
  gets around that, so a changed file can keep its name.
  GitHub Pages is gone (site deleted, workflow disabled, `.github/workflows/pages.yml` deleted).
  `CONFIG.share.url` and the `og:*` tags in `index.html` hold the new address.
- Push as the `mrashidbd` GitHub account (`gh auth switch`); the other local account
  `zuviarbd` has no write access.
- Content note: this is a political satire / fan game. Character names other than the
  tier-1 target are intentional placeholders; the user will decide the real roster.
