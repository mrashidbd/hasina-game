// ---------------------------------------------------------------------------
// Every global gameplay tunable lives here. Engine code reads CONFIG.x.y
// instead of literals; roster stats stay in js/data/enemies.js.
// Units: distances/speeds are map units (1 unit ≈ 100 km) unless noted px/s.
// ---------------------------------------------------------------------------

export const CONFIG = {
  layout: {
    pad: 0.7, // map units of "India" kept visible around Bangladesh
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
    maxSameType: 2, // count, at most this many of the same character on the map at once (Hasina excluded)
    packSpread: 0.12, // map units, pack members spawn this far from the leader
    packTargetJitter: 0.1, // map units, pack target jitter around the leader target
    summonSpread: 0.15, // map units, summons appear this far from the summoner
    summonMinInterval: 1.8, // s, minimum interval between summons
    summonSpeedupPerWave: 0.05, // s, summon interval shrinks by this per wave
    normalProbe: 0.02, // map units, probe distance to orient the border normal
    targetInset: 0.05, // map units, border target sits this far inside the border
  },
  waves: {
    countBase: 6, // count, base intruders per wave (count = base + floor(perWave·n))
    countPerWave: 2.2, // count per wave, added per wave number
    intervalBase: 1.25, // s, base spawn interval (interval = base·decay^(n−1))
    intervalDecay: 0.9, // multiplier, spawn interval decay per wave
    intervalMin: 0.26, // s, minimum spawn interval
    jitterMin: 0.7, // multiplier, lower spawn interval jitter
    jitterMax: 1.3, // multiplier, upper spawn interval jitter
    speedBase: 1.1, // multiplier, base speed multiplier (speedMul = base + perWave·(n−1))
    speedPerWave: 0.08, // multiplier per wave, speed growth per wave
    speedMax: 2.3, // multiplier, maximum speed multiplier
    doubleFromWave: 3, // wave, double spawns start from this wave
    doubleChance: 0.3, // probability, chance of a second spawn in the same tick
    firstSpawnDelay: 1.2, // s, delay before the first spawn of a wave
    breakTime: 2.4, // s, break between waves
    poolBackbone: { nazmul: 4, zakir: 4, momotaz: 2 }, // id -> fixed weight, still subject to unlock
    poolTier3Base: 1, // weight, tier-3 pool weight base (base + perWave·n)
    poolTier3PerWave: 0.3, // weight per wave, tier-3 pool weight growth
    poolTier2Base: 0.8, // weight, tier-2 pool weight base (base + perWave·n)
    poolTier2PerWave: 0.28, // weight per wave, tier-2 pool weight growth
    warnThrottle: 0.25, // s, minimum interval between spawn-warning sounds
    mainEvery: 3, // waves, main target every Nth wave
    mainFromWave: 12, // wave, from this wave the main target comes more often
    mainEveryLate: 2, // waves, main target every Nth wave from mainFromWave
    mainHpPerAppearance: 5, // hp, extra main-target hp per appearance
  },
  // Kick 'Em (classic) run rules: how it is lost and won.
  classic: {
    lives: 5, // hearts; every senior/small leader that gets in costs one, 0 = overrun
    mainsToWin: 3, // kick Hasina out this many times and she gives up: you win
    winBonus: 1000, // points for winning
    winPerLife: 200, // points per heart left when you win
    winMinRank: 4, // a win is at least this share rank
  },
  scoring: {
    comboWindow: 1.5, // s, window between catches to keep a combo
    multiplierStep: 5, // count, catches per multiplier step
    multiplierMax: 5, // multiplier, maximum combo multiplier
    closeCallDistance: 0.12, // map units, border distance that counts as a close call
    closeCallBonus: 25, // points, close-call bonus
    clearPerWave: 50, // points per wave, wave-clear bonus (bonus = perWave·n)
    sharpshooterPerWave: 25, // points per wave, sharpshooter bonus (bonus = perWave·n)
    sharpshooterAccuracy: 0.9, // ratio, accuracy needed for the sharpshooter bonus
    sealedPerWave: 30, // points per wave, no-leaks bonus (bonus = perWave·n)
  },
  input: {
    hitRadiusMultiplier: 1.25, // multiplier, expands the enemy radius for taps
    minHitRadiusPx: 26, // px, minimum tap hit radius
    powerupTapRadiusPx: 30, // px, power-up tap radius
  },
  combat: {
    knockback: 0.035, // map units, push-back when a tough intruder is hit
    dash: 0.16, // map units, sideways dash distance when hit
    dangerDistance: 0.18, // map units, distance at which an intruder is dangerous
    phaseSwitchDistance: 0.03, // map units, switch phase this close to the border target
    wobbleFrequency: 5, // rad/s, wobble sine frequency
    wobbleAmplitude: 0.8, // multiplier, wobble sideways amplitude (× speed)
    splitterPush: 0.1, // map units, splitter children pushed back from the border
    splitterSpacing: 0.14, // map units, splitter children spacing
    hitFlashTime: 0.15, // s, white hit-flash duration
  },
  powerups: {
    dropChance: 0.07, // probability, power-up drop chance on a catch
    life: 6, // s, power-up lifetime
    blinkTime: 1.5, // s, power-ups blink during their last this-many seconds
    maxShield: 3, // count, maximum shields held
    freezeTime: 4, // s, freeze duration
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
      run: { fps: 12, loop: true },      // fps, orbit/chase run cycle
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
    tauntGap: 2.2, // s between the starts of two taunt lines of a character with `clips.taunt` (Hasina)
    reactGap: 0.9, // s, minimum time between two voiced crook reactions (synth in between)
    ownReactChance: 0.7, // 0–1, how often a character with its own sound uses it instead of the pool
  },
  // "Rope 'Em!" mode (js/lasso.js). Map units: 1 ≈ 100 km. See docs/PLAN-lasso.md.
  lasso: {
    // hero
    orbitRadius: 0.55,     // map units, hero circles Dhaka at this radius
    orbitLapTime: 10,      // s per lap
    heroRunSpeed: 1.8,     // map units/s while chasing / returning
    heroSizePx: 56,        // px
    cheerTime: 0.6,        // s
    // rope
    ropeRange: 3.0,        // map units (covers Bangladesh from the orbit)
    ropeSpeed: 8,          // map units/s
    loopRadius: 0.3,       // map units
    homing: true,          // loop follows a tapped crook while flying
    dodgeChance: 0.5, dodgeDist: 0.35,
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
    // sneaking in
    sneakEvery: 9, sneakSpeedup: 0.88, sneakEveryMin: 3.5, // s, × per level
    sneakSpeed: 0.22, sneakSpeedPerLevel: 0.02,             // map units/s
    gotInRadius: 0.3,       // map units from Dhaka = got in
    lives: 3,
    // Hasina
    mainAfterLocked: 12,    // lockups before she can appear
    mainDelay: [4, 12],     // s random delay before she appears
    mainStay: 30,           // s on the map before she slips away
    mainCooldown: 20,       // s before she comes back
    mainPoints: 1000,
    winBonusPerLife: 500,
    powerups: ['freeze', 'shield'],
  },
  // Share loop (js/share.js, PLAN-v3 phase 1).
  share: {
    // rank index = number of thresholds reached; classic counts crooks caught, lasso counts lockups
    ranksClassic: [10, 30, 60, 100, 160],
    ranksLasso: [5, 12, 20, 30, 45],
    lassoWinMinRank: 4, // winning Rope 'Em! gives at least this rank
    url: 'https://mrashidbd.github.io/hasina-game/', // canonical URL printed on cards / used in share links
    maxChallengeScore: 10000000, // sanity cap for ?c= values from links
  },
};
