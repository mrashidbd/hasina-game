# TODO / known issues

Keep this current: remove items when done (and note them in CHANGELOG.md), add bugs
you notice but don't fix. The longer feature wishlist is in README.md → "Roadmap / ideas".

## Open from 2026-12-09
- [ ] Share cards show one scene per mode whatever the outcome; a "she got away" / "she got in"
      scene for lost runs would fit better (Flow, `assets/share/`).
- [ ] Kick 'Em: with many crooks getting in, up to 6 officers crowd around the jail; check on a
      real phone whether it reads well or `CONFIG.police.max` should be lower.

## Repo / deploy
- [x] `main` branch created and pushed (2026-11-09).
- [x] GitHub Pages removed (2026-12-07, user request): site deleted, workflow disabled on
      GitHub, `.github/workflows/pages.yml` deleted.
- [x] New address (2026-12-08): live at https://game.caughtstudiobangla.com/, share URL, og tags
      and `icons/og-image.jpg` updated, `tools/deploy.sh` written.
- [ ] Players who installed the game from the old github.io address keep a dead app; nothing
      can redirect them (the old site is deleted). Tell them the new link when sharing.
- [ ] Not checked on the new host: the Facebook / WhatsApp link preview (use Facebook's Sharing
      Debugger once) and installing the PWA on a real phone.
- [ ] Make `main` the repo's default branch (still `claude/modest-bohr-vzpqz0`) and then
      retire the old branch.

## Known issues / rough edges (found in code review, 2026-11-05)
- [ ] Gameplay pass 1 (warnings, perks, splitter) not yet balance-tested on a real phone.
- [ ] No automated tests. Pure logic (map geometry, `multiplier`, `pickFresh`, the rush
      ramps) could be unit-tested with `node --test` without a build step.
- [ ] `spawnPoint()` can return `null` after 40 tries, silently dropping that intruder.
      Unlikely, but worth knowing when tuning spawn constants.

## 2026-12-07 rework (45 s Catch 'Em clock, sudden Hasina, nicknames, new menu)
- [ ] Nothing of this was played on a real phone. Tune there: the 45 s Catch 'Em clock
      (`CONFIG.lasso.rushTime`) and its level pace (`levelEvery` 6: how many levels fit in
      45 s, is the map full enough when Hasina comes), `mainStay` 30 s, and in Kick 'Em the
      gang made of crooks still on the map (`gangMax`, `followSpeed`).
- [ ] The how-to roster shows 500 pts for Hasina (`CHARACTERS.hasina.points`), but in Catch 'Em
      she is worth `CONFIG.lasso.mainPoints` = 1000 (mismatch from before this rework).
- [ ] The `tagline` string ("They keep saying they're coming back.") is off the menu; it is now
      only used on the quick-play screen (`#quick`). Decide: keep it there, bring it back, or drop it.
- [ ] The Bangla nicknames on the canvas use the system font (`system-ui`); check how they look
      on phones without a good Bangla font. (The bundled "KTO Bangla" font is only loaded for
      share cards.)
- [ ] Leftovers in the code: `CONFIG.waves.mainHpPerAppearance` / `mainCount` (Hasina comes
      once per run now), the unused pack loop in `LassoGame.spawn()` and `CONFIG.spawn.packSpread`,
      the unused strings `hudLevel` and `hudWave`.
- [ ] `docs/PLAN-lasso.md` and `docs/PLAN-v4.md` still describe sneak-ins, lives, power-ups and
      "Hasina after 12 lockups"; they are history now (ARCHITECTURE and README are current).

## PLAN-v4 build (2026-12-05)
- [ ] Play-test Kick 'Em on a real phone: star thresholds (`CONFIG.rush.stars` 40/70/100),
      spawn ramp, finale (`mainTime` 6 s, `mainKnockback`, `tapsPerGang`, `gangSpeedUp`). The
      numbers come from bot runs only.
- [ ] Play-test the Catch 'Em finale on a real phone: tug with 8 holders needs about 4 taps/s
      to hold (`finale.baseResist/holdResist`); parade speed; does the line read well.
- [ ] After Hasina gets in (Kick 'Em) her gang just stands there until the result screen;
      they could run in after her.
- [ ] Sound: the user still decides about the generated non-voice effects and Quader's crow
      (PLAN-v4 section 3); the shot list for the user's own clips is in the plan.
- [ ] `js/map.js` still exports `LABELS` and `SEA` (unused).

## v2 follow-ups
- [ ] Full-body sprite sizing (`CONFIG.sprites.heightMul/feetOffset`) was only tested with a
      stand-in image; tune once real art exists.
- [ ] Music keeps playing on the pause / upgrade screens (only game over stops it).
- [ ] Hero size (64 px) is large next to small intruders on phones; tune `CONFIG.kick.heroSizePx`
      after real art arrives.
- [ ] Map: tiny islands such as St Martin's are dropped by the area threshold in
      `tools/build-map.mjs`; add an explicit keep-list if wanted.

## Share loop (PLAN-v3 phase 1)
- [ ] Test sharing on real phones: Android Chrome, iOS Safari, Facebook/Messenger in-app browsers.
- [ ] After the deploy to the new address, run the Facebook Sharing Debugger on the live URL (and a `?c=` URL) to refresh
      the cached preview.

## Art v3 / sprite animation (2026-11-18)
- [x] Masters for all 17 + clips for Hasina and the 5 seniors + tier-3 P1 sheets (generated in Flow, 2026-11-18).
- [x] Frame tool `tools/build-frames.mjs` (key, slice, align feet/head, 256 px WebP strips; frames from MP4). 63 strips built 2026-11-19.
- [x] Engine: frame animation for enemies (2026-11-19). Heroes still use stills.
- [ ] Strip weight: ~3.2 MB total (walk strips preload ~0.9 MB). Consider 192 px or lower WebP quality if load time on 3G hurts.
- [ ] Real-phone check of the animations (frame rate, look at small sizes).
- [x] `maruf` folder renamed to `murad` by the user (Murad Hasan photos); prompts updated.
- [x] All 33 tier-3 sheets downloaded to `art-src/enemies/<id>/<anim>-sheet.jpg` (2026-11-19).
- [ ] Optional: redo `emerge` for `quader` and `taposh` (they don't rise from below).
- [x] Hero masters + sheets generated in Flow (2026-11-19) → `art-src/heroes/<id>/`.
- [x] Heroes in game (2026-11-19): magenta keying in build-frames, 20 hero strips + new stills, played in `drawKick` and the Rope 'Em! hero.

## Content placeholders (user to decide)
- [ ] Art and sound files for all characters (prompts in `docs/prompts/`; drop into `assets/`, run `node tools/build-assets.mjs`).

## Rope 'Em! mode (branch `lasso`)
- [ ] Play-test balance on a phone: lurker speeds, Hasina pull (`mainPullMul`), level pace
      (see the 2026-12-07 block above for the clock).
- [ ] On narrow portrait phones little Indian land is on screen, so lurkers crowd the left
      and right edges; consider a lurk band that hugs the border more tightly there.
- [x] Live: `lasso` merged into `main` (2026-11-12).
- [ ] Rope sounds (throw whoosh, loop tighten, snap) are not in `docs/prompts/sound-design.md`
      yet; the mode reuses `tap`, `hit` and `leak`.
- [ ] Ideas: perks for this mode, an endless variant, letting the player drag the hero.

## Art (2026-11-12)
- [x] All 21 characters generated (user, Google Flow) and keyed.
- [ ] The sprites total ~2.5 MB of PNG (384 px). If load time on mobile data matters, try
      256 px (`node tools/chroma-key.mjs --size 256`) or add WebP support to the manifest.
- [ ] Hero cards and the how-to roster show the whole tiny body in a small circle; a
      head-and-shoulders crop would read better there.
- [ ] Optional extra poses (`kicked`, hero `kick`) could be generated later for even more life.

## Name, logo, sound (2026-11-28)
- [x] Game name "No Entry!" applied (2026-11-28).
- [x] Logo C chosen and in the game (menu, share cards, app icons, link preview): `tools/build-logo.mjs`.
- [ ] App icon PNGs are heavy (512 px = 340 KB, no pngquant on this machine); shrink them some day.
- [ ] User picks a sound option in `docs/PLAN-sound.md`.
