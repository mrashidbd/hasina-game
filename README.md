# No Entry! 🚫🇧🇩

A browser game for desktop and mobile, installable as a PWA. Two modes: **Catch 'Em** (main:
rope the crooks and jail them) and **Kick 'Em** (kick them back over the border). The UI is in English; the
characters are shown with Bangla nicknames (since 2026-12-07, see [Character tiers](#character-tiers)). Bangladesh sits in the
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
on the same Wi-Fi (the PWA install prompt needs HTTPS, so it only shows on a deployed copy).

## Deploy

**Live at https://game.caughtstudiobangla.com/** (the owner's own hosting, since 2026-12-08).
To publish the current working tree's tracked game files:

```bash
tools/deploy.sh
```

It packs `index.html`, `css/`, `js/`, `assets/`, `icons/`, `sw.js` and the manifest and unpacks
them over SSH into the subdomain's folder (the SSH host alias is set once with
`git config deploy.host <alias>`). Run `node tools/set-version.mjs` first (new build name for the cache busting; the deploy script refuses a build that is already live). GitHub Pages was removed on 2026-12-07; a push
to `main` only updates the code repository.

It is a plain static site: copy the folder to any static host that serves HTTPS. All paths are
relative, so it works at the root of a domain or in a sub-folder.

When the new address is known, change `CONFIG.share.url` in `js/config.js` and the `og:url`,
`og:image` and `twitter:image` tags in `index.html` (they still point at the old address).

When you ship changes, run `node tools/set-version.mjs`: it gives the release a new build name
(`js/version.js`) and puts it on every file URL (`?v=`), so browsers, the host's cache and installed
players all fetch the new files.

## Project layout

| File | What it does |
|---|---|
| `index.html` | Screens (menu, how-to, pause, game over) and the HUD |
| `css/style.css` | UI styling, responsive, safe-area aware (notches) |
| `js/map.js` | Map shapes (Bangladesh, borders tagged India / Myanmar / coast, neighbours, islands), projection, geometry helpers |
| `js/data/map-bd.js` / `tools/build-map.mjs` | Generated map data from Natural Earth (public domain) and the script that builds it |
| `js/config.js` | **All global tunables** (`CONFIG`): layout, spawns, Kick 'Em (`rush`), Catch 'Em (`lasso`), share… |
| `js/data/enemies.js` | **Roster and balance**: tiers, emoji, sprites, HP, speed, points, behaviours |
| `js/data/heroes.js` / `js/data/sounds.js` | Self characters; sound catalogue (files with synth fallback) |
| `js/assets.js` | Sprite loading with emoji fallback |
| `js/perks.js` | Per-run modifiers (`BASE_MODS`) |
| `js/game.js` | Game engine and the Kick 'Em rules: spawning, movement, input, scoring, rendering |
| `js/lasso.js` | Catch 'Em mode (extends the engine): hero, rope, jail, Hasina finale |
| `js/audio.js` | Sound: plays files from `assets/sfx/` when present, synthesized WebAudio fallback otherwise; random crook reactions (`assets/sfx/react/`) |
| `js/i18n.js` | All UI text (English) and the characters' display names (Bangla nicknames) |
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
3. A crook who walks into Bangladesh is not a lost life. He is only counted (HUD "GOT IN"); then a
   **police officer** runs out of the **jail at Dhaka** (centre of the map), grabs him and drags him
   into it (the jail sign counts them; up to 6 officers at once, `CONFIG.police`). He is out of play
   and can't join her gang. You only miss his point.
4. **Act 2, the finale.** At 0:00 Hasina's hole opens at once, with no announcement. The crooks
   **still on the map** at that moment become her gang (up to 8; any more run off, neither
   scored nor "got in"): they run (3 map units/s) to their places behind her hole, two abreast.
   The hole is picked where she has the longest walk and the gang has room on screen (on a
   phone: north of the border). Left alone she reaches the border in 6 s; every tap kicks her
   back 4% of that walk. She takes 20 kicks, plus 2 for each crook behind her, and walks 6%
   faster per crook. A tap on a gang member counts as a kick on her. So: clear the map before
   the clock runs out.
5. Kick her out: **you win** (+25). She crosses the border: **"SHE GOT IN!"**; the score still counts.
6. Kicked crooks sometimes say a funny line in a speech bubble (`quips` in `js/i18n.js`).

Hasina's voice (both modes): she says her 3 taunt lines once each, in order, then stays quiet.
When she is kicked out (or lands in the jail in Catch 'Em) she says her last line, and the
winning sound plays 0.3 s after that line is over.

## Character tiers

Everything is configured in `js/data/enemies.js` (global numbers in `js/config.js`). Names
are in `js/i18n.js` under `char`. Art and sound prompts per character are in
`docs/prompts/`. Until art exists each character is an emoji on a coloured circle.

| Tier | Who | If they get in |
|---|---|---|
| **1. Main target** | Hasina | Kick 'Em: the run ends without the win bonus ("SHE GOT IN!"). Catch 'Em: she does not walk in; if she is not jailed in 30 s she gets away and the run is lost |
| **2. Senior leaders** | 5 characters | Kick 'Em: counted as "got in", no penalty. Catch 'Em: they stay outside (nobody sneaks in any more) |
| **3. Small leaders** | 11 characters | Same as senior leaders |

The Strength and Points columns below are the **Catch 'Em** values (how hard the rope pull is,
and the points for a lockup). In Kick 'Em every small leader is 1 kick for 1 point and every
senior leader 3 kicks for 3 points; only the zig-zag runners keep a special
behaviour there. Behaviours marked 🪢 exist in Catch 'Em only.

**Names.** Since 2026-12-07 the game shows every character under a Bangla nickname (`char.*`
in `js/i18n.js`; Hasina's is the constant `BOSS`, also used inside sentences). The ids in the
code are unchanged, and this README keeps using the old names to explain the rules.

| ID | Old name | Shown in the game as | Tier | Strength | Points | Behaviour |
|---|---|---|---|---|---|---|
| `hasina` | Hasina | ফেরাউন | 1 | 15 | 1000 | The finale of both modes; has her own voice lines |
| `nanok` | Nanok | পিনিক | 2 | 3 | 50 | Heavy |
| `taposh` | Taposh | আহো ভাতিজা | 2 | 2 | 60 | Quick |
| `quader` | Obaidul Quader | কাউয়া | 2 | 4 | 80 | 🪢 Keeps calling in small leaders (until Hasina comes) |
| `arafat` | Arafat | কুমড়ো পটাশ | 2 | 2 | 70 | Basic senior |
| `shamim` | Samim Osman | বোরকা শামীম | 2 | 7 | 120 | Slow; very tough on the rope |
| `nazmul` | Siddique Nazmul | কালা মাগুর | 3 | 1 | 10 | Basic |
| `zakir` | Zakir | কাচড়া | 3 | 1 | 10 | Basic |
| `momotaz` | Momotaz | শিল্পী খালা | 3 | 1 | 12 | Basic |
| `inan` | Inan | সান্ডা | 3 | 1 | 20 | Fast, zig-zags |
| `shohag` | Shohag | গোবদা | 3 | 1 | 20 | Fast, zig-zags |
| `saddam` | Saddam | হিজড়া | 3 | 1 | 8 | Small and quick |
| `murad` | Murad | টাকলা | 3 | 1 | 22 | Fastest, zig-zags |
| `ferdous` | Ferdous | ফটকা | 3 | 1 | 25 | Basic |
| `mahi` | Mahiya Mahi | ট্রাক | 3 | 1 | 25 | Basic |
| `somrat` | Somrat | ক্যাসিনো সম্রাট | 3 | 1 | 15 | 🪢 Splits into two basic leaders when roped (not once Hasina is here) |
| `riyaz` | Riyaz | ইউরোপ | 3 | 1 | 15 | 🪢 Splits into two basic leaders when roped (not once Hasina is here) |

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
compared). There are no combos, bonuses, penalties or hearts in Kick 'Em
(Catch 'Em keeps its combo). The result screen shows the stars and a hint: the
score for the next star after a win, or "clear the map before the clock runs out" after a loss
with a gang behind her.

- Walking speed grows from ×1.0 to ×1.55 over the 45 seconds.
- Line-up: every small leader has weight `1 + 0.3`, every senior leader `0.8 + 0.28` (`CONFIG.waves`),
  so about 3 in 10 are seniors. A character doesn't come again until 7 others have appeared
  (`CONFIG.spawn.noRepeat`), and never while the same one is still on the map.

## Catch 'Em mode 🪢
A second mode, picked on the menu (code: `js/lasso.js`, numbers: `CONFIG.lasso`, design:
`docs/PLAN-lasso.md`). It uses the same characters, heroes, art and sounds.

- The crooks **lurk outside Bangladesh** on Indian land. Senior leaders move fast and
  erratically.
- Your hero **starts on top of the jail at Dhaka** and just idles there: stands, takes a few
  steps, stands again (no more laps around the jail, and no ⇄ button, since 2026-12-09).
- **Tap a crook (or a spot)**:
  - within reach (3 map units ≈ 300 km, the faint ring) the rope flies at once and homes in
    on the crook;
  - out of reach, the hero runs only as far as needed to get it in reach, then throws. A new
    tap during the run changes the target.
  - After a lockup he **cheers on the spot**, then idles **where he stands** (no walk back).
- 1-kick crooks are pulled in at once. Tougher ones fill a **tug meter** while you tap fast;
  if it empties, the rope snaps, the crook runs off and you **lose points** (the crook's own
  points; 200 for Hasina). Keep tapping: after 0.8 s without a tap the meter drains 3× faster.
- A character never appears while the same one is already on the map (both modes).
- Caught crooks are **flung into the jail**. Every 6 lockups is a level-up: more crooks,
  faster crooks. (The HUD no longer shows the level; the "LEVEL n!" banner still does.)
- The run has a **45-second clock** (`CONFIG.lasso.rushTime`; HUD: SCORE, TIME, JAILED and the
  combo). Nobody sneaks in and there are no lives any more (removed 2026-12-07).
- When the clock reaches 0 **Hasina** comes, once, and the finale starts (`CONFIG.lasso.finale`).
  From then on there are no new crooks, no called-in helpers, no splitting and no level-ups.
  - her hole opens where the line has room on screen (on a phone: north of the border). Every
    crook on the map reacts within 0.1–0.3 s and dashes (0.35 s)
    to **line up behind her hole** (at most 8; any more run off), so the line stands before she
    is out. Only she can be roped: a tap on or next to a follower throws at her.
  - she then **parades along the border** in one direction with the line behind her like a
    train (turning round where the land ends).
  - once she is roped the followers **hold on in a chain** and pull back, which makes her heavy.
    As you keep tapping they lose their grip one by one (+20 each) and the pull gets lighter.
  - if the rope snaps, those who already fell stay gone, and you can throw again.
  - **Locking her up wins the game.** If she is not in jail after 30 s on the map (time on the
    rope does not count), she gets away and the run is **lost**: "SHE GOT AWAY!".

| Source | Points |
|---|---|
| Lockup | Base points × combo multiplier (Hasina 1000 × multiplier) |
| A follower loses his grip in the finale | +20 |
| The rope snaps | minus the crook's own points (200 for Hasina), never below 0 |
| Win | No extra bonus: her 1000 × multiplier is the prize |

The best score is saved on the device under a new record (`kto-best-catch`); scores from the
old rules with lives are not compared.

The HUD shows a small yellow bar under the combo counter: the time left to keep the combo going.

There are **no power-ups** any more: Freeze and Shield were removed on 2026-12-07 (Border Wall,
Charge, the Sweep button and the between-wave upgrades went on 2026-11-12), to keep the game
easy to pick up.

## Start screen and how-to
- The start screen is built for phones: the big Caught Studio Bangla logo with "presents" under
  it, the game logo, the question, then the two modes **side by side** as cards (a hero picture,
  the mode name and one line: "Rope them into jail" / "Kick them back out"), and a row with
  How to play / Install and the best scores. A 🔊 button top right turns the sound on/off (the
  same setting as the in-game button). On screens up to 560 px wide it fills the whole screen over a backdrop in the
  Caught Studio Bangla red (with drifting specks and waves, also on the game-over screen and on desktops) instead of sitting in a box. The tagline is no longer shown there (only on the
  quick-play screen of shared links).
- The how-to screen has 3 short rule lines per mode (`lRules`, `kRules` in `js/i18n.js`) and the
  roster of characters.

## Sharing and challenge links
- The game-over screen shows a funny headline ("Scored 85 kicking crooks out, then sent ফেরাউন
  packing!") and a **share card** image (no rank titles since 2026-12-06). Share it through
  the phone's share sheet, WhatsApp, Facebook, or save a story-size image.
- Shared links carry the score: `?c=<score>&k=<1 if Hasina was beaten>&m=classic|lasso`.
  A friend who opens one sees "Your friend scored … Can you beat that?" and one PLAY button.
- `?play=classic` or `?play=lasso` skips the menu and hero select (handy for posts and ads).
- Shared results link to `/kick/` or `/catch/`, which show that mode's link preview
  (`icons/og-kick.jpg`, `icons/og-catch.jpg`) and forward to the game. Rebuild the previews with
  `node tools/cdp.mjs tools/og-image.mjs`.
- Share cards and previews are in the Caught Studio Bangla colours: red text area, the studio logo
  huge and faint behind it, and the studio logo with "presents" at the top.
- Logo and app icons: `icons/logo.webp`, `icons/icon-*.png` (rebuild: `URL=about:blank node tools/cdp.mjs tools/build-logo.mjs`).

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
- [x] Power-ups (Freeze, Shield): removed 2026-12-07 for simplicity
- [ ] More accurate border outline (GeoJSON simplified with mapshaper)
- [ ] Online leaderboard (e.g. Supabase or Firebase) and a daily challenge seed
- [x] Splitter intruder (`small5`)
- [ ] More intruder types: a decoy that costs points if you tap it, one that tunnels underground
- [x] Upgrades between waves (added, then removed 2026-11-12 for simplicity)
- [ ] Endless mode vs. campaign with set levels per border district
