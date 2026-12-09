// ---------------------------------------------------------------------------
// Every global gameplay tunable lives here. Engine code reads CONFIG.x.y
// instead of literals; roster stats stay in js/data/enemies.js.
// Units: distances/speeds are map units (1 unit ≈ 100 km) unless noted px/s.
// ---------------------------------------------------------------------------

export const CONFIG = {
  layout: {
    padX: 1.3, // map units of India kept visible left and right of Bangladesh (phones are width-limited: this sets the map size)
    padTop: 1.0, // map units kept above Bangladesh (most crooks come from the north)
    padBottom: 0.6, // map units kept below (open sea, nothing happens there)
    anchorY: 0.56, // 0–1, where Bangladesh's centre sits in the play area when there is spare height (0.5 = middle)
    hudTop: 64, // px, HUD inset at the top
    hudBottom: 90, // px, HUD inset at the bottom
    minRadiusPx: 15, // px, minimum rendered radius so targets stay tappable
    dprCap: 2, // device-pixel-ratio cap for the canvas
  },
  spawn: {
    min: 0.5, // map units, spawn distance outside the border (SPAWN_MIN)
    max: 0.8, // map units, spawn distance outside the border (SPAWN_MAX)
    minBorderDist: 0.3, // map units, minimum distance from the border
    tries: 40, // attempts to find a valid spawn point per spawn
    viewMargin: 0.06, // map units, keep spawns this far inside the view edge
    fairnessMin: 0.5, // multiplier, lower clamp for fairness speed scaling
    fairnessMax: 1, // multiplier, upper clamp for fairness speed scaling
    speedJitterMin: 0.9, // multiplier, lower speed jitter on spawn
    speedJitterMax: 1.1, // multiplier, upper speed jitter on spawn
    warnTime: 0.7, // s, how long a spawn is telegraphed before it appears
    emergeTime: 0.45, // s, enemies climb out of their hole; tappable but immobile while emerging
    holeCloseTime: 0.35, // s, the spawn hole shrinks shut after the enemy is out
    holeMinPx: 34, // px, minimum spawn-hole width
    holeSizeMul: 2.4, // multiplier, spawn-hole width = character radius (px) × this
    noRepeat: 7, // count, a character does not come again until this many others have appeared
    maxSameType: 1, // count, a character never appears while the same one is already on the map (Hasina excluded)
    packSpread: 0.12, // map units, pack members spawn this far from the leader
    packTargetJitter: 0.1, // map units, pack target jitter around the leader target
    summonSpread: 0.15, // map units, summons appear this far from the summoner
    summonMinInterval: 1.8, // s, minimum interval between summons
    summonSpeedupPerWave: 0.05, // s, summon interval shrinks by this per wave
    normalProbe: 0.02, // map units, probe distance to orient the border normal
    targetInset: 0.05, // map units, border target sits this far inside the border
    // No-spawn zones (ellipses in degrees): nobody pops up or lurks here. The Tripura pocket
    // sits right beside Dhaka, so crooks there were on top of the jail from the start.
    noGo: [{ lon: 91.75, lat: 23.7, rLon: 0.72, rLat: 0.95 }],
  },
  waves: {
    jitterMin: 0.7, // multiplier, lower spawn interval jitter
    jitterMax: 1.3, // multiplier, upper spawn interval jitter
    firstSpawnDelay: 1.2, // s, delay before the first spawn of a wave
    poolBackbone: {}, // id -> fixed weight (empty since 2026-12-05: nobody dominates the mix)
    poolTier3Base: 1, // weight, tier-3 pool weight base (base + perWave·n)
    poolTier3PerWave: 0.3, // weight per wave, tier-3 pool weight growth
    poolTier2Base: 0.8, // weight, tier-2 pool weight base (base + perWave·n)
    poolTier2PerWave: 0.28, // weight per wave, tier-2 pool weight growth
    warnThrottle: 0.25, // s, minimum interval between spawn-warning sounds
    mainHpPerAppearance: 5, // hp, extra main-target hp per appearance
  },
  // Kick 'Em since PLAN-v4 ("Kick Rush"): a 45 s rush, then Hasina. Score = crooks kicked out.
  rush: {
    rushTime: 45, // s, act 1 (the clock)
    spawnStart: 1.0, // s between spawns at the start of act 1
    spawnEnd: 0.38, // s between spawns at the end of act 1 (linear in between)
    doubleChance: 0.15, // probability that a spawn tick brings a second crook
    speedStart: 1.0, // × def.speed at the start of act 1
    speedEnd: 1.55, // × def.speed at the end of act 1 (linear in between)
    smallScore: 1, // score for a small leader (1 tap)
    seniorTaps: 3, // taps every senior leader takes
    seniorScore: 3, // score for a senior leader
    gangMax: 8, // at most this many of the crooks still on the map line up behind Hasina (the rest run off)
    followSpeed: 3, // map units/s, the gang running to its place behind her
    mainDist: [1.1, 1.3], // map units from the border where Hasina's hole opens
    mainTaps: 20, // taps to kick Hasina out with an empty gang
    tapsPerGang: 2, // extra taps per gang member
    mainTries: 40, // candidate holes tried for Hasina; the one with the longest walk and most room for the gang wins
    walkProbe: 0.03, // map units, step used to measure her real walk to the border
    mainTime: 6, // s she needs from her hole to the border if nobody kicks her (same on every screen)
    gangSpeedUp: 0.06, // × faster per gang member (time = mainTime ÷ (1 + this × gang))
    mainKnockback: 0.04, // share of her walk each kick pushes her back (never past her hole)
    followSpacing: 0.26, // map units between the rows of the gang behind her
    followSide: 0.14, // map units left/right of her line (the gang stands two abreast)
    winBonus: 25, // score for kicking Hasina out
    stars: [40, 70, 100], // score for 1 / 2 / 3 stars
  },
  // Kick 'Em police: a crook that gets in is fetched from the jail at Dhaka.
  police: {
    runSpeed: 2.2, // map units/s, an officer running out to a captive
    dragSpeed: 1.3, // map units/s, walking back to the jail with the captive
    holdDx: 0.12, // map units, the captive is held this far behind the officer
    max: 6, // officers out at once; more captives wait at their spot
    sizePx: 46, // px, officer sprite/emoji size
  },
  // (Old wave rules, kept until the Kick Rush rework is approved.)
  scoring: {
    comboWindow: 1.5, // s, window between catches to keep a combo
    multiplierStep: 5, // count, catches per multiplier step
    multiplierMax: 5, // multiplier, maximum combo multiplier
  },
  input: {
    hitRadiusMultiplier: 1.25, // multiplier, expands the enemy radius for taps
    minHitRadiusPx: 26, // px, minimum tap hit radius
  },
  combat: {
    knockback: 0.035, // map units, push-back when a tough intruder is hit
    dangerDistance: 0.18, // map units, distance at which an intruder is dangerous
    phaseSwitchDistance: 0.03, // map units, switch phase this close to the border target
    wobbleFrequency: 5, // rad/s, wobble sine frequency
    wobbleAmplitude: 0.8, // multiplier, wobble sideways amplitude (× speed)
    hitFlashTime: 0.15, // s, white hit-flash duration
  },
  kick: {
    heroShowTime: 0.35, // s, hero stays on screen per kick
    kickDuration: 0.25, // s, kick animation duration
    heroSizePx: 64, // px, hero sprite/emoji size during a kick
    heroOffsetPx: 10, // px, hero centre sits this far behind the intruder radius
    windupTime: 0.06, // s, ready pose before the kick pose
    fleeDistancePx: 300, // px, flee distance after a catch
    fleeSpeedPx: 520, // px/s, flee speed after a catch
    fleeHopPx: 18, // px, upward hop at the start of the flee
    fleeWobbleDeg: 12, // deg, fleeing tilt/wobble amplitude
    fleeFade: true, // fade out while fleeing
  },
  sprites: {
    heightMul: 3.6, // multiplier (tuned 2026-11-12 for the generated 3D art), full-body sprite height = rpx(r) × heightMul
    feetOffset: 0.9, // multiplier, feet sit at y + rpx(r) × feetOffset below the centre
    anims: { // frame animation strips (assets/enemies/<id>/<anim>-strip.webp)
      walk: { fps: 8, loop: true },      // fps, walk/lurk/sneak cycle
      struggle: { fps: 8, loop: true },  // fps, roped and reeled in (Rope 'Em!)
      jailed: { fps: 3, loop: true },    // fps, faces behind the jail bars
      kicked: { fps: 9, loop: false },   // fps, booted and running away (holds the last frame)
      emerge: { loop: false },           // driven by climb progress, not time
      // heroes (assets/heroes/<id>/<anim>-strip.webp)
      kick: { loop: false },             // driven by kick progress, not time
      run: { fps: 12, loop: true },      // fps, chase/idle-walk run cycle (also the police)
      drag: { fps: 9, loop: true },      // fps, police officer dragging a crook to the jail
      throw: { loop: false },            // driven by rope-throw progress, not time
      pull: { fps: 9, loop: true },      // fps, hand-over-hand reel cycle
      cheer: { fps: 6, loop: true },     // fps, victory bounce after a lockup
    },
  },
  // Funny reaction bubbles ("Ouch!") over caught characters.
  fun: {
    quipChance: 0.45,  // chance a caught crook says something
    quipTime: 1.2,     // s on screen
    quipCooldown: 0.8, // s, at most one new bubble per this interval
    mainQuipChance: 1, // Hasina always says something
  },
  audio: {
    musicVolume: 0.35, // volume, music track volume
    sfxVolume: 1, // volume, multiplier on file-playback volume
    tauntGap: 0.25, // s of silence between the end of one taunt line and the start of the next (Hasina's `clips.taunt`)
    endDelay: 0.3, // s between the end of Hasina's last line (`clips.defeat`) and the ending sound
    reactGap: 0.9, // s, minimum time between two voiced crook reactions (synth in between)
    ownReactChance: 0.7, // 0–1, how often a character with its own sound uses it instead of the pool
  },
  // "Rope 'Em!" mode (js/lasso.js). Map units: 1 ≈ 100 km. See docs/PLAN-lasso.md.
  lasso: {
    // hero
    heroRoofFeet: 0.06,    // 0–1 of the jail's height from its top: the hero starts standing on the roof here
    idleStand: [1.2, 2.5], // s, standing still between two idle steps (random in range)
    idlePace: 0.12,        // map units, idle steps stay within this distance of where he stopped
    idleWalkSpeed: 0.35,   // map units/s, idle stroll
    heroRunSpeed: 1.8,     // map units/s while chasing
    heroSizePx: 56,        // px
    cheerTime: 0.6,        // s
    // rope
    ropeRange: 3.0,        // map units (covers most of Bangladesh from Dhaka)
    ropeSpeed: 8,          // map units/s
    loopRadius: 0.3,       // map units
    homing: true,          // loop follows a tapped crook while flying
    autoReelTime: 0.45, reelStart: 0.35, reelPerTap: 0.2, pullBase: 0.1,
    strengthExp: 0.35, mainPullMul: 1.0, // Hasina needs ~3.3 taps/s just to hold her
    breakDashTime: 0.6, breakDashMul: 3,
    idleBreakAfter: 0.8,   // s without a tap before the rope starts to give way
    idleBreakMul: 3,       // × pull-back speed once the player stopped tapping
    snapPenaltyMul: 1,     // × the crook's points, lost when the rope snaps
    snapPenaltyMain: 200,  // points lost when Hasina breaks the rope
    yankTime: 0.7,         // s, flight into the jail
    yankArcPx: 90,         // px, height of the flight arc
    // lurkers (outside Bangladesh, on Indian land, on screen)
    lurkMinBorderDist: 0.15, lurkMaxBorderDist: 2.2, // map units from the BD border
    lurkSpeedMul: 0.6,      // tier 3: × def.speed
    fastSpeedMul: 1.6,      // tier 2: × def.speed
    mainSpeed: 0.45,        // map units/s, Hasina (the fastest)
    turnTier3: [2, 4],      // s between new waypoints (random in range)
    turnTier2: [0.5, 1.2],
    turnMain: [0.35, 0.8],
    waypointMaxDist: 1.2,   // map units, next waypoint within this distance
    // population / levels
    levelEvery: 6,          // lockups per level
    unlockPerLevel: 1.5,    // classic waves per level (for `unlock` and pool weights)
    maxOnMapBase: 5, maxOnMapPerLevel: 1, maxOnMapCap: 14,
    firstSpawnDelay: 0.6,
    spawnEvery: 1.4, spawnSpeedup: 0.92, spawnEveryMin: 0.5, // s, × per level
    speedPerLevel: 0.05,
    rushTime: 45,           // s on the clock; at 0 Hasina comes and no new crooks do
    // PLAN-v4 finale: when Hasina arrives everyone lines up behind her; roped, they hold her back.
    finale: {
      joinDelay: [0.1, 0.3], // s, each crook reacts after a random delay in this range
      joinTime: 0.35, // s, the dash to its place: the line stands before she is out of her hole
      followSpeed: 1.6, // map units/s keeping its place in the line while she walks
      tries: 30, // candidate holes for her; the one with the most room behind it for the line wins
      paradeTries: 12, // waypoints sampled per leg of her walk (the one furthest along the border wins)
      paradeLeg: 6, // s at most on one leg before she picks the next
      maxFollowers: 8, // more than this run off
      spacing: 0.3, // map units between members of the line
      trailStep: 0.04, // map units Hasina moves between two recorded trail points
      mainSpeed: 0.28, // map units/s, Hasina with the line behind her (slower than L.mainSpeed)
      assistPx: 44, // px, a tap this close to a follower throws at Hasina
      baseResist: 0.55, // × normal pull-back with no holders
      holdResist: 0.08, // + this per crook holding on
      holdSpacing: 0.24, // map units between holders in the chain
      dropPoints: 20, // points when a holder loses grip
      spotlightPx: 46, // px radius of the spotlight under Hasina
    },
    // Hasina
    mainStay: 30,           // s on the map (not counting time on the rope) before she gets away = run lost
    mainPoints: 1000,
  },
  // Share loop (js/share.js, PLAN-v3 phase 1).
  share: {
    url: 'https://game.caughtstudiobangla.com/', // canonical URL printed on cards / used in share links
    maxChallengeScore: 10000000, // sanity cap for ?c= values from links
    pages: { classic: 'kick/', lasso: 'catch/' }, // share links open these (their own link preview), they forward to the game
  },
};
