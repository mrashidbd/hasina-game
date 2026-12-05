# No Entry! 🚫🇧🇩

A browser game for desktop and mobile, installable as a PWA. Two modes: **Catch 'Em** (main:
rope the crooks and jail them) and **Kick 'Em** (kick them back over the border). English only. Bangladesh sits in the
middle of the screen, and intruders try to get in across the border from India. Tap them before they
cross. If even one gets in, the game is over.

> All characters are placeholder ("dummy") art for now. See [Swapping in real characters](#swapping-in-real-characters).

## Run locally

It's a plain static site with no build step. Serve the folder with any static server
(ES modules and the service worker don't work over `file://`):

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. To test on your phone, open `http://<your-computer-ip>:8080`
on the same Wi-Fi (the PWA install prompt needs HTTPS, so use the deployed version for that).

## Deploy (GitHub Pages)

`.github/workflows/pages.yml` publishes the site on every push to `main`.
One-time setup: **Settings → Pages → Source: GitHub Actions**.
All paths are relative, so the site also works under `https://<user>.github.io/hasina-game/`.
It can be hosted on any static host too (Netlify, Vercel, Cloudflare Pages).

When you ship changes, bump `VERSION` in `sw.js` so installed players get the update.

## Project layout

| File | What it does |
|---|---|
| `index.html` | Screens (menu, how-to, pause, game over) and the HUD |
| `css/style.css` | UI styling, responsive, safe-area aware (notches) |
| `js/map.js` | Map shapes (Bangladesh, borders tagged India / Myanmar / coast, neighbours, islands), projection, geometry helpers |
| `js/data/map-bd.js` / `tools/build-map.mjs` | Generated map data from Natural Earth (public domain) and the script that builds it |
| `js/config.js` | **All global tunables** (`CONFIG`): waves, spawns, scoring, power-ups, kick… |
| `js/data/enemies.js` | **Roster and balance**: tiers, penalties, emoji, sprites, HP, speed, points, behaviours; power-ups |
| `js/data/heroes.js` / `js/data/sounds.js` | Self characters; sound catalogue (files with synth fallback) |
| `js/assets.js` | Sprite loading with emoji fallback |
| `js/perks.js` | Per-run modifiers (`BASE_MODS`) |
| `js/game.js` | Game engine: waves, spawning, movement, input, scoring, rendering |
| `js/audio.js` | Sound: plays files from `assets/sfx/` when present, synthesized WebAudio fallback otherwise; random crook reactions (`assets/sfx/react/`) |
| `js/i18n.js` | All UI text (English only) |
| `js/main.js` | UI wiring, high score (localStorage), share, install prompt, SW registration |
| `sw.js` / `manifest.webmanifest` / `icons/` | PWA: offline cache, install metadata, icons |
| `CLAUDE.md` / `AGENTS.md` / `docs/` | Developer & AI-agent docs: conventions, architecture, changelog, TODO |

---

# Game design

## Core loop
1. A wave starts and intruders spawn **outside the India-facing border**: west, north and east.
   They don't come from the sea or the Myanmar side. Each one climbs out of a **hole** that
   opens in the ground 0.7 s before (a gold hole with a 👑 for Hasina). While climbing out
   (0.45 s) they can already be tapped but don't move yet.
2. Each one walks to a point on the border and then heads for Dhaka.
3. Before the run the player picks a **hero** (Farmer, Student ♂, Student ♀, Common People).
   The player **taps or clicks** intruders; the hero pops up and kicks them, and caught
   intruders run back towards India and fade away. Tough ones take several kicks, and each kick knocks them back a little.
4. What happens when someone gets in depends on their **tier** (below). Only Hasina ends the game.
5. When a wave is cleared there's a bonus and a short break, then the next, harder wave starts.
   There are no upgrade screens or extra buttons: just tap and catch (kept simple for all ages).
6. Caught crooks sometimes say a funny line in a speech bubble ("Ouch!", "It wasn't me!"),
   (`quips` in `js/i18n.js`, chances in `CONFIG.fun`).
7. While Hasina is on the map, a gold HP bar under the HUD shows how much she has left.

## Character tiers

Everything is configured in `js/data/enemies.js` (global numbers in `js/config.js`). Names, in
are in `js/i18n.js` under `char`. Art and sound prompts per character are in
`docs/prompts/`. Until art exists each character is an emoji on a coloured circle.

| Tier | Who | If they get in |
|---|---|---|
| **1. Main target** | Hasina | **Game over.** A 🛡️ shield, if you have one, throws her back to where she started instead |
| **2. Senior leaders** | 5 characters | **−200 points** (score never drops below 0) and **−1 ❤️** |
| **3. Small leaders** | 11 characters | **−50 points** and **−1 ❤️** |

| ID | Name | Tier | Kicks | Points | From wave | Behaviour |
|---|---|---|---|---|---|---|
| `hasina` | Hasina | 1 | 15 (+5 each time she returns) | 500 | every 3rd wave; kicked out 3 times = you win | Slow, gold aura, calls in helpers, always drops a power-up |
| `nanok` | Nanok | 2 | 3 | 50 | 1 | Heavy |
| `taposh` | Taposh | 2 | 2 | 60 | 1 | Jumps sideways when kicked |
| `quader` | Obaidul Quader | 2 | 4 | 80 | 1 | Keeps calling in small leaders |
| `arafat` | Arafat | 2 | 2 | 70 | 1 | Flickers in and out of view |
| `shamim` | Samim Osman | 2 | 7 | 120 | 1 | Very tough, very slow |
| `nazmul` | Siddique Nazmul | 3 | 1 | 10 | 1 | Basic |
| `zakir` | Zakir | 3 | 1 | 10 | 1 | Basic |
| `momotaz` | Momotaz | 3 | 1 | 12 | 1 | Basic |
| `inan` | Inan | 3 | 1 | 20 | 1 | Fast, zig-zags |
| `shohag` | Shohag | 3 | 1 | 20 | 1 | Fast, zig-zags |
| `saddam` | Saddam | 3 | 1 | 8 | 1 | Comes in packs of 3 |
| `murad` | Murad | 3 | 1 | 22 | 1 | Fastest, zig-zags |
| `ferdous` | Ferdous | 3 | 1 | 25 | 1 | Fades in and out of view |
| `mahi` | Mahiya Mahi | 3 | 1 | 25 | 1 | Fades in and out of view |
| `somrat` | Somrat | 3 | 1 | 15 | 1 | Splits into two basic leaders when kicked (not when swept) |
| `riyaz` | Riyaz | 3 | 1 | 15 | 1 | Splits into two basic leaders when kicked (not when swept) |

To add a character, copy an entry in `CHARACTERS`, give it a new ID, and add its name and trait
to both languages in `i18n.js`. It joins the wave mix from its `unlock` wave (all are 1 now: everyone is in the mix from the start) and automatically
gets art/sound slots (`assets/enemies/<id>/…`, `assets/sfx/enemies/<id>.mp3`).

## Point system

| Source | Points |
|---|---|
| Catch | Base points × **combo multiplier** |
| Combo | Catches less than 1.5 s apart build a combo. Multiplier = 1 + ⌊(combo−1)/5⌋, up to **×5**. A missed tap or a leak resets it |
| Close call | **+25** for catching an intruder within ~12 km of the border |
| Wave clear | **+50 × wave number** |
| Sharpshooter | **+25 × wave number** if accuracy in that wave is ≥ 90% |
| Sealed border | **+30 × wave number** if nobody got in during that wave |
| Senior leader gets in | **−200** (never more than your current score) |
| Small leader gets in | **−50** |

High score and best wave are saved on the device (also when you quit a run from the pause menu). The game-over screen shows how many got in
and how many points that cost.

## Difficulty curve
- Intruders per wave: `6 + 2.2 × wave`, small and senior leaders mixed from wave 1 (about 1 in 5 is a senior at the start)
- Spawn interval: `1.25 s × 0.9^(wave−1)`, minimum 0.26 s. From wave 3 there's a 30% chance of a double spawn.
- Speed multiplier: `1.1 + 0.08 × (wave−1)`, capped at ×2.3
- Wave mix: the basic leaders are the backbone (fixed weights: Nazmul 4, Zakir 4, Momotaz 2). Every other small leader has weight `1 + 0.3 × wave`, every senior leader `0.8 + 0.28 × wave` (`CONFIG.waves`).
- Hasina appears every 3rd wave with 5 more HP each time.
- **Ending:** you have 5 ❤️. Each senior/small leader that gets in costs one (plus points); at 0 the border falls ("OVERRUN!"). Hasina getting in is still instant game over. **Kick Hasina out 3 times and she gives up: you win** (+1,000, +200 per ❤️ left). Values: `CONFIG.classic`.

## Catch 'Em mode 🪢
A second mode, picked on the menu (code: `js/lasso.js`, numbers: `CONFIG.lasso`, design:
`docs/PLAN-lasso.md`). It uses the same characters, heroes, art and sounds.

- The crooks **lurk outside Bangladesh** on Indian land. Tier 2 and Hasina move fast and
  erratically.
- Your hero **circles the jail at Dhaka**; ⇄ (or <kbd>R</kbd>) reverses the direction.
- **Tap a crook (or a spot)**:
  - within reach (3 map units ≈ 300 km, the faint ring) the rope flies at once and homes in
    on the crook;
  - out of reach, the hero runs over until it is in reach, throws, then goes back to
    circling.
- Stealthy crooks can't be roped while faded, and Taposh may hop out of the loop.
- 1-kick crooks are pulled in at once. Tougher ones fill a **tug meter** while you tap fast;
  if it empties, the rope snaps, the crook runs off and you **lose points** (the crook's own
  points; 200 for Hasina). Keep tapping: after 0.8 s without a tap the meter drains 3× faster.
- At most **2 of the same character** are on the map at once (both modes).
- Caught crooks are **flung into the jail**. Every 6 lockups is a level-up: more crooks,
  faster crooks, more sneaking.
- Every few seconds one crook **sneaks in** and runs for Dhaka. 3 that get in = game over
  (a 🛡️ shield blocks one).
- **Hasina** appears after 12 lockups. She is the fastest and pulls hardest, and slips away
  after 30 s if not caught (then comes back). **Locking her up wins the game.**

| Source | Points |
|---|---|
| Lockup | Base points × combo multiplier (Hasina 1000 × multiplier) |
| Win | **+500** per ❤️ left |
| A crook gets in | −1 ❤️ (no points lost) |

Power-ups: ❄️ Freeze (also stops sneakers) and 🛡️ Shield.

## Power-ups
Any catch has a 7% chance to drop one, and Hasina always drops one. Tap a power-up to collect it.
It disappears after 6 s.

| | Effect |
|---|---|
| ❄️ Freeze | All intruders stop for 4 s |
| 🛡️ Shield | Throws Hasina back once (stack up to 3) |

That's all: Border Wall, Charge, the Sweep button and the between-wave upgrades were removed on
2026-11-12 to keep the game easy to pick up.

The HUD shows a small yellow bar under the combo counter: the time left to keep the combo going.

## Sharing and challenge links
- The game-over screen shows a funny headline ("Hasina's comeback attempts: 3. Kicked out:
  2!"), a rank (Sleepy guard → Border legend) and a **share card** image. Share it through
  the phone's share sheet, WhatsApp, Facebook, or save a story-size image.
- Shared links carry the score: `?c=<score>&k=<times Hasina was kicked back>&m=classic|lasso`.
  A friend who opens one sees "Your friend scored … Can you beat that?" and one PLAY button.
- `?play=classic` or `?play=lasso` skips the menu and hero select (handy for posts and ads).
- Link previews use `icons/og-image.jpg` (rebuild: `node tools/cdp.mjs tools/og-image.mjs`).
- Logo and app icons: `icons/logo.webp`, `icons/icon-*.png` (rebuild: `URL=about:blank node tools/cdp.mjs tools/build-logo.mjs`).

| Rank | Classic (crooks caught) | Catch 'Em (lockups) |
|---|---|---|
| Sleepy guard | 0–9 | 0–4 |
| Rookie guard | 10+ | 5+ |
| Border watcher | 30+ | 12+ |
| Kick master | 60+ | 20+ |
| Comeback canceller | 100+ | 30+ (or a win) |
| Border legend | 160+ | 45+ |

## Controls
- Mobile: tap
- Desktop: click. <kbd>R</kbd> turns the hero (Catch 'Em), <kbd>P</kbd>/<kbd>Esc</kbd> pauses, <kbd>Enter</kbd> starts.
- The game pauses automatically when the app goes to the background.

## Swapping in real characters
**Automatic (no drawing needed):** `node tools/gen-art.mjs` generates every character with agy's
image generator (3D toy style), `node tools/chroma-key.mjs` removes the green background, then
`node tools/build-assets.mjs`. One image per character is enough; other poses are animated by
the game. Details: `tools/art/README.md`.

**With Google Flow / Gemini web:** paste the batches from `docs/prompts/flow-batches.md`, save
each image as `art-src/<kind>/<id>.png` (or .jpg), then run the last two commands above.

**By hand:** art and sound prompts are in `docs/prompts/`. Put the generated files in `assets/` using exactly
the names listed there (see `assets/README.md`), then run:

```bash
node tools/build-assets.mjs
```

It updates `js/data/asset-manifest.js` (the game only loads files listed there, so missing files
never cause errors) and prints which files are still missing. Art is drawn full-body, facing
the way the character walks. Until a file exists the game draws the emoji and plays the
built-in synth sound. Names live in `js/i18n.js` (`char.*`, `hero.*`). The service worker caches
assets automatically after first load.

## Roadmap / ideas
- [ ] Real names and art for the tier 2 and tier 3 characters
- [ ] A proper art pass on the flag and border
- [ ] Background music and Bangla voice lines ("Dhoro!", "Palao!")
- [ ] More accurate border outline (GeoJSON simplified with mapshaper)
- [ ] Online leaderboard (e.g. Supabase or Firebase) and a daily challenge seed
- [x] Splitter intruder (`small5`)
- [ ] More intruder types: a decoy that costs points if you tap it, one that tunnels underground
- [x] Upgrades between waves (added, then removed 2026-11-12 for simplicity)
- [ ] Endless mode vs. campaign with set levels per border district
