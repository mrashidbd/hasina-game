# Sound plan (proposed 2026-11-28; hybrid with ElevenLabs started 2026-12-01)

**Status 2026-12-01:** `tools/gen-sfx.mjs` + `tools/sfx/list.mjs` generate with ElevenLabs; 6 crook
reactions, Quader's crow and 8 game effects exist. Left: the other game sounds, hero shouts, music,
and the character clips the user prepares by hand.

Today every sound is a WebAudio beep from `js/audio.js`. The engine can already play files:
drop `assets/sfx/<group>/<name>.mp3` (or `.ogg`) in, run `node tools/build-assets.mjs`, and that
sound replaces its synth; anything missing keeps the synth. So sound can ship piece by piece.

## 1. What we need (about 45 short files)
| Group | Sounds | Count |
|---|---|---|
| Catch 'Em (new ids, need small code hooks) | rope throw whoosh, loop lands and cinches, pull creak (per tap), rope snap, crook flung (whistle), jail door clang, level up, win fanfare, lose sting | 9 |
| Kick 'Em / shared (ids exist) | hit, miss, catch, combo, close, power, freeze, shield, wave, cleared, warn (hole opens), pop (out of the hole), boss (Hasina arrives), leak, over, record, tap | 17 |
| Hero shouts (`sfx/heroes/<id>`) | one short kick/pull shout per hero | 4 |
| Crook reactions (`sfx/enemies/<id>`) | one non-verbal yelp per character | 17 |
| Music (`assets/music/`) | menu loop, game loop, Hasina loop (20–30 s each, seamless) | 3 |

Prompts for most of these are already written in `docs/prompts/sound-design.md`.

## 2. Free sources
**Check the licence page on the day of download and note it in `assets/sfx/CREDITS.md`** (terms
change; the notes below are from memory, not verified today).

### A. Ready-made libraries (best for impacts, whooshes, UI, crowd)
| Source | Licence (verify) | Good for |
|---|---|---|
| Kenney.nl audio packs | CC0, no credit needed | UI clicks, impacts, jingles; consistent cartoon style |
| Freesound.org (filter: CC0) | CC0 per file; avoid CC-BY-NC | rope creak, whip whoosh, metal door clang, crowd cheer |
| Pixabay sound effects / music | Pixabay licence, free commercial use | whooshes, cartoon boings, short music loops |
| OpenGameArt.org (filter: CC0) | CC0 / CC-BY per file | game loops, retro jingles |
| Mixkit | Mixkit free licence | cartoon SFX, stingers |
| Sonniss GDC bundles | royalty-free, large download | professional impacts and foley |
| Incompetech (Kevin MacLeod) | CC-BY (credit required) | comedy music loops |

### B. Generators
| Tool | Cost / limits (verify) | Good for |
|---|---|---|
| jsfxr / ChipTone / Bfxr | free, output is yours | retro blips; close to what the game has now |
| ElevenLabs Sound Effects | free tier is small and asks for credit; paid for commercial use | the character yelps and hero shouts in `sound-design.md` |
| Google Flow (Veo clips with audio) | the user's Flow Pro credits | character voices: generate a clip, keep only the audio track |
| Google AI Studio / Gemini (speech, music) | free tier | short voiced shouts, music sketches |
| Suno / Udio | free tier is non-commercial | music only if a paid month is taken |
| Stable Audio | free tier is limited | loops and ambience |

### C. Recording it ourselves
A phone in a quiet room is enough for hero shouts ("Dhor!", "Ja bhag!") and crowd cheers.
Free, original, and the most personality per kilobyte. Needs 2–4 volunteers.

## 3. Options
| | What | Effort | Result |
|---|---|---|---|
| **1. Hybrid (recommended)** | Libraries (A) for all impact/UI/rope/jail sounds; Flow or ElevenLabs (B) for the 17 crook yelps; recorded or generated hero shouts; one library music loop per screen | 2–3 sessions | Sounds like a real game; every file has a clear licence |
| 2. Library only | Everything from A; crooks share 4–5 generic cartoon yelps | 1 session | Fast and safe, less character |
| 3. AI only | Everything from B | 2 sessions + credits | Most "custom", but licence terms on free tiers are the weak point |
| 4. Better synth only | Improve `js/audio.js` (layered noise, pitch sweeps) | 1 session | Zero bytes, still sounds like beeps |

## 4. How it would be built (option 1)
1. Claude adds the 9 new sound ids to `js/data/sounds.js` with synth fallbacks and calls them in
   `js/lasso.js` (throw, cinch, tap pull, snap, fling, jail clang, level, win, lose).
2. Claude collects library files (list + source + licence in `assets/sfx/CREDITS.md`), trims and
   normalises them with ffmpeg: mono, 44.1 kHz, MP3 ~96 kbps, SFX under 1 s, peak −1 dB.
3. Crook yelps and hero shouts: generated (Flow in the user's browser, as with the art) or
   recorded by the user; same ffmpeg pass.
4. Music: 3 loops, loaded after the first tap, never blocking the start; a music on/off switch
   next to mute. Fix the open TODO "music keeps playing on pause".
5. Size budget: about 600 KB for all SFX, about 900 KB for music. The service worker caches
   them on first play.
6. Rules kept from `sound-design.md`: non-verbal cartoon voices for the crooks, no imitation
   of any real person's voice.

## 5. Decisions for the user
1. Which option (1–4)?
2. Hero shouts: recorded by you/friends, generated, or none?
3. Shouts in Bangla or wordless? (The game text is English-only now.)
4. Music: yes/no, and the mood (dhol/folk comedy, arcade chiptune, or cinematic-funny).
