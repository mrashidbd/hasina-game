# PLAN-v4: gameplay rework (proposed, built and live 2026-12-05)

Asked by the user on 2026-12-05: a fresh look at both modes. Three complaints: the map is too big
on phones, Kick 'Em has a steep learning curve, and in Catch 'Em other crooks distract from Hasina
when she arrives. Sound: only the user's hand-made clips are liked.

**Status (2026-12-05): built and live.** The user chose Kick Rush (keeping
the name "Kick 'Em") and asked for the map labels to go. Built: sections 2, 4 (option A) and 5,
plus the removal of the generated voice yelps from section 3. Differences from this text:
the finale's speed and knockback are set per screen from Hasina's real walk (`mainTime` 6 s,
`mainKnockback` 4% of the walk) instead of fixed map units; her gang stands two abreast; in
Catch 'Em the line forms behind her hole with a 0.35 s dash and she parades along the border.
Still open: the rest of section 3 (the generated effects, Quader's crow, the user's own clips)
and real-phone tuning. Details: `docs/CHANGELOG.md`, `docs/ARCHITECTURE.md`.

## 1. What a fresh look found

**Screen (both modes, measured at 360×740 and 412×915).** The map is scaled to fill the screen
width: Bangladesh is 270 px of a 360 px screen, leaving 44 px of India on each side. Crooks have
to live in that strip, so they sit on the screen edge (some were at x = 4 px), labels are cut off,
and the bottom third of the screen is empty sea where nothing ever happens.

**Kick 'Em.** The tap-to-kick feel is good. Around it the mode has collected 14 things a new
player must learn: waves with breaks, 5 hearts, point penalties (two sizes), a combo multiplier
with a timer bar, close-call bonus, three wave bonuses, two power-ups, shields, multi-tap seniors,
and five special behaviours (zig-zag, fading out, dodging, splitting, calling helpers), plus
"Hasina = instant game over, unless shield". A winning run takes about 4 minutes; a loss can come
at any moment from one mistake. That is the opposite of "quick, fun, again!".

**Catch 'Em.** The loop works: one input, one clear goal. The weak moment is the finale: Hasina
appears while up to a dozen others still wander and sneak in, so the player can't tell that only
she matters now.

**Sound.** Generated voices clash with the hand-made clips. The game has no clear rule for who is
allowed to speak.

## 2. Screen and map (both modes) — small job
- Scale the map down on portrait screens: about 82% of today's size (side margin 1.3 map units
  instead of 0.7). Crooks get roughly twice the room at the sides and top.
- Move the map down a little (centre at 56% of the play area instead of 50%) so the empty sea
  shrinks and the north, where most crooks come from, gets the space.
- New `CONFIG.layout.padX`, `padTop`, `padBottom`, `anchorY` replace the single `pad`. Landscape
  and desktop stay as they are (they are height-limited, not width-limited).
- Keep the on-map hint text inside the screen (it is clipped on the right today).
- A before/after mock was made by overriding the layout in a headless browser (sent to the user).

## 3. Sound reset — small job
Rule proposed: **only the stars speak.** Voices are for Hasina, a signature line for each senior
leader, and the win moment. Small crooks get a short non-voice effect, never a voice.
- Remove the 5 remaining generated yelps (`ouch1`, `ouch2`, `oof`, `aah`, `waa`). "বাঁচাও" was
  removed on 2026-12-05.
- Keep the user's clips (Hasina ×4, Shamim Osman ×1) and the taunt/defeat logic.
- The 8 generated non-voice effects (rope, jail, kick, win, lose) and Quader's crow: user decides
  (section 6). If they go, those moments fall back to the built-in beeps until replaced.
- Shot list for the user to record or edit, same way as the first five (short, mono, any format):
  1. One signature line each: Quader, Nanok, Taposh, Arafat (0.6–1.2 s).
  2. Hero shout when a kick or a catch lands: one per hero, or one shared (0.3–0.6 s).
  3. Crowd cheer for the win (1.5–2.5 s).
  4. Optional: 2–3 short comic non-voice hits for small crooks (thud, boing, slap).
  Files go in `manual_sounds/`; Claude converts and wires them.

## 4. Kick 'Em: new concept

### Recommended: "Kick Rush" — 60 seconds, then Hasina
One sentence for the player: **"Kick out as many as you can. Then Hasina comes: kick her out to
win."** A run always lasts 60–75 seconds and always ends with her.

**Act 1, the rush (45 s).** A big countdown clock. Crooks pop out of holes all around the border,
steadily faster (one every 1.0 s at the start, every 0.35 s at the end). No waves, no banners, no
breaks. Tap = your hero kicks them out, exactly as today.
- Score is one number: **crooks kicked out.** A small leader is 1 tap and counts 1. A senior
  leader is 3 taps and counts 3.
- No hearts and no game over in this act. A crook who gets in is not lost points: **he comes back
  with Hasina** (see act 2). A small counter shows "got in: 4".

**Act 2, the finale (up to 20 s).** Siren, the map dims, everyone still outside runs off. Hasina
climbs out of a big hole with her lines playing, and the crooks who got in line up behind her.
- She walks toward the border. Every tap kicks her a step back; she keeps pushing forward.
- She needs 20 kicks, plus 2 for each crook who got in earlier (capped, so it is always winnable).
- Kick her back into the hole: **you win**, score bonus +25, her defeat line, confetti.
- She crosses the border: "SHE GOT IN!" The score still counts, without the bonus.

**After the run.** One big number, 1–3 stars, the rank, best score, and a large "Play again" that
restarts at once with the same hero (no hero screen in between). Share text: "I kicked out 74
crooks in 60 seconds".

**Removed from Kick 'Em:** waves and breaks, hearts, point penalties, combo multiplier and its
bar, close-call bonus, wave bonuses, both power-ups and shields, fading-out, dodging, splitting
and helper-calling crooks, the "Hasina every 3rd wave" cycle. **Kept:** the kick itself, holes,
all characters, speech bubbles, zig-zag runners and packs of three (they read at a glance), hero
choice, ranks, share cards.

**Why this one.** One rule, one number, fixed short length, and every run reaches the funniest
part of the game. Missing crooks has a consequence the player can see instead of arithmetic. It
also gives both modes the same shape: clear the crowd, then face Hasina with her gang behind her.

### Alternatives considered
| | Idea | For | Against |
|---|---|---|---|
| B. Three strikes | No clock. 3 hearts, speed rises forever, Hasina as a mini-boss every 25 kicks. Score = kicks | Classic arcade; good players get long runs | Run length is unpredictable (20 s to 5 min); weak players may never see Hasina; closest to what exists now |
| C. Boss only | The whole run is one 30–40 s fight: clear her bodyguards, then kick her back | All attention on the star; very quick | Little variety, wears out fast |

### How it would be built
- Rules live in `CONFIG.rush` (act lengths, spawn ramp, taps, bonus, star thresholds).
- `Game` keeps input, kicking, holes and drawing; the wave code (`nextWave`, `waveCleared`,
  bonuses, power-ups, lives) is replaced by a small two-act state machine.
- HUD: clock, score, "got in". How-to shrinks to three lines. README tables rewritten.
- Best scores of the old rules are not comparable: the Kick 'Em best is reset once.

## 5. Catch 'Em: the Hasina procession

**When she arrives** (her hole opens; trigger unchanged, 12 jailed):
1. At once: no new crooks, no new sneak-ins, pending holes close. Crooks already sneaking toward
   Dhaka turn around. The level counter pauses.
2. Within 100–300 ms (a small random delay each, so it reads as a reaction) every crook on the
   map runs to her and **lines up behind her**, like a train that follows the path she walks.
   At most 8 are shown; any extra run off down a hole.
3. Followers lose their name tags and bars and can't be targeted. A tap on a follower, or near
   the line, throws the rope at Hasina. The rest of the map dims slightly; she gets a spotlight.
4. If the player has a crook on the rope at that moment, that catch finishes normally.
5. She walks slower than today (the line must keep up, and she is the only target). Her taunt
   lines loop. The 30-second "on the loose" timer stays: when it runs out she and the line leave
   and normal play returns after the usual cooldown.

**When she is roped: tug of war.**
- The followers grab on in a chain behind her, leaning away from the hero and pulling back
  (the existing struggle animation).
- Each holder makes her harder to pull (about +12% each). The pull starts heavy.
- As the player keeps tapping, holders lose their grip **one by one**: the last in the chain
  tumbles back, gives a few points and runs away. Every one that falls makes it lighter, so the
  pull speeds up toward the end.
- Chain empty and meter full: Hasina flies into the jail, her defeat line plays, the remaining
  crooks scatter. Win, as today.
- If the rope snaps because the player stopped tapping: she and the remaining holders break
  away, but holders who already fell stay gone, so the next try is easier.
- Total taps needed stay close to today's (about 25–30), so the finale is clearer, not harder.

**Build notes.** A `finale` flag on `LassoGame`, a follower state (`'follow'` / `'hold'`), a trail
buffer of Hasina's last positions for the train, and resistance in `updateRope`. Tunables in
`CONFIG.lasso.finale`. No new art: walk and struggle strips already exist for all characters.

## 6. Decisions for the user
1. Kick 'Em concept: **Kick Rush** (recommended), B (three strikes) or C (boss only)?
2. Kick Rush length: 45 s + finale (recommended), or longer/shorter?
3. Sound: remove only the generated voices, or also the 8 generated effects and the crow?
4. Is the smaller map in the mock the right size?

## 7. Order of work
| Step | What | Size | Can go live alone |
|---|---|---|---|
| 1 | Map size + sound reset (+ the two small fixes still uncommitted: taunts back to back, varied line-up) | half a session | yes |
| 2 | Catch 'Em Hasina procession and tug of war | one session | yes |
| 3 | Kick 'Em rework | one to two sessions | yes |

Each step: headless tests, then the user plays it on a phone before it goes live. Balance numbers
in this plan are starting points; they need a real play session.
