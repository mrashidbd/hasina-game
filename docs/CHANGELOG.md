# Changelog / work log

Newest first. Every work session adds an entry: date, what changed, why, and anything
left unfinished. Keep entries short; details belong in commits and ARCHITECTURE.md.

## 2026-12-09 (evening) — Caught Studio Bangla look: red share cards and previews, studio logo everywhere, motion on desktop; build kto-v28
- **Share cards + link previews in the studio colours** (user request): the text area is studio
  red fading to near-black instead of green, with the studio logo drawn huge and faint behind it,
  and the studio logo with PRESENTS at the top (beside the game logo on post cards). The little
  white studio disc in the corner is gone.
- **One link preview per mode:** shared results now link to `/kick/` or `/catch/`: tiny pages that
  carry that mode's preview (`icons/og-kick.jpg`, `icons/og-catch.jpg`, new promo line
  `cardPromoLasso` "…We keep roping them into jail!") and forward to the game with the challenge.
  The site itself uses the Kick 'Em preview. `icons/og-image.jpg` removed. Facebook may show an old
  preview for links shared before (Sharing Debugger → "Scrape again").
- **Studio logo everywhere:** faint watermark behind every panel (hero select, how-to, pause,
  game over, challenge screen), a small logo at the top of the game-over panel, and a small logo
  bottom-left while playing.
- **Start screen in brand colours:** studio red glow behind the studio logo, near-black below,
  red/white/gold specks and red/white waves. The game-over screen got the same backdrop, specks and waves.
- **Desktop motion:** the specks and waves were switched off under `prefers-reduced-motion`, which
  many desktops report (Windows with animation effects off): they now always play. Tested
  headless at 1366×768 with reduced motion emulated (`REDUCED=1` in `tools/cdp.mjs`, new).

## 2026-12-09 (later) — Cache busting, Back on hero select, hero on the jail, moving farmer on the menu; build kto-v27
- **Cache busting:** new `js/version.js` (`BUILD`, `bust()`). Every file URL carries `?v=<BUILD>`
  (HTML, CSS fonts, manifest icons, and sprites/sounds/card art loaded from JS), the service worker
  is registered as `sw.js?v=<BUILD>` and caches under that name, matching files by exact URL. So a
  release is never served from an old cache, including the host's 7-day image cache.
  `node tools/set-version.mjs` bumps the build everywhere; `tools/deploy.sh` now refuses to upload
  a build that is already live. Tested headless: v27 → v28 lands in one visit.
- **Hero select → Back:** a "‹ Back" button under Start, plus Escape and the phone's back gesture
  (the picker pushes a history entry), all return to the start screen.
- **Catch 'Em:** the hero starts standing on the jail roof (`heroRoofFeet`, replaces
  `heroStartDx/Dy`); idle steps are sideways only so he stays up there until the first tap, and a
  resize puts him back on the roof until then.
- **Start screen:** the Catch 'Em farmer now plays his 4-frame rope-throw animation (CSS sprite of
  `throw-strip.webp`) instead of only swaying, so both cards move.
- `og:image:alt` said a farmer kicks Hasina; the picture shows the student (fixed).

## 2026-12-09 — Police + jail in Kick 'Em, hero without laps in Catch 'Em, Bangla font, new share cards, design pass; SW kto-v26
User requests after playing the live build.
- **Kick 'Em: jail at Dhaka + police.** The jail (moved from `lasso.js` into `Game`) now stands
  in the centre in Kick 'Em too. A crook that gets in still counts as GOT IN (user decision), then
  leaves play: a police officer runs out of the jail, grabs him and drags him in (`captives`,
  `police`, `CONFIG.police`; at most 6 officers). New character art `POLICE`
  (`assets/heroes/police/`: master, 8-frame run, 4-frame drag; Google Flow, "KTO sprites v3").
  `tools/build-frames.mjs` learned the `drag` anim and per-id grids (`HERO_GRID`: police run is 4×2).
- **Catch 'Em: no orbit.** The hero starts beside the jail and idles (stand, a few steps, stand).
  A tap: he runs only as far as needed to get the crook in reach, throws, cheers after a lockup,
  then idles **where he is** (user decision: no walk back). The ⇄ button and the R key are gone.
  On phones the start spot is pushed clear of the jail.
- **Bangla font:** Baloo Da 2 (SIL OFL) bundled in `assets/fonts/` for every Bangla name (page,
  canvas, share cards) and its Latin cut as the display face for titles, buttons and big numbers.
- **Share cards:** each mode has its own painted scene (Flow): Kick 'Em = the student hero's
  flying kick sending Hasina off with her suitcase; Catch 'Em = the farmer with Hasina roped in a
  jail cell. Cards put the scene behind the logo, a mode pill, the headline and the score;
  `icons/og-image.jpg` rebuilt from the Kick 'Em scene. The "THEY SAID THEY'RE COMING BACK"
  kicker is gone.
- **Start screen:** the studio logo is much bigger with only "presents" under it (the logo already
  says Caught Studio Bangla), a 🔊 sound button top right, and the "Characters are
  placeholders…" line removed.
- **Design pass (colours):** the land around Bangladesh was a dull purple-grey on which the
  crooks' dark suits disappeared; it is now a warm earth tone, the sea a livelier teal, the page
  background to match. Rounded display type on headings, buttons and the HUD numbers.
- How-to rule lines mention the police and the hero running into reach.
- The bulk of the gameplay code was done by a Claude subagent (the GLM coder was at its usage
  limit); reviewed and tested headless (muted) in both modes.
- Not checked: a real phone; the Catch 'Em lose card still shows the jailed-Hasina scene (it is
  the mode's picture, not the outcome).

## 2026-12-08 — Live on game.caughtstudiobangla.com
The user gave the new home: the subdomain `game.caughtstudiobangla.com` on their cPanel hosting.
- The kto-v25 build (everything in the 2026-12-07 entry) was uploaded and is live at
  https://game.caughtstudiobangla.com/. Checked there in headless Chromium (muted): menu, service
  worker, both modes start, a Catch 'Em run spawns crooks, no failed requests or page errors.
- `CONFIG.share.url` and the `og:url` / `og:image` / `twitter:image` tags now hold the new
  address; `icons/og-image.jpg` rebuilt (it prints the address).
- New `tools/deploy.sh`: tar over SSH of the tracked runtime files only (the server has no rsync);
  the SSH host comes from `git config deploy.host`, not from the repo (it is public).
- On the server, added to the folder's `.htaccess`: HTTP → HTTPS, `no-cache` for
  html/js/css/webmanifest (the host's default was 7 days for CSS), manifest MIME type. Backup of
  the old file: `~/.htaccess.game.bak` on the server.
- Not checked: a real phone, PWA install from the new address, the Facebook / WhatsApp preview.

## 2026-12-07 — 45 s clock in Catch 'Em, no power-ups or sneak-ins, sudden Hasina in Kick 'Em, voice lines once, Bangla nicknames, new start screen, GitHub Pages removed; SW kto-v25
User requests after playing: make both modes simpler and more alike, and move off GitHub Pages.
- **Catch 'Em** (`js/lasso.js`): a 45-second clock (`CONFIG.lasso.rushTime`, `game.clock`). At 0
  `startFinale()` runs and sets `mainCame`: Hasina comes once, and from then on there are no
  spawns, summons, splitter children or level-ups. Jail her to win; if she is not jailed in
  `mainStay` (30 s, not counting time on the rope) → `mainSlip()` → `gameOver('escaped')`, the
  run is lost ("SHE GOT AWAY!"). The rope snap stays (user decision).
- **Removed from Catch 'Em**: sneak-ins and lives (`startSneak`, `sneakedIn`, state `'sneak'`,
  `CONFIG.lasso.sneak*`, `gotInRadius`, the red lines), Hasina "after 12 lockups" (`mainAt`,
  `mainAfterLocked`, `mainDelay`, `mainCooldown`) and `winBonusPerLife` (a win is her 1000 × combo).
- **Power-ups removed from the whole game** (freeze, shield): `POWERUPS`, `CONFIG.powerups`,
  `powerupTapRadiusPx`, `collect` / `dropPowerup` / `powerupKinds`, `freezeT`, `shield`,
  `mods.freezeTime` / `dropBonus`, the HUD shield, the how-to table and their strings.
- **HUD**: TIME shows in both modes. Catch 'Em: SCORE, TIME, JAILED, combo; the LEVEL and LIVES
  stats are gone (levels still exist and the level-up banner still shows).
- **HUD on phones** (`css/style.css`, ≤480 px): the stats never shrink, and the combo text sits
  right under the HUD row on the right, so a long score no longer runs into the time.
- **Best score** of Catch 'Em is saved as `kto-best-catch`; the old `kto-best-lasso` is left
  alone and not read (the rules changed). Result screen: Locked up, Level reached,
  ফেরাউন: Jailed / Got away, Best score; `summary()` has no `lives`, `reason` is `'escaped'` or `''`.
- **Kick 'Em** (`js/game.js`): no "HASINA IS COMING!" banner and no pause; the `'gather'` act and
  `CONFIG.rush.gatherTime` are gone. At 0:00 her hole opens at once. Her gang is the crooks
  still on the map at that moment (max `gangMax` 8; any more run off, not scored and not
  "got in"): the same enemy objects move to `game.followers` (`plain`) and run
  (`CONFIG.rush.followSpeed`, 3 map units/s) to their places behind her hole
  (`placeFollowers` sets a goal, `updateFollowers` moves them; `spawnFollowers` removed).
  Crooks that got in during the 45 s are only counted. `summary().gang` feeds the lose hint.
- **Hasina's voice** (`js/audio.js`, both modes): `playTaunt` says her 3 lines once each, in
  order, then she is quiet (`resetTaunts()` per run). `playFinalLine` plays her 4th line when
  she is kicked out or lands in the jail, and the `win` sound `CONFIG.audio.endDelay` (0.3 s)
  after the line is over; the result screen waits for it. In Catch 'Em the line now comes from
  inside the jail, not when the rope is pulled in.
- **Names**: every character is shown under a Bangla nickname (`char.*` in `js/i18n.js`; Hasina =
  `ফেরাউন`, const `BOSS`). Ids in the code are unchanged; the rest of the UI stays English.
  Name labels on the canvas are a bit bigger (min 11 px). Mapping table: README "Character tiers".
- **How-to**: 3 short rule lines per mode (`lRules`, `kRules`), shorter tier notes, no power-up section.
- **Start screen** redesigned for phones: `.menuTop` (studio line, logo), `.menuMid` (question +
  two mode cards side by side with a hero image and one line each), `.menuBot` (How to play /
  Install pills, best line, disclaimer). No boxed panel on screens ≤560 px; flag-coloured
  backdrop. The tagline is off the menu (still on the quick-play screen).
- **Hosting**: GitHub Pages removed at the user's request (site deleted, workflow disabled on
  GitHub, `.github/workflows/pages.yml` deleted). https://mrashidbd.github.io/hasina-game/ no
  longer works. The game will go to a subdomain on the user's own hosting.
- Docs brought in line: README, ARCHITECTURE, TODO, CLAUDE.md.
- **Open**: not tested on a real phone (the 45 s clock and level pace are untuned).
  `CONFIG.share.url` and the og/twitter tags still carry the old github.io address until the
  new one is known. Nothing was committed or pushed at the time of writing; there is no live site.

## 2026-12-06 — No spawns in the Tripura pocket; SW kto-v24
User marked the pocket east of Dhaka (Tripura, between the Comilla and Sylhet borders) on a
screenshot: crooks popping up there are on top of the jail from the start.
- New `CONFIG.spawn.noGo` (ellipses in degrees) and `noGo(x, y)` exported from `js/game.js`.
  `Game.spawnPoint` (Kick 'Em) and `LassoGame.lurkOK` (Catch 'Em spawns, sneak holes, summons
  and lurker waypoints) reject points inside it. Checked with 1,500 sampled points per mode.

## 2026-12-06 — One of each character, no hiding/dodging/packs, no rank titles, livelier menu; SW kto-v23
User requests after playing the live build:
- **One of each**: `CONFIG.spawn.maxSameType` 2 → 1, so a character never appears while the
  same one is already on the map (both modes; Hasina's gang in Kick 'Em can still hold two of a kind).
- **No doubles**: Saddam no longer comes as a pack of 3 (`group` removed from the data).
- **No hiding or dodging the rope**: `stealth` (Arafat, Ferdous, Mahi) and `dash` (Taposh) removed
  from the data, with the stealth and dodge code, `dodgeChance/dodgeDist` and the "dodged!" text.
- **No titles after a run**: the rank names ("Comeback canceller" …) are gone from the result
  screen, the share card and the share text (`rankOf`, `CONFIG.share.ranks*`, `rank` strings
  removed). Kick 'Em still shows its stars in the pill; Catch 'Em shows no pill.
- **Menu**: CATCH 'EM and KICK 'EM are big buttons with a hero on them (farmer throwing the
  rope, student kicking) instead of emoji, with a swaying icon and a shine sweep. The logo bobs,
  coloured specks drift up (`#motes`, filled by main.js) and two waves in the flag colours move
  along the bottom. All CSS animations, off under `prefers-reduced-motion`.
- **Bug fix (was live in kto-v22):** Catch 'Em froze when a sneaking crook reached Dhaka. The
  Kick Rush counter `Game.gotIn` (a number) shadowed the `LassoGame.gotIn(e)` method; the method is
  now `sneakedIn(e)`. Earlier tests never let a sneaker arrive; a sneak-in test now covers it
  (shield block, lost hearts, game over).
- Checked headless (muted) at 360×640, 360×740, 390×780: both modes play through, max 1 of a
  character on the map. Not tested on a real phone.

## 2026-12-05 (build) — PLAN-v4 built: smaller map, Kick Rush, Hasina finale; SW kto-v22
User: "go with kick rush but do not change the name Kick 'Em", and remove the map labels.
- **Map**: new layout (`CONFIG.layout.padX/padTop/padBottom/anchorY`): on phones Bangladesh is
  about 62% of the screen width with India visible on both sides, and sits a little below the
  middle. The INDIA / MYANMAR / BAY OF BENGAL labels are gone (the Dhaka label stays).
- **Kick 'Em = "Kick Rush" rules** (the name on screen is unchanged): 45 s of crooks on a
  speeding-up clock, then Hasina. Score = crooks kicked out (small 1, senior 3 after 3 kicks),
  +25 for kicking Hasina out, stars at 40 / 70 / 100. Crooks who get in cost nothing but come
  back as her gang (max 8): +2 kicks and 6% more speed each. Gone from this mode: waves,
  hearts, combos, bonuses, penalties, power-ups, stealth, dodging, splitting, summoning. New
  best-score key `kto-best-rush`. HUD: SCORE / TIME / GOT IN.
- **Catch 'Em finale**: when Hasina's hole opens no new crooks come and nobody sneaks in; all
  crooks dash into a line behind her hole within about half a second, then follow her as she
  parades along the border. Only she can be roped (a tap near the line throws at her). Roped,
  the line holds her back as a chain and loses its grip one by one (+20 each).
- Sound: the last five generated yelps were removed (`assets/sfx/react/` is empty; small
  crooks use the synth sound again). The generated effects and Quader's crow are still in.
- Floating texts ("+1", "LOST GRIP +20") and the pulsing "TAP TAP!" hint are clamped to the
  screen, so they stay readable when the action is at the edge.
- Result screen: stars in the rank pill and a hint line (score for the next star / "keep them
  out"). How-to: Kick 'Em rules are 3 lines; the roster notes and traits say what applies in
  which mode. Bar under the HUD is taller with outlined white text (was unreadable when empty).
- Clean-up: `CONFIG.classic`, the wave / bonus / splitter config keys, `TIERS`, `penaltyOf`,
  `isMainWave` and unused strings removed.
- `tools/cdp.mjs` starts the browser with `--mute-audio` (user: tests played sound on the PC
  speakers); `SOUND=1` turns it back on.
- How it was built: Claude did the layout, config and strings; two GLM-5.3 agents wrote the
  Kick Rush rules and the finale (both hit the 5-hour usage limit at the end); Claude reviewed,
  play-tested headless with tapping bots (360×740, 390×780, 1280×800) and fixed: Hasina's
  gang standing off-screen, a finale whose length depended on where her hole was (her straight
  path could clip the border early: `walkToBorder`), the Catch 'Em line forming too slowly and
  folding up on itself.
- **Live since 2026-12-05** (user: "Go live"). Not tested on a real phone. Star thresholds and the finale
  numbers are first guesses from bot runs (a bot at 2.2 taps/s scores about 85).

## 2026-12-01 — Sound: ElevenLabs generator + crook reaction pool (test batch)
- `tools/gen-sfx.mjs` + `tools/sfx/list.mjs`: generates sounds with the ElevenLabs API (key
  `ELEVENLABS_API` in the git-ignored `.env`), raw to `art-src/sfx/`, ffmpeg trim/mono/normalise to
  `assets/sfx/<out>.mp3`. Spoken lines use stock voices and `eleven_v3` (Bengali); never cloned voices.
- Test batch of 4: `react/ouch1`, `react/orebaba`, `react/mafkoira`, `enemies/quader` (crow).
  **Nobody has listened to them yet** (Claude can't hear); the user decides keep/redo.
- Engine: any file in `assets/sfx/react/` joins a random reaction pool (`REACT_IDS`, `playReact`
  in `js/audio.js`); a character's own `assets/sfx/enemies/<id>` file wins 70% of the time;
  voices are at least `CONFIG.audio.reactGap` apart, synth in between.
- The account is on the **free tier** now (about 700 credits): free-tier audio needs an
  ElevenLabs credit and is not for commercial use. Not committed.

## 2026-12-05 (plan) — PLAN-v4 proposed; "বাঁচাও" removed
- User asked for a fresh look at both modes. **`docs/PLAN-v4.md`** proposes: smaller map on
  phones, a sound reset ("only the stars speak"), Kick 'Em reworked into a 60-second "Kick Rush"
  that ends with Hasina, and a Hasina procession + tug of war in Catch 'Em. Waiting for the
  user's choices (PLAN-v4 section 6). Nothing of it is built.
- Removed `react/bachao` (user: sounds weird). Reaction pool is 5 wordless yelps, all proposed
  for removal in the plan. Not committed.

## 2026-12-05 (later) — Taunts back to back, varied line-up; SW kto-v21
- Hasina's taunt lines 1–3 now follow each other with `CONFIG.audio.tauntGap` = 0.25 s of silence
  (measured from the end of the previous clip, not start to start).
- Line-up variety (user: "a single character repeating over and over"): the fixed backbone
  weights (Nazmul 4, Zakir 4, Momotaz 2) are gone, and `Game.pickFresh()` skips the last
  `CONFIG.spawn.noRepeat` (7) characters picked. Used by the classic wave queue, `allowedType`
  and lasso `pickType`. Seniors are now about 30% of the mix at the start (was about 20%).
- Checked headless (pick sequences, taunt start times). Not committed.

## 2026-12-05 — Reaction pool trimmed; Hasina's lines by role
- User: six Bangla reaction lines "don't go with the vibe" → removed `sorry`, `arasumna`, `chairaden`,
  `omago`, `orebaba`, `mafkoira` (files and `tools/sfx/list.mjs` entries). Pool is now 6:
  `ouch1`, `ouch2`, `oof`, `aah`, `waa`, `bachao`.
- Hasina (user): clips 1–3 are taunts that loop in order while she is on the map, one every
  `CONFIG.audio.tauntGap` (2.2 s); clip 4 plays when she is finally kicked out (Kick 'Em) or jailed
  (Catch 'Em). `CHARACTERS.hasina.clips = { taunt: [...], defeat }`, `playTaunt` / `hushTaunts` in
  `js/audio.js`, called from `Game.updateEffects`. `playVoice` removed.
- Checked headless by logging which buffers start; not heard by anyone in game. Not committed.

## 2026-12-03 — Manual clips, mixed line-up, harder Kick 'Em with endings, studio credit; SW kto-v20
- **User's clips** (`manual_sounds/*.wav`, kept untracked): 4 for Hasina → `assets/sfx/enemies/hasina-1..4.mp3`,
  1 for Shamim Osman → `shamim.mp3` (mono, trimmed, peak −1 dB). Characters can now have several clips
  (`OWN_CLIPS`); a random Hasina clip plays when she appears and when she is kicked out / jailed.
- **Mixed from the start** (user): every character has `unlock: 1`, so small and senior leaders
  come together from wave/level 1 in both modes (about 20% seniors at the start).
- **Kick 'Em harder:** more intruders (6 + 2.2n), faster spawns (1.25 s × 0.9ⁿ), faster walk
  (1.1 + 0.08n), double spawns from wave 3 (30%).
- **Kick 'Em endings** (`CONFIG.classic`): 5 hearts, a crook getting in costs one, 0 = "OVERRUN!";
  kicking Hasina out 3 times = win ("SHE GAVE UP!", +1,000 and +200 per heart, confetti, everyone
  flees). Her third wave is announced as "FINAL SHOWDOWN". Hasina every 2nd wave from wave 12 no
  longer matters (the run ends at wave 9 at the latest for a winner).
- **"Caught Studio Bangla presents"**: studio logo (`icons/studio-logo.webp`, from the user's
  `E:\Caught Studio Bangla\Season-1\Caught-Studio-Logo.png`) + line on the menu and quick-play
  screens, logo badge on share cards, badge + line on the link preview.
- Checked headless (both modes start, mix, overrun, win, screens). Balance not play-tested by a
  human; nobody has heard the clips in game. Not committed.

## 2026-12-01 (later) — Full first sound set
- User approved the test batch. Then 12 crook reactions (6 removed 2026-12-05) in `assets/sfx/react/` (5 wordless, 7 Bangla
  lines), Quader's crow, and 8 game effects in `assets/sfx/game/`: new ids `throw`, `cinch`, `pull`,
  `snap`, `jail`, `win` (hooked into `js/lasso.js`; synth fallbacks in `sounds.js`) plus `hit`, `over`.
  312 KB in total. Credits in `assets/sfx/CREDITS.md`.
- Only the 4 test sounds have been heard by the user; the rest are unheard. Not committed.
- Still synth: miss, catch, combo, close, power, freeze, shield, wave, cleared, warn, boss, leak,
  record, tap, pop; hero shouts; music. Hasina and other character clips: the user prepares them.

## 2026-11-30 — Logo text red; SW kto-v19
- User asked for red "NO ENTRY!" letters. `tools/build-logo.mjs` now recolours the yellow letters to
  flag red before keying (flood fill from pure-yellow seeds inside the ribbon area; the rope stays
  gold). Logo, app icons and `icons/og-image.jpg` rebuilt. Source render in `art-src/` is unchanged.

## 2026-11-28 (logo) — Logo C in the game; SW kto-v18
- User picked **logo C** (green shield, red disc, "NO ENTRY!" ribbon, jail bars, rope border).
  New `tools/build-logo.mjs` keys the magenta out of `art-src/logo/logo_c.jpg`, trims it and writes
  `icons/logo.webp` (720 px) plus the app icons (`icon-192`, `icon-512`, `icon-maskable-512`,
  `apple-touch-icon`) on the card's green gradient. `icons/icon.svg` removed (favicon is now the PNG).
- Menu and quick-play screens show the logo image; the `<h1>` title stays for screen readers (`.sr`).
- Share cards and the link preview draw the logo instead of the text title (`drawLogo` in
  `js/share.js`; text title is the fallback until the image has loaded). `icons/og-image.jpg` rebuilt.
- Checked headless only (menu at 390×780, post + story cards, link preview). Not committed, not live.

## 2026-11-28 (later) — English only, mode renames, Catch 'Em first, sound plan
- **Bangla removed** (user): `bn` strings, language button, Bangla digits, bundled Noto Sans Bengali
  font and Bangla link-preview text are gone. `i18n.js` keeps one `en` table and `t()`/`fmt()`.
- **Mode names:** "Rope 'Em!" → **Catch 'Em** (id still `lasso`), "Keep Them Out" → **Kick 'Em**
  (id still `classic`). Catch 'Em is primary: first/gold button, default mode, default quick play.
  Menu asks "How you wanna deal with the Awami goons?!". How-to lists Catch 'Em first.
- **Game name: "No Entry!"** (user's pick): title, manifest, link-preview tags, share text, README
  and CLAUDE.md headings renamed. Three logo options made in Flow (`art-src/logo/logo_a|b|c.jpg`,
  magenta background); waiting for the user's pick before putting one in the menu, icons and
  `icons/og-image.jpg`.
- **`docs/PLAN-sound.md`:** free sound sources and 4 options (hybrid recommended); needs a choice.
- `icons/og-image.jpg` regenerated in English. Still **not committed** (with the changes below).

## 2026-11-28 — rope hand fix, max 2 of a kind, new jail, rope-snap penalty; SW kto-v17
User feedback round (Claude did these directly: small, visual, iterated with headless screenshots).
- **Hand/rope alignment:** the rope started at a fixed point near the hero's face. Now it starts at
  the measured hand point of the current frame (`HEROES[id].hands`, `heroHand()`); checked for all
  4 heroes, both directions, in zoomed screenshots.
- **Max 2 of the same character** on the map at once, both modes (`CONFIG.spawn.maxSameType`,
  `roomFor()`); packs, summons and splits obey it too. Saddam's pack is now 2. Tested: 30 forced
  spawns → 2 each; a classic wave queued with 14 Saddams never showed more than 2.
- **Jail** redrawn as a brick cell block with steel bars, padlock, hazard base and a popping
  "JAIL n" sign; one face per character with ×N instead of repeated faces.
- **Rope snap:** costs points (crook's points; 200 for Hasina) and the meter drains 3× faster after
  0.8 s without a tap. 1-kick crooks still reel in on their own (unchanged).
- **Pull effect:** one tap = one hand-over-hand frame, the hero rocks back, dust at the heels, rope
  glows red when about to snap, fibres fly when it breaks.
- Not done / to check: real-phone feel of the stricter rope; README updated.

## 2026-11-19 (release) — instant updates for returning players; SW kto-v16
- User request: players who played before should get the new release at once. `sw.js` now
  installs and refreshes from the network (bypassing GitHub Pages' ~10 min browser cache), and
  reloads open pages when a new version replaces an old one; `main.js` registers with
  `updateViaCache: 'none'`, checks for an update on every load and reloads once on
  `controllerchange`. Tested headless shell: deploy v16 → v17, one visit → page reloads itself onto
  v17 in ~1 s. Full headless Chrome under CDP hung on service-worker calls (test-harness issue).
  Old v15 pages get the new build on their next visit at the latest. `tools/cdp.mjs` gained `CHROME_BIN`.

## 2026-11-19 (later) — hero art in Flow, realistic rope
- **Heroes** (Claude in the user's Flow project): new masters for `farmer`, `studentM`, `studentF`,
  `common` in the new 3D style (from their old `ready.png` + Quader's master as style reference,
  magenta background) and 5 sheets each: kick 2×2, run 3×2, throw 2×2, pull 2×2, cheer 2×1 →
  `art-src/heroes/<id>/` (git-ignored). **In the game:** `build-frames.mjs` now keys magenta for
  heroes (despill only on the see-through fringe, so the flag's red dot and red clothes survive), writes
  20 hero strips + new `ready/kick/run/throw/pull/cheer.png` stills (Claude). Playback (GLM-5.3, reviewed
  by Claude): `HEROES[id].anims`, hero entries in `CONFIG.sprites.anims`, kick/run strips preload;
  classic `drawKick` plays `kick` by kick progress; Rope 'Em! `heroFrame()`: run / throw (by `r.age`,
  `FX.throwAnimTime`) / pull / cheer. Checked headless in both modes; no page errors. SW `kto-v16`.
- **Rope** (Claude, user request "make the rope tightening realistic"): the loop now drops onto the
  crook and cinches round the waist with a squeeze, wraps around the body (back half behind, front
  half + knot in front), the rope sags when slack, goes taut as the tug meter fills and twangs after
  each tap, with a twisted two-tone look. lasso.js only (`loopGeom`, `drawLoop`, `drawRopeLine`,
  `ropeStroke`, `drawEnemy` override, `FX` rope values, `r.cinch`/`r.twang`). Checked headless
  (1280×800 crops); not yet on a phone. Not committed.

## 2026-11-19 — Art v3 in the game: animation strips
- **`tools/build-frames.mjs`** (Claude): Flow clips/sheets in `art-src/enemies/<id>/` → 63 strips
  `assets/enemies/<id>/<anim>-strip.webp` (256 px square frames, feet at 96%, ~3.2 MB in all) and a new
  384 px `walk.png` per character (first walk frame), so the how-to roster, share cards and every
  fallback show the new art too (the old Nov-12 stills are replaced).
- **Engine** (GLM-5.3, reviewed by Claude): `animPaths()` in the manifest, `def.anims`,
  `CONFIG.sprites.anims` (fps/loop), `assets.js` `hasAnim/getFrame/getFrameAt` (walk strips preload,
  the rest lazy). `drawEnemy`: walk / emerge (by climb progress) / struggle (roped) / frozen = frame 0;
  `drawFleeing`: kicked; Rope 'Em! jail: jailed faces; yanks: struggle. Missing strip → old static path.
  `build-assets.mjs` lists `.webp` and skips `assets/ref_image/` (a photo there is .webp). Claude
  removed a needless string-splitting trick from the generated `animPaths`.
- Tested headless at 390×844 in both modes (emerge, walk, jail, flee); no page errors. Not tested on a
  real phone yet. SW stays `kto-v15` (not shipped yet). Nothing committed.
- `assets/gen_images/` (untracked, added by the user) is not used by the game.

## 2026-11-18 (evening) — new character art generated in Google Flow (Claude driving Chrome)
- Flow project "KTO sprites v3" (the user's account). **17 likeness masters** in `art-src/enemies/<id>/master.jpg`
  (Hasina's was made by the user). Video clips (walk, struggle, jailed, emerge, kicked; 720p, 3 s) for
  `hasina`, `quader`, `nanok`, `taposh`, `shamim`, `arafat` → `art-src/enemies/<id>/<anim>.mp4`.
  The **33 P1 sprite sheets** (walk/run 3×2, struggle 2×2, jailed 2×2) for the 11 small leaders →
  `art-src/enemies/<id>/<anim>-sheet.jpg`. Chrome had blocked the downloads until the user allowed
  automatic downloads for flow.google.com (2026-11-19). Jailed sheets for zakir, saddam, ferdous and mahi are
  full-body rather than head-and-shoulders (crop the head).
- Mistake caught: the first 5 Quader clips animated his real photo (the Flow "character" keeps the
  photo as its main image). They were trashed and redone from the uploaded cartoon master. Workflow
  notes are now in both prompt docs.
- `assets/ref_image/maruf/` was renamed to `murad/` with Murad Hasan photos: `murad` block updated.
- `emerge` didn't rise from below for Quader and Taposh (P2; the game fakes it). Struggle clips draw a rope.
- Not done: sheet/frame tool, engine frame support, hero sheets (Part B), nothing committed.

## 2026-11-18 — spawn holes, sprite-animation prompts, Rope 'Em! scoring options
- **Spawn holes** (both modes; coded by opencode + GLM-5.3, reviewed by Claude): the "!"
  warning ring is replaced by a hole that pops open, the crook climbs out (0.45 s, tappable,
  not moving) and the hole closes. Hasina's hole is gold with a 👑. New `CONFIG.spawn`
  values, `sfx.pop`. Claude's fixes: a hit or rope while climbing finishes the climb (dodge or
  pull would leave the body half-clipped); a lighter rim for contrast. Tested headless at
  390×844 in both modes; no page errors. SW `kto-v15`.
- **`docs/prompts/sprite-animation.md`:** prompts to turn the reference photos into a likeness
  master per character, then walk/struggle/jailed/emerge/kicked sprite sheets (image AI) or
  clips (video AI). It has likeness notes for all 17 people from the photos. The sheet tool
  and the engine frame support are not built yet. Split into two files after the user's
  side chat: `sprite-video-stars.md` (Hasina + 5 seniors, Google Flow video; Flow is 16:9
  only, so the master is 16:9 with the character centred at ~80% height, and Claude crops
  square frames) and `sprite-animation.md` (11 small leaders, full hero sheet prompts on
  magenta, an optional hand-made hole sheet; all square).
- `assets/ref_image/` (51 photos added by the user) is now **git-ignored**: they are press
  photos of real people, and anything under `assets/` would be published on the live site.
- The folder `maruf/` doesn't match the roster id `murad`, and the current `murad` art doesn't
  match the photos. Waiting on the user.
- **Rope 'Em! scoring:** found 4 loopholes (Hasina's escape is free, difficulty only rises with
  lockups, …). Options A–D are in `docs/PLAN-lasso.md`; waiting on the user's choice.
- Not committed yet.

## 2026-11-17 — share loop live (`main`, SW `kto-v14`)
- Deployed and smoke-tested on the live site. Reworded two English lines that read "1 times"
  (headline and challenge text); Bangla unchanged.

## 2026-11-17 — PLAN-v3 phase 1: the share loop
- **Why:** the game exists to be shared as a troll of the "we're coming back" hype; before this,
  sharing was one line of text and classic runs were shared as a defeat.
- Coded by opencode + GLM-5.3 from a brief, reviewed and fixed by Claude:
  - new `js/share.js`: share card drawn on canvas (post 1080×1350, story 1080×1920, link
    preview 1200×630), ranks, headlines, Web Share with the image, WhatsApp/Facebook links;
  - game-over screen rebuilt: headline ("tried 3 times, kicked out 2 times"), rank pill, card
    preview, share buttons above "Play again", 4 stats instead of 9;
  - `?c=&k=&m=` challenge links and `?play=` instant play via a new one-button `#quick` screen;
  - `CONFIG.share`, `summary()` gains `mode`, `hero`, `mainTries`; 24 new strings in en + bn
    (Bangla drafted by Claude: the user should review the jokes and ranks).
- Claude's fixes and additions:
  - share uses the already-rendered preview blob (Safari drops the share sheet after an await);
  - text-only share no longer repeats the URL;
  - flag disc drawn before the title (it washed the title out); hero closer and leaning in;
  - bundled Noto Sans Bengali ExtraBold (48 KB, OFL) as "KTO Bangla" for cards;
  - link preview: `tools/og-image.mjs` → `icons/og-image.jpg` (64 KB) and absolute, Bangla-first
    `og:*` / `twitter:*` tags;
  - game-over order: share first, then replay, stats below; Bangla challenge phrasing.
- Tested headless (390×844 and 360×640): challenge link → quick screen → play → game over with
  "beat/try again" line, card preview, download fallback, Bangla cards, lasso win card,
  `?play=lasso`, bad/negative params. No page errors. SW `kto-v13`.
- Not done: real-phone test of the share sheet (Android Chrome, iOS Safari, FB/Messenger in-app
  browsers) and the Facebook Sharing Debugger after deploy.

## 2026-11-17 — review and Plan v3 (no code changes)
- Fresh review of the whole game against its purpose (trolling the "we're coming back" hype on
  social media). Played both modes headless at phone size.
- Main findings: sharing is text only, classic runs always end in a shared *defeat*, the
  `og:image` is relative (broken Facebook previews), the satire is generic, there is no daily
  hook and no analytics. Full list and phased plan: `docs/PLAN-v3.md`. Waiting on the user's
  decisions listed at the end of that file.

## 2026-11-12 — `lasso` goes live
- `lasso` fast-forwarded into `main` and deployed: both modes (Keep Them Out + Rope 'Em!), the
  simplified rules, reaction bubbles and all 21 3D characters. SW `kto-v12`.

## 2026-11-12 — all 21 characters (made by the user in Google Flow)
- The user generated all 21 characters by hand in Google Flow with the prompts in
  `docs/prompts/flow-batches.md` (the queued agy job was cancelled), replacing the 11
  agy-made ones so the set matches. The old ones are in `art-src/*/old.generated/` (not
  committed).
- Claude:
  - renamed `studenF.jpg` → `studentF.jpg`;
  - removed the Windows `*:Zone.Identifier` files;
  - keyed all 21 (`tools/chroma-key.mjs`; the green flag headbands survived) and rebuilt
    the manifest (21 files, ~2.5 MB). SW `kto-v12`.
  - The asset report now treats `kicked`/`idle`/`kick`/`cheer` as optional (the game fakes
    them).
- Tested headless (desktop + phone): all 21 images load, no page errors; hero select,
  classic, lasso jail and the how-to roster show the art.

## 2026-11-12 — simpler game, reaction bubbles, automated 3D art (branch `lasso`)
- **The user's goal:** fun for all ages, not complex. Decisions: keep only ❄️ Freeze + 🛡️ Shield;
  remove the classic upgrade (perk) screen and the Sweep button; add funny reaction bubbles;
  keep both modes equal on the menu; the art style is 3D toy figures.
- **Code (opencode + GLM-5.3, reviewed by Claude):**
  - removed Border Wall, Charge, Sweep and perks everywhere (code, config, i18n, CSS, sounds);
  - `quip()` / `drawQuips()` with `CONFIG.fun` and 14 + 6 lines in en/bn;
  - `hasPose()` and transform-faked poses, so one image per character is enough. SW `kto-v11`.
- **Art pipeline (GLM-5.3 tools, run by Claude):**
  - `tools/gen-art.mjs` drives agy's image-generator subagent (no permission prompts) and
    collects the image from agy's brain folder;
  - `tools/chroma-key.mjs` keys out the green screen in headless Chromium and writes
    384 px PNGs;
  - prompts in `tools/art/prompts.mjs` (no names, no likeness).
- **First batch:** 10 enemies + the farmer generated and keyed cleanly. The agy image quota
  then ran out (`QUOTA_EXHAUSTED`, reset 13:13 UTC). The other 10 (shohag, saddam, murad,
  ferdous, mahi, somrat, riyaz, studentM, studentF, common) are queued to run after the
  reset; re-running `gen-art` skips what exists.
- **Claude's fixes:**
  - classic HUD showed the lasso stats (CSS specificity: `#hud .stat` beat `.lassoOnly`);
  - `CONFIG.sprites.heightMul` 2.8 → 3.6 for the new art;
  - the asset report no longer expects wall/sweep/perk sounds;
  - `tools/gen-art.mjs --model`;
  - the CDP test driver moved into the repo as `tools/cdp.mjs`.
- Tested headless: both modes with real art (desktop + phone), only freeze/shield drop, the
  wave break goes straight to the next wave, bubbles show, no page errors.

## 2026-11-10 — Rope 'Em! redesign v2 (branch `lasso`)
- After playing v1, the user changed the concept:
  - crooks lurk **outside** Bangladesh (on Indian land, fast and erratic for tier 2 and
    Hasina);
  - the hero **circles the jail at Dhaka** and chases out-of-reach targets;
  - caught crooks are **flung into the jail**;
  - **sneak-ins** cost ❤️ (3 = game over);
  - **locking up Hasina wins**.
  Rounds, the timer, the border patrol and escapes to India are gone.
- Coded by opencode with **GLM-5.3** (`zai-coding-plan/glm-5.3`, the user's Z.AI plan) from
  a brief, then reviewed by Claude.
- Claude's fixes:
  - Hasina's pull eased (`mainPullMul` 1.2 → 1.0, about 3.3 taps/s to hold her);
  - start banner;
  - a Bangla typo in the win share text;
  - "0" shown when no ❤️ are left;
  - a bigger jail with fewer bars so the faces read;
  - shorter HUD label ("JAILED").
- Tested headless (desktop + phone):
  - lurkers stay outside;
  - in-reach catch and lockup;
  - chase of a 4.7-unit target and return to the orbit;
  - sneak-in costs a ❤️;
  - level-up;
  - Hasina slips away;
  - Hasina reeled in → "YOU WIN!" screen;
  - 3 sneak-ins → "OVERRUN!";
  - classic still shows "BORDER BREACHED!".
- SW `kto-v10`. Not pushed (user's request).

## 2026-11-10 — "Rope 'Em!" mode v1 (branch `lasso`)
- New second mode picked on the menu: crooks lurk inside Bangladesh and bolt for India; the
  hero patrols the border and throws a rope; tough ones are reeled in by tapping fast. Timed
  rounds with a catch target; Hasina is rare and fast, and her escape ends the run. Design:
  `docs/PLAN-lasso.md`; code `js/lasso.js` (`LassoGame extends Game`), `CONFIG.lasso`.
- Engine hooks in `game.js` (classic behaviour unchanged): `active` flag, `updateEffects` /
  `updatePlay`, `wavePool`, `powerupKinds`, `leakLabel`, `stealthAlpha`, `drawLayer`,
  `drawHint`, `e.pose`; helpers exported.
- UI: two play buttons, per-mode best (`kto-best-lasso`), `kto-mode`, HUD time/caught/⇄,
  lasso how-to rules, all text en + bn. Optional hero poses `run`/`throw`/`pull` (prompt doc
  updated; the asset report lists them as optional). SW `kto-v9`.
- Written by Claude: opencode's `crouton-alpha-free` is no longer available.
- Tested headless (desktop + phone). Not yet: human balance play-test.

## 2026-11-09 — asset folders
- Created the full `assets/` folder tree (17 enemy, 4 hero, sfx and music folders, each with
  a `.gitkeep`) and a folder → character table in `assets/README.md`, ready for the user's art.

## 2026-11-09 — v2 live
- `v2` (phases A–E) fast-forwarded into `main` and deployed to GitHub Pages (SW `kto-v8`).
  Art and sound files are still missing, so the live game shows emoji and synth sounds.

## 2026-11-09 — v2 phase E: real roster (branch `v2`)
- 17 real characters replace the placeholders (Hasina; Quader, Nanok, Taposh, Samim Osman,
  Arafat; Siddique Nazmul, Zakir, Momotaz, Inan, Shohag, Saddam, Murad, Ferdous, Mahiya Mahi,
  Somrat, Riyaz) with behaviours, names and traits in both languages. Wave weights rescaled so
  the tier-2 share matches the old balance.
- Asset pipeline: conventional paths + generated `js/data/asset-manifest.js`
  (`tools/build-assets.mjs`); only existing files are requested.
- Full-body sprite rendering (feet-anchored, mirrored by walking direction); all sounds of the
  sound-design doc wired with synth fallbacks; menu/game/boss music support.
- Review fixes by Claude: duplicate `play` import broke the page (rename to `playSound`);
  sound list derived from the rosters; how-to roster re-renders when art loads; sound files
  no longer fetched twice. Tested with stand-in art + a generated sound file (removed again).
  SW `kto-v8`.

## 2026-11-09 — v2 phases C + D (branch `v2`)
- **Accurate map** (opencode, 2 rounds, reviewed): `tools/build-map.mjs` turns Natural Earth
  10m data into `js/data/map-bd.js`: 340-point mainland with I/M/C edge tags, 15 islands,
  clipped India / Myanmar / Nepal / Bhutan / China land. Real coastlines are drawn and spawns
  must be on Indian land. Review fix: hairline gaps between countries closed by stroking.
  Verified: cities inside/outside correctly, ~75% spawn-point success, reproducible output.
- **Hero select + kick and flee** (opencode, reviewed): pick Farmer / Student ♂ / Student ♀ /
  Common People; every hit shows the hero kicking; caught intruders run 300 px back to India
  and fade. Sweep shows all four heroes. Review fix: Sweep played one sound per intruder.
- agy could not complete unattended tasks (print mode stops at permission prompts); see
  CLAUDE.md "Team workflow". SW `kto-v7`.

## 2026-11-09 — v2 plan, prompt docs, config refactor (branch `v2`)
- New workflow: Claude reviews; opencode/agy write code (see CLAUDE.md "Team workflow").
- `docs/PLAN-v2.md` (approved), `docs/prompts/enemy-characters.md`,
  `docs/prompts/self-characters.md`, `docs/prompts/sound-design.md` (for Nano Banana / ElevenLabs).
- Phase B (opencode, reviewed): `js/config.js` holds every gameplay tunable; roster moved
  to `js/data/enemies.js` (`sprites: {walk, kicked, idle}`, `sound`); new
  `js/data/heroes.js`, `js/data/sounds.js`, `js/assets.js`; `audio.js` gains `play()` with
  file→synth fallback. `js/characters.js` removed. SW `kto-v5`.
- Verified: identical wave count/interval/speed/boss schedule for waves 1–20, full smoke
  test (spawn, catch, split, perk screen, quit-save), sprite load + missing-sound fallback,
  no console errors. No gameplay change intended.

## 2026-11-09 — Branch setup
- Pushed docs + gameplay pass 1, then created `main` from the same commit.
- Enabled GitHub Pages (source: GitHub Actions); user allowed `main` in the `github-pages`
  environment. First successful deploy (run 42612965148): https://mrashidbd.github.io/hasina-game/
  — checked live in headless Chromium at phone size: game starts, service worker active, no errors.

## 2026-11-05 — Gameplay pass 1
- **Spawn warnings**: each wave spawn is telegraphed 0.7 s ahead by a flashing marker
  (gold 👑 for Hasina) so spawns near the border are fair and readable.
- **Boss HP bar** under the HUD while Hasina is on the map.
- **Combo timer bar** in the HUD (time left to keep the combo).
- **New intruder `small5` (Splitter)**: splits into two `small1` when tapped (unlocks wave 5).
- **Upgrades between waves**: new `js/perks.js`; every 2nd cleared wave pick 1 of 3
  (tap radius, knockback, sweep charge, drop luck, combo window, longer freeze/wall,
  spare shield). New game mode `'perk'`, hook `onPerks`, `game.mods`. Game-over stats
  show the number of upgrades.
- Fixes: leak floater shows the points actually lost; map labels are translated;
  quitting from pause/game screens saves the high score; English breach reason no
  longer lower-cases the name; stats grid layout even with the extra row.
- `sw.js` VERSION → `kto-v4` (added `js/perks.js` to ASSETS).
- Tested in headless Chromium (CDP script): spawns, catching, boss bar, split, upgrade
  screen and pick, quit-saves-best, no console errors. Not yet tested on a real phone.

## 2026-11-05 — Local setup + agent docs
- Cloned the repo into the local project root (tracking `origin/claude/modest-bohr-vzpqz0`).
- Analysed the whole codebase. Added `CLAUDE.md` (agent guide + conventions),
  `AGENTS.md` (pointer), `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md`, `docs/TODO.md`.
- No gameplay changes.

## 2026-11-05 — Earlier history (from git, before local setup)
- `b11eed9` Rework roster into three character tiers (main target / senior / small leaders, point penalties).
- `863febb` Bangla/English toggle, fairer spawns on narrow screens, first-catch hint.
- `3c696bf` Initial game: border-defense tap game with PWA support.
