# No Entry! 🚫🇧🇩

A browser game for desktop and mobile, installable as a PWA. Two modes: **Catch 'Em** (main:
rope the crooks and jail them) and **Kick 'Em** (kick them back over the border). English only. Bangladesh sits in the
middle of the screen, and intruders try to get in across the border from India. Tap them before they
cross.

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
| `js/config.js` | **All global tunables** (`CONFIG`): layout, spawns, Kick 'Em (`rush`), Catch 'Em (`lasso`), power-ups, share… |
| `js/data/enemies.js` | **Roster and balance**: tiers, emoji, sprites, HP, speed, points, behaviours; power-ups |
| `js/data/heroes.js` / `js/data/sounds.js` | Self characters; sound catalogue (files with synth fallback) |
| `js/assets.js` | Sprite loading with emoji fallback |
| `js/perks.js` | Per-run modifiers (`BASE_MODS`) |
| `js/game.js` | Game engine and the Kick 'Em rules: spawning, movement, input, scoring, rendering |
| `js/lasso.js` | Catch 'Em mode (extends the engine): hero, rope, jail, Hasina finale |
| `js/audio.js` | Sound: plays files from `assets/sfx/` when present, synthesized WebAudio fallback otherwise; random crook reactions (`assets/sfx/react/`) |
| `js/i18n.js` | All UI text (English only) |
| `js/main.js` | UI wiring, high score (localStorage), share, install prompt, SW registration |
| `sw.js` / `manifest.webmanifest` / `icons/` | PWA: offline cache, install metadata, icons |
| `CLAUDE.md` / `AGENTS.md` / `docs/` | Developer & AI-agent docs: conventions, architecture, changelog, TODO |

---

# Game design

## Kick 'Em 🦶: how a run goes ("Kick Rush", since 2026-12-05)
One run is about a minute and always ends with Hasina. Numbers are in `CONFIG.rush`.

1. Before the run the player picks a **hero** (Farmer, Student ♂, Student ♀, Common People).
2. **Act 1, the rush (45 s).** Crooks climb out of **holes** outside the India-facing border
   (west, north, east), faster and faster: one every 1.0 s at the start, every 0.38 s at the end.
   **Tap** one and the hero kicks it back out. A small leader takes 1 kick, a senior leader 3.
3. A crook who walks into Bangladesh is not a lost life: he **comes back with Hasina** (up to 8).
4. **Act 2, the finale.** At 0:00 everyone still outside runs off and Hasina climbs out of a
   hole, with the crooks who got in climbing out behind her, two abreast. The hole is picked
   where she has the longest walk and the gang has room on screen (on a phone: north of the
   border). Left alone she reaches the border in 6 s; every tap kicks her back 4% of that walk.
   She takes 20 kicks, plus 2 for each crook behind her, and walks 6% faster per crook. A tap on
   a gang member counts as a kick on her.
5. Kick her out: **you win** (+25). She crosses the border: **"SHE GOT IN!"**; the score still counts.
6. Kicked crooks sometimes say a funny line in a speech bubble (`quips` in `js/i18n.js`).

## Character tiers

Everything is configured in `js/data/enemies.js` (global numbers in `js/config.js`). Names
are in `js/i18n.js` under `char`. Art and sound prompts per character are in
`docs/prompts/`. Until art exists each character is an emoji on a coloured circle.

| Tier | Who | If they get in |
|---|---|---|
| **1. Main target** | Hasina | Kick 'Em: the run ends without the win bonus. Catch 'Em: she never sneaks in; jail her to win |
| **2. Senior leaders** | 5 characters | Kick 'Em: he joins Hasina's gang for the finale. Catch 'Em: −1 ❤️ |
| **3. Small leaders** | 11 characters | Same as senior leaders |

The Strength and Points columns below are the **Catch 'Em** values (how hard the rope pull is,
and the points for a lockup). In Kick 'Em every small leader is 1 kick for 1 point and every
senior leader 3 kicks for 3 points; only the zig-zag runners and the pack keep a special
behaviour there. Behaviours marked 🪢 exist in Catch 'Em only.

| ID | Name | Tier | Strength | Points | Behaviour |
|---|---|---|---|---|---|
| `hasina` | Hasina | 1 | 15 (+5 each time she returns) | 1000 | The finale of both modes; has her own voice lines |
| `nanok` | Nanok | 2 | 3 | 50 | Heavy |
| `taposh` | Taposh | 2 | 2 | 60 | 🪢 May hop out of the loop |
| `quader` | Obaidul Quader | 2 | 4 | 80 | 🪢 Keeps calling in small leaders |
| `arafat` | Arafat | 2 | 2 | 70 | 🪢 Flickers in and out of view |
| `shamim` | Samim Osman | 2 | 7 | 120 | Slow; very tough on the rope |
| `nazmul` | Siddique Nazmul | 3 | 1 | 10 | Basic |
| `zakir` | Zakir | 3 | 1 | 10 | Basic |
| `momotaz` | Momotaz | 3 | 1 | 12 | Basic |
| `inan` | Inan | 3 | 1 | 20 | Fast, zig-zags |
| `shohag` | Shohag | 3 | 1 | 20 | Fast, zig-zags |
| `saddam` | Saddam | 3 | 1 | 8 | Comes in packs of 3 |
| `murad` | Murad | 3 | 1 | 22 | Fastest, zig-zags |
| `ferdous` | Ferdous | 3 | 1 | 25 | 🪢 Fades in and out of view |
| `mahi` | Mahiya Mahi | 3 | 1 | 25 | 🪢 Fades in and out of view |
| `somrat` | Somrat | 3 | 1 | 15 | 🪢 Splits into two basic leaders when roped |
| `riyaz` | Riyaz | 3 | 1 | 15 | 🪢 Splits into two basic leaders when roped |

To add a character, copy an entry in `CHARACTERS`, give it a new ID, and add its name and trait
in `i18n.js`. It joins the mix of both modes right away and automatically
gets art/sound slots (`assets/enemies/<id>/…`, `assets/sfx/enemies/<id>.mp3`).

## Kick 'Em score

| Source | Score |
|---|---|
| Small leader kicked out | **1** |
| Senior leader kicked out (3 kicks) | **3** |
| Hasina kicked out | **+25** |
| Stars | ⭐ 40 · ⭐⭐ 70 · ⭐⭐⭐ 100 |

The best score is saved on the device (its own record: the old wave-based scores are not
compared). There are no combos, bonuses, penalties, hearts or power-ups in Kick 'Em any more
(Catch 'Em keeps its combo and power-ups). The result screen shows the stars and a hint: the
score for the next star after a win, or "keep them out" after a loss.

- Walking speed grows from ×1.0 to ×1.55 over the 45 seconds.
- Line-up: every small leader has weight `1 + 0.3`, every senior leader `0.8 + 0.28` (`CONFIG.waves`),
  so about 3 in 10 are seniors. A character doesn't come again until 7 others have appeared
  (`CONFIG.spawn.noRepeat`), and at most 2 of the same character are on the map.

## Catch 'Em mode 🪢
A second mode, picked on the menu (code: `js/lasso.js`, numbers: `CONFIG.lasso`, design:
`docs/PLAN-lasso.md`). It uses the same characters, heroes, art and sounds.

- The crooks **lurk outside Bangladesh** on Indian land. Senior leaders move fast and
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
- **Hasina** appears after 12 lockups, and the finale starts (`CONFIG.lasso.finale`):
  - her hole opens where the line has room on screen (on a phone: north of the border). No new
    crooks and no sneak-ins; every crook on the map reacts within 0.1–0.3 s and dashes (0.35 s)
    to **line up behind her hole** (at most 8; any more run off), so the line stands before she
    is out. Only she can be roped: a tap on or next to a follower throws at her.
  - she then **parades along the border** in one direction with the line behind her like a
    train (turning round where the land ends).
  - once she is roped the followers **hold on in a chain** and pull back, which makes her heavy.
    As you keep tapping they lose their grip one by one (+20 each) and the pull gets lighter.
  - if the rope snaps, those who already fell stay gone. She slips away after 30 s if not caught
    (then comes back, 20 s later). **Locking her up wins the game.**

| Source | Points |
|---|---|
| Lockup | Base points × combo multiplier (Hasina 1000 × multiplier) |
| Win | **+500** per ❤️ left |
| A crook gets in | −1 ❤️ (no points lost) |

Power-ups: ❄️ Freeze (also stops sneakers) and 🛡️ Shield.

## Power-ups (Catch 'Em only)
Any lockup has a 7% chance to drop one, and Hasina always drops one. Tap a power-up to collect it.
It disappears after 6 s.

| | Effect |
|---|---|
| ❄️ Freeze | All intruders stop for 4 s |
| 🛡️ Shield | Catch 'Em: throws back one crook who reaches Dhaka (stack up to 3) |

That's all: Border Wall, Charge, the Sweep button and the between-wave upgrades were removed on
2026-11-12 to keep the game easy to pick up.

The HUD shows a small yellow bar under the combo counter: the time left to keep the combo going.

## Sharing and challenge links
- The game-over screen shows a funny headline ("Scored 85 kicking crooks out, then sent Hasina
  packing!"), a rank (Sleepy guard → Border legend) and a **share card** image. Share it through
  the phone's share sheet, WhatsApp, Facebook, or save a story-size image.
- Shared links carry the score: `?c=<score>&k=<1 if Hasina was beaten>&m=classic|lasso`.
  A friend who opens one sees "Your friend scored … Can you beat that?" and one PLAY button.
- `?play=classic` or `?play=lasso` skips the menu and hero select (handy for posts and ads).
- Link previews use `icons/og-image.jpg` (rebuild: `node tools/cdp.mjs tools/og-image.mjs`).
- Logo and app icons: `icons/logo.webp`, `icons/icon-*.png` (rebuild: `URL=about:blank node tools/cdp.mjs tools/build-logo.mjs`).

| Rank | Kick 'Em (score) | Catch 'Em (lockups) |
|---|---|---|
| Sleepy guard | 0–14 | 0–4 |
| Rookie guard | 15+ | 5+ |
| Border watcher | 35+ | 12+ |
| Kick master | 60+ | 20+ |
| Comeback canceller | 85+ | 30+ (or a win) |
| Border legend | 110+ | 45+ |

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
