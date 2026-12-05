// "Rope 'Em!" mode, design v2 (docs/PLAN-lasso.md): the crooks lurk on Indian
// land around Bangladesh and every now and then one sneaks across the border
// and runs for Dhaka. The hero circles the jail at Dhaka, throws a rope at
// taps (running over first when the target is out of reach) and flings caught
// crooks into the jail. Locking up Hasina wins the game. Tunables: CONFIG.lasso.
import { Game, rand, clamp, weighted, EMOJI_FONT, easeOutBack, easeOutCubic } from './game.js';
import { BD, INDIA, DHAKA, pointInPoly, distToPoly } from './map.js';
import { CHARACTERS, MAIN_ID } from './data/enemies.js';
import { HEROES } from './data/heroes.js';
import { sfx, play, playReact } from './audio.js';
import { t as tr, fmt } from './i18n.js';
import { CONFIG } from './config.js';
import { getSprite, getFrame, getFrameAt, hasAsset, hasPose } from './assets.js';

const L = CONFIG.lasso;
const F = L.finale; // the Hasina finale: procession + tug of war (PLAN-v4 §5)

const inside = (x, y) => pointInPoly(BD, x, y);

// Cosmetic effect values only (rendering/particles), not gameplay tunables.
const FX = {
  leakFlash: 0.35, // s, red flash when a crook gets in
  shakeLeak: 0.3, // screen shake when a crook gets in
  shieldFlash: 0.3, // white flash when the shield blocks a get-in
  shieldShake: 0.5, // screen shake when the shield blocks a get-in
  jailShake: 0.2, // s, the jail rattles after a delivery
  jailShakePx: 2.5, // px, jail rattle amplitude
  hopFade: 0.25, // s, dodge-hop length (same as game.js)
  dustEvery: 0.12, // s, dust puffs behind the running hero
  spinSpeed: 9, // rad/s, spin of a crook flying into the jail
  // the rope (look only)
  ropeDark: '#7a5a32', // rope body
  ropeLight: '#d9b77c', // twisted-strand highlight
  ropeW: 3.2, // px, rope thickness
  cinchTime: 0.22, // s, the loop drops from head to waist and pulls tight
  waistAt: 0.42, // loop height on the body, × sprite height above the feet
  waistHalfW: 0.14, // tight loop half-width, × sprite height
  leanShift: 0.07, // the struggling body leans away from the pull: loop shifts with it, × height
  squeeze: 0.1, // how much the body gets squeezed as the loop bites
  twangDecay: 5, // 1/s, a tap's rope vibration dies out this fast
  twangPx: 6, // px, vibration amplitude right after a tap
  yankDecay: 7, // 1/s, the hero's lean-back jerk after a tap dies out this fast
  yankLean: 0.2, // rad, how far the hero rocks back on a tap
  yankBackPx: 4, // px, how far the hero steps back on a tap
  frayBelow: 0.3, // tug level under which the rope flashes red (about to snap)
  jailPop: 0.35, // s, the jail's counter pops after a delivery
  throwAnimTime: 0.35, // s, the throw strip plays once over this, then holds the pointing frame
  // the finale (look only)
  holderRock: 0.05, // map units the chain is tugged toward the hero on each pull
  spotlightRgb: '255,230,150', // warm light on the only target that matters
  spotlightA: 0.3, // spotlight peak alpha
  spotlightPulse: 0.12, // ± this fraction of the radius while it breathes
};

/** Rounded-rect path (ctx.roundRect is not universal). */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class LassoGame extends Game {
  reset() {
    super.reset();
    this.level = 1;
    this.locked = 0; // crooks delivered to the jail
    this.jail = []; // prisoner types, newest last
    this.lives = L.lives;
    this.maxLives = L.lives;
    this.won = false;
    this.reason = '';
    this.rope = null;
    this.yanks = []; // crooks flying into the jail: { def, type, x0, y0, t }
    this.jailShakeT = 0;
    this.jailPopT = 0;
    // hero
    this.heroA = 0; // orbit angle around Dhaka
    this.heroDir = 1;
    this.heroFacing = 1;
    this.hx = DHAKA[0] + L.orbitRadius; // hero position in map units
    this.hy = DHAKA[1];
    this.heroState = 'orbit'; // 'orbit' | 'chase' | 'return'
    this.chaseTarget = null; // a crook object, or a fixed { x, y } point
    this.cheerT = 0;
    this.dustT = 0;
    // timers
    this.spawnInterval = L.spawnEvery;
    this.sneakT = L.sneakEvery;
    this.mainAt = null; // s until Hasina is telegraphed (null = unscheduled)
    this.mainT = 0; // s Hasina has been on the map
    this.mainCooldownT = 0; // s before she can come back
    this.finale = false; // the procession: only Hasina matters now
    this.finaleAt = null; // her hole: the head of the line until she has climbed out
    this.trail = []; // her recent positions, newest last (the line walks it)
  }

  powerupKinds() { return L.powerups; }

  /** Catch 'Em keeps its stealthy crooks (the classic rework drops them). */
  get usesStealth() { return true; }

  /** Called once by Game.start(); "waves" are levels here and advance on lockups. */
  nextWave() {
    this.wave = this.level;
    this.waveStats = { taps: 0, hits: 0, leaks: 0 };
    this.spawnInterval = Math.max(L.spawnEveryMin, L.spawnEvery * Math.pow(L.spawnSpeedup, this.level - 1));
    this.spawnT = L.firstSpawnDelay;
    this.sneakT = this.sneakInterval();
    this.hooks.onBanner?.(tr('lLevelUp', { n: this.level }), tr('lHint'));
  }

  gameOver(reason) {
    this.reason = reason;
    this.rope = null;
    this.mode = 'over';
    this.shake = 0.6;
    sfx.over();
    navigator.vibrate?.([200, 80, 200]);
    setTimeout(() => this.hooks.onGameOver?.(this.summary()), 1100);
  }

  summary() {
    return {
      ...super.summary(), mode: 'lasso', won: this.won, level: this.level,
      locked: this.locked, lives: this.lives, reason: this.reason,
      time: Math.round(this.time), wave: this.level, // `wave` feeds the best-score save
    };
  }

  // ---------------------------------------------------------------- lurk ground
  /** Valid lurker ground: Indian land, outside Bangladesh, near enough to the border. */
  lurkOK(x, y) {
    return !inside(x, y) && distToPoly(BD, x, y) <= L.lurkMaxBorderDist
      && INDIA.some((ring) => pointInPoly(ring, x, y));
  }

  /**
   * A random lurk point: inside an India ring and outside BD,
   * `lurkMin..MaxBorderDist` from the border, on screen; within `maxDist`
   * of `near` when given. Null after ~60 failed tries.
   */
  lurkPoint(near = null, maxDist = 0) {
    const v = this.view;
    const m = CONFIG.spawn.viewMargin;
    for (let tries = 0; tries < 60; tries++) {
      const x = near ? near.x + rand(-maxDist, maxDist) : rand(v.minX + m, v.maxX - m);
      const y = near ? near.y + rand(-maxDist, maxDist) : rand(v.minY + m, v.maxY - m);
      if (x < v.minX + m || x > v.maxX - m || y < v.minY + m || y > v.maxY - m) continue;
      if (!this.lurkOK(x, y)) continue;
      const d = distToPoly(BD, x, y);
      if (d < L.lurkMinBorderDist) continue;
      if (near && Math.hypot(x - near.x, y - near.y) > maxDist) continue;
      return { x, y };
    }
    return null;
  }

  /** A point inside Bangladesh near `near` (for power-up drops by the hero). */
  insidePoint(near) {
    let best = null;
    let bestD = Infinity;
    for (let tries = 0; tries < 60; tries++) {
      const x = near.x + rand(-L.ropeRange, L.ropeRange);
      const y = near.y + rand(-L.ropeRange, L.ropeRange);
      if (!inside(x, y)) continue;
      const d = Math.hypot(x - near.x, y - near.y);
      if (d < bestD) { bestD = d; best = { x, y }; }
    }
    return best;
  }

  // ---------------------------------------------------------------- spawning
  pickType() {
    const n = 1 + (this.level - 1) * L.unlockPerLevel;
    const open = this.wavePool(n).filter(([k]) => this.roomFor(k)); // max 2 of a kind on the map
    return open.length ? this.pickFresh(open) : null;
  }

  // Game.warn() telegraphs a spawn at spawnPoint().
  spawnPoint() {
    const p = this.lurkPoint();
    return p && { ...p, tx: p.x, ty: p.y };
  }

  spawn(type, at = null, primary = !at, emerge = true) {
    const def = CHARACTERS[type];
    if (!def || !this.roomFor(type)) return; // never more than maxSameType of one character
    const p = at || this.spawnPoint();
    if (!p) return;
    const main = def.tier === 1;
    const e = {
      type, def, x: p.x, y: p.y, tx: p.x, ty: p.y, phase: 0,
      hp: def.hp, maxHp: def.hp, r: def.radius,
      speed: this.lurkSpeed(def),
      t: 0, seed: Math.random() * 10, hitFlash: 0, hop: 0, summonT: def.summons?.every ?? 0,
      home: { x: p.x, y: p.y }, facing: 1, near: Infinity, pose: null,
      state: 'lurk', turnT: 0, wx: p.x, wy: p.y, dashT: 0,
    };
    if (emerge) this.emergeAt(e, p, def); // climb out of a hole (splitter children don't)
    if (main) {
      e.hp = e.maxHp = def.hp + this.mainCount * CONFIG.waves.mainHpPerAppearance; // tougher every appearance
      this.mainCount++;
      this.mainT = 0;
      sfx.boss();
      navigator.vibrate?.(80);
      if (!this.finale) this.hooks.onBanner?.(tr('lMainSpotted'), tr('lMainSub')); // the finale banner already said it
    }
    this.pickWaypoint(e);
    this.enemies.push(e);
    if (this.finale && !main) this.recruit(e); // a late arrival (a splitter child) joins the line or runs off
    // packs arrive together at lurk points next to the leader
    if (primary && def.group > 1) {
      for (let i = 1; i < def.group; i++) {
        const q = this.lurkPoint(e, CONFIG.spawn.packSpread);
        if (q) this.spawn(type, q);
      }
    }
  }

  /** Wander speed by tier (Hasina is the fastest), growing with the level. */
  lurkSpeed(def) {
    const base = def.tier === 1 ? (this.finale ? F.mainSpeed : L.mainSpeed) // slower so the line keeps up
      : def.speed * (def.tier === 2 ? L.fastSpeedMul : L.lurkSpeedMul);
    return base * (1 + L.speedPerLevel * (this.level - 1));
  }

  /** Seconds between fresh waypoints: tier 3 dawdles, tier 2 and Hasina zigzag. */
  turnTime(def) {
    const [a, b] = def.tier === 1 ? L.turnMain : def.tier === 2 ? L.turnTier2 : L.turnTier3;
    return rand(a, b);
  }

  /** Next wander target: a lurk point within `waypointMaxDist` of the crook. */
  pickWaypoint(e) {
    if (this.finale && e.def.tier === 1) { this.paradeWaypoint(e); return; }
    const p = this.lurkPoint(e, L.waypointMaxDist);
    if (p) { e.wx = p.x; e.wy = p.y; }
    e.turnT = this.turnTime(e.def);
  }

  // ---------------------------------------------------------------- sneaking
  sneakInterval() {
    return Math.max(L.sneakEveryMin, L.sneakEvery * Math.pow(L.sneakSpeedup, this.level - 1));
  }

  /** One lurking tier 2/3 crook starts a run at Dhaka (never Hasina, never a roped one, never one still emerging). */
  startSneak() {
    const cands = this.enemies.filter((e) => e.def.tier > 1 && e.state === 'lurk' && !this.isEmerging(e));
    if (!cands.length) return;
    const e = cands[Math.floor(Math.random() * cands.length)];
    e.state = 'sneak';
    e.near = 0; // red danger ring + red border glow while it is inside
    sfx.warn();
    this.floater(this.sx(e.x), this.sy(e.y) - this.rpx(e.r) - 14, tr('lSneaking'), '#ff8a8a', 1, true);
  }

  /** A sneaker reached Dhaka: the shield throws it back out, or it costs a ❤️. */
  gotIn(e) {
    if (this.shield > 0) {
      this.shield--;
      this.shake = FX.shieldShake;
      this.flash = FX.shieldFlash;
      sfx.shield();
      navigator.vibrate?.(120);
      this.floater(this.sx(e.x), this.sy(e.y) - 20, tr('shieldBroken'), '#7cffb2', 1.3);
      this.burst(e.x, e.y, '#7cffb2', 24);
      const p = this.lurkPoint(e, L.waypointMaxDist) || this.lurkPoint();
      if (p) { e.x = p.x; e.y = p.y; }
      e.state = 'lurk';
      e.near = Infinity;
      this.pickWaypoint(e);
      return;
    }
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.lives--;
    this.stats.leaked++;
    this.combo = 0;
    this.leakFlash = FX.leakFlash;
    this.shake = Math.max(this.shake, FX.shakeLeak);
    sfx.leak();
    navigator.vibrate?.(50);
    this.floater(this.sx(e.x), this.sy(e.y) - 20, tr('lGotIn'), '#ff5a6a', 1.3);
    this.burst(e.x, e.y, '#ff5a6a', 12);
    if (this.lives <= 0) this.gameOver('sneak');
  }

  // ---------------------------------------------------------------- finale
  /** Her hole opens: no new crooks, everyone else lines up behind it at once. */
  startFinale() {
    const p = this.finalePoint();
    if (!p || !this.warn(MAIN_ID, p)) return; // no room for her right now: the timer reschedules her
    const w = this.warnings[this.warnings.length - 1];
    this.finale = true;
    this.finaleAt = { x: p.x, y: p.y }; // the head of the line until she is out of the hole
    this.seedTrail(p);
    this.hooks.onBanner?.(tr('lFinale'), tr('lFinaleSub'));
    // Cancel the pending telegraphs so no empty hole stays open; hers stays.
    for (const x of [...this.warnings]) {
      if (x === w) continue;
      if (x.hole && x.hole.phase !== 'close') { x.hole.phase = 'close'; x.hole.t = 0; }
      this.warnings.splice(this.warnings.indexOf(x), 1);
    }
    // The nearest to her hole line up behind her; any extra run off down a hole.
    const cands = this.enemies
      .filter((e) => e.def.tier > 1 && e.state !== 'roped') // a catch on the rope finishes normally
      .sort((a, b) => Math.hypot(a.x - w.p.x, a.y - w.p.y) - Math.hypot(b.x - w.p.x, b.y - w.p.y));
    cands.forEach((e, i) => {
      if (i < F.maxFollowers) { e.slot = i; e.joinT = rand(F.joinDelay[0], F.joinDelay[1]); }
      else { this.haulAway(e); this.enemies.splice(this.enemies.indexOf(e), 1); }
    });
  }

  /** A crook that shows up mid-finale (a splitter child) joins the line or runs off. */
  recruit(e) {
    if (this.lineCount() < F.maxFollowers) {
      e.slot = this.lineCount();
      e.joinT = rand(F.joinDelay[0], F.joinDelay[1]);
    } else {
      this.haulAway(e);
      this.enemies.splice(this.enemies.indexOf(e), 1);
    }
  }

  /** Crooks in the line or still reacting their way into it. */
  lineCount() { return this.enemies.reduce((n, e) => n + (e.slot != null ? 1 : 0), 0); }

  /** The reaction delay is over: dash into the procession. */
  becomeFollower(e) {
    e.state = 'follow';
    e.plain = true; // no HP bar, no name tag, never a target
    e.near = Infinity;
    e.pose = null;
    e.joinT = null;
    e.join = { x: e.x, y: e.y, t: 0 }; // where the dash started
    this.burst(e.x, e.y, '#c9b08a', 4); // dust where it took off
  }

  /** Unit vector from Dhaka out through `p`: "behind her", seen from the jail. */
  outward(p) {
    const dx = p.x - DHAKA[0], dy = p.y - DHAKA[1];
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }

  /**
   * Where her hole opens: the lurk point with the most room behind it for the
   * line (on a portrait phone that is north of the border, where the map has
   * spare height).
   */
  finalePoint() {
    const v = this.view;
    const pad = CONFIG.spawn.viewMargin;
    const n = Math.min(F.maxFollowers, this.enemies.filter((e) => e.def.tier > 1 && e.state !== 'roped').length);
    const need = F.spacing * (n + 0.5);
    let best = null;
    let bestRoom = -1;
    for (let i = 0; i < F.tries; i++) {
      const p = this.spawnPoint();
      if (!p) continue;
      const u = this.outward(p);
      const roomX = u.x > 0 ? (v.maxX - pad - p.x) / u.x : u.x < 0 ? (v.minX + pad - p.x) / u.x : Infinity;
      const roomY = u.y > 0 ? (v.maxY - pad - p.y) / u.y : u.y < 0 ? (v.minY + pad - p.y) / u.y : Infinity;
      const room = Math.min(roomX, roomY, need);
      if (room > bestRoom) { bestRoom = room; best = p; }
    }
    return best;
  }

  /** The trail starts as a straight line out behind her hole: that is where the line forms. */
  seedTrail(p) {
    const u = this.outward(p);
    const v = this.view;
    const pad = CONFIG.spawn.viewMargin;
    this.trail = [];
    for (let k = this.trailKeep(); k >= 0; k--) {
      this.trail.push({
        x: clamp(p.x + u.x * k * F.trailStep, v.minX + pad, v.maxX - pad), // at the screen edge the line closes up
        y: clamp(p.y + u.y * k * F.trailStep, v.minY + pad, v.maxY - pad),
      });
    }
  }

  /** Trail points kept: enough to cover the whole line (points are `trailStep` apart). */
  trailKeep() { return Math.ceil((F.spacing * (F.maxFollowers + 1)) / F.trailStep) + 2; }

  /**
   * Hasina's finale walk: a parade along the border in one direction, so the
   * line trails behind her instead of folding up. Where the land ends (the
   * sea) or the way is blocked, the procession turns around.
   */
  paradeWaypoint(e) {
    if (!e.dir) e.dir = Math.random() < 0.5 ? 1 : -1;
    // called again without having moved = the way ahead is blocked
    const stuck = e.paradeAt && Math.hypot(e.x - e.paradeAt.x, e.y - e.paradeAt.y) < 0.03;
    e.stuckN = stuck ? (e.stuckN || 0) + 1 : 0;
    if (e.stuckN >= 3) { e.dir = -e.dir; e.stuckN = 0; }
    e.paradeAt = { x: e.x, y: e.y };
    const a0 = Math.atan2(e.y - DHAKA[1], e.x - DHAKA[0]);
    const ahead = (dir) => {
      let best = null;
      let bestA = 0.05; // rad: it has to be a real step along the border
      for (let i = 0; i < F.paradeTries; i++) {
        const p = this.lurkPoint(e, L.waypointMaxDist);
        if (!p) continue;
        const raw = (Math.atan2(p.y - DHAKA[1], p.x - DHAKA[0]) - a0) * dir;
        const da = Math.atan2(Math.sin(raw), Math.cos(raw)); // wrapped to ±π
        if (da > bestA) { bestA = da; best = p; }
      }
      return best;
    };
    let p = ahead(e.dir);
    if (!p) { e.dir = -e.dir; p = ahead(e.dir); }
    if (p) { e.wx = p.x; e.wy = p.y; }
    e.turnT = F.paradeLeg;
  }

  /** Slots stay dense: renumber whenever a follower leaves the line. */
  reslot() {
    this.enemies
      .filter((e) => e.slot != null)
      .sort((a, b) => a.slot - b.slot)
      .forEach((e, i) => { e.slot = i; });
  }

  /** One step of a follower: dash to, then keep, its spot on the trail behind Hasina. */
  updateFollower(e, dt) {
    const main = this.enemies.find((m) => m.def.tier === 1) || this.finaleAt; // her hole until she is out
    if (!main) return;
    const back = F.spacing * ((e.slot ?? 0) + 1);
    const tp = this.trailTarget(main, back) || this.behindMain(main, back);
    if (e.join) { // the dash into the line: eased, always `joinTime` long, however far away it was
      e.join.t += dt;
      const k = easeOutCubic(clamp(e.join.t / F.joinTime, 0, 1));
      if (Math.abs(tp.x - e.join.x) > 0.01) e.facing = tp.x < e.join.x ? -1 : 1;
      e.x = e.join.x + (tp.x - e.join.x) * k;
      e.y = e.join.y + (tp.y - e.join.y) * k;
      if (k >= 1) { e.join = null; e.hop = 1; }
      return;
    }
    const dx = tp.x - e.x, dy = tp.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) return;
    const step = Math.min(F.followSpeed * dt, d); // never overshoot the spot
    e.x += (dx / d) * step;
    e.y += (dy / d) * step;
    if (Math.abs(dx) > 0.01) e.facing = dx < 0 ? -1 : 1;
  }

  /** The trail point `back` map units behind `main`, or null while the trail is that short. */
  trailTarget(main, back) {
    let px = main.x, py = main.y, left = back;
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const q = this.trail[i];
      const d = Math.hypot(q.x - px, q.y - py);
      if (d >= left) {
        const k = left / (d || 1);
        return { x: px + (q.x - px) * k, y: py + (q.y - py) * k };
      }
      left -= d;
      px = q.x; py = q.y;
    }
    return null;
  }

  /** Straight behind her on the Dhaka→Hasina line, so the line queues outward. */
  behindMain(main, back) {
    const dx = main.x - DHAKA[0], dy = main.y - DHAKA[1];
    const d = Math.hypot(dx, dy) || 1;
    return { x: main.x + (dx / d) * back, y: main.y + (dy / d) * back };
  }

  /** Remember where she walked: one point per `trailStep` of movement, newest last. */
  recordTrail(main) {
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(main.x - last.x, main.y - last.y) >= F.trailStep) {
      this.trail.push({ x: main.x, y: main.y });
    }
    const keep = this.trailKeep();
    while (this.trail.length > keep) this.trail.shift();
  }

  /** The line disperses (she left or was caught): normal play resumes by itself. */
  endFinale(msg = null) {
    for (const e of [...this.enemies]) {
      if (e.slot == null) continue;
      this.haulAway(e);
      this.enemies.splice(this.enemies.indexOf(e), 1);
    }
    this.finale = false;
    this.finaleAt = null;
    this.trail = [];
    if (msg) this.hooks.onBanner?.(msg);
  }

  // ---------------------------------------------------------------- hero
  /** The chase target's position: the crook itself while it lives, else null. */
  heroTargetPos() {
    const t = this.chaseTarget;
    if (!t) return null;
    return t.def ? (this.enemies.includes(t) ? t : null) : t;
  }

  reverse() {
    if (this.mode === 'playing') this.heroDir *= -1;
  }

  updateHero(dt) {
    if (this.rope) return; // stands still while the rope is out

    if (this.heroState === 'orbit') {
      this.heroA += this.heroDir * ((Math.PI * 2) / L.orbitLapTime) * dt;
      const nx = DHAKA[0] + Math.cos(this.heroA) * L.orbitRadius;
      const ny = DHAKA[1] + Math.sin(this.heroA) * L.orbitRadius;
      if (Math.abs(nx - this.hx) > 1e-4) this.heroFacing = nx < this.hx ? -1 : 1;
      this.hx = nx;
      this.hy = ny;
      return;
    }

    if (this.heroState === 'chase') {
      const p = this.heroTargetPos();
      if (!p) { this.heroState = 'return'; return; } // the target is gone
      const d = Math.hypot(p.x - this.hx, p.y - this.hy);
      if (d <= L.ropeRange * 0.95) { this.throwRope(p); return; } // in reach: stop and throw
      this.heroRun(dt, p, d);
      return;
    }

    // return: run to the nearest orbit point, then rejoin the circle
    const a = Math.atan2(this.hy - DHAKA[1], this.hx - DHAKA[0]);
    const p = { x: DHAKA[0] + Math.cos(a) * L.orbitRadius, y: DHAKA[1] + Math.sin(a) * L.orbitRadius };
    const d = Math.hypot(p.x - this.hx, p.y - this.hy);
    if (d <= L.heroRunSpeed * dt) {
      this.hx = p.x;
      this.hy = p.y;
      this.heroA = a;
      this.heroState = 'orbit';
      return;
    }
    this.heroRun(dt, p, d);
  }

  /** Move the hero one step toward `p` (distance `d`), kicking up dust. */
  heroRun(dt, p, d) {
    const step = L.heroRunSpeed * dt;
    const nx = this.hx + ((p.x - this.hx) / d) * step;
    const ny = this.hy + ((p.y - this.hy) / d) * step;
    if (Math.abs(nx - this.hx) > 1e-4) this.heroFacing = nx < this.hx ? -1 : 1;
    this.hx = nx;
    this.hy = ny;
    this.dustT -= dt;
    if (this.dustT <= 0) {
      this.dustT = FX.dustEvery;
      this.burst(this.hx, this.hy, 'rgba(178,170,150,0.7)', 1);
    }
  }

  // ---------------------------------------------------------------- rope
  strength(e) {
    return Math.pow(Math.max(1, e.hp), L.strengthExp) * (e.def.tier === 1 ? L.mainPullMul : 1);
  }

  /** Throw at a crook object (homing) or a fixed map point. */
  throwRope(target) {
    this.rope = {
      phase: 'out', x: this.hx, y: this.hy, tx: target.x, ty: target.y,
      target: target.def ? target : null,
    };
    if (Math.abs(target.x - this.hx) > 1e-4) this.heroFacing = target.x < this.hx ? -1 : 1;
    this.stats.taps++; this.waveStats.taps++;
    play('throw');
  }

  /** The loop lands: rope the nearest catchable character inside it. */
  landLoop() {
    const r = this.rope;
    const R = L.loopRadius * this.mods.tapRadius;
    let best = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (e.state === 'roped' || e.state === 'follow' || e.state === 'hold' || this.stealthAlpha(e) < 0.5) continue;
      const d = Math.hypot(e.x - r.tx, e.y - r.ty);
      if (d < R + e.r * 0.5 && d < bestD) { best = e; bestD = d; }
    }
    if (best?.def.dash && Math.random() < L.dodgeChance) { // dodger hops out of the loop
      const dx = best.x - r.tx, dy = best.y - r.ty;
      const d = Math.hypot(dx, dy) || 1;
      for (const sgn of [1, -1]) {
        const x = best.x + (dx / d) * L.dodgeDist * sgn, y = best.y + (dy / d) * L.dodgeDist * sgn;
        if (this.lurkOK(x, y)) { best.x = x; best.y = y; break; }
      }
      best.hop = 1;
      this.floater(this.sx(best.x), this.sy(best.y) - 24, tr('lDodged'), '#ffb4b4', 0.8, true);
      best = null;
    }
    if (!best) {
      if (this.combo > 0) this.floater(this.sx(r.tx), this.sy(r.ty), tr('comboLost'), '#ff8a8a', 0.6, true);
      this.combo = 0;
      sfx.miss();
      this.ripple(this.sx(r.tx), this.sy(r.ty));
      r.phase = 'back';
      return;
    }
    this.stats.hits++; this.waveStats.hits++;
    best.state = 'roped';
    if (this.isEmerging(best)) this.emergeOut(best); // the rope yanks it out of the hole
    best.pose = 'kicked';
    best.near = Infinity;
    best.hitFlash = CONFIG.combat.hitFlashTime;
    Object.assign(r, { phase: 'reel', target: best, cx: best.x, cy: best.y, auto: best.hp <= 1, tug: L.reelStart, autoT: 0, cinch: 0, twang: 0.6, yank: 1, pulls: 0, idle: 0 });
    if (this.finale && best.def.tier === 1) this.ropeHolders(r); // the line grabs on behind her
    play('cinch');
    this.burst(best.x, best.y, '#c9a26b', 10);
    this.quip(best); // "Not again!" as the loop lands (CONFIG.fun)
  }

  updateRope(dt) {
    const r = this.rope;
    if (!r) return;
    r.age = (r.age || 0) + dt; // s since the throw (drawing only: paces the throw strip)
    const step = L.ropeSpeed * dt;
    if (r.phase === 'out') {
      // a homing loop follows the tapped crook (its last spot once it is gone)
      if (L.homing && r.target && this.enemies.includes(r.target)) {
        r.tx = r.target.x;
        r.ty = r.target.y;
      }
      const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy);
      if (d <= step) { r.x = r.tx; r.y = r.ty; this.landLoop(); } else { r.x += (dx / d) * step; r.y += (dy / d) * step; }
      return;
    }
    if (r.phase === 'back') {
      const dx = this.hx - r.x, dy = this.hy - r.y, d = Math.hypot(dx, dy);
      if (d <= step) {
        this.rope = null;
        if (this.heroState !== 'orbit') this.heroState = 'return'; // back to the circle
      } else { r.x += (dx / d) * step; r.y += (dy / d) * step; }
      return;
    }
    // reel
    const e = r.target;
    if (!this.enemies.includes(e)) { r.phase = 'back'; return; }
    r.cinch += dt; // loop tightening around the crook (drawing only)
    r.twang = Math.max(0, r.twang - FX.twangDecay * dt);
    r.yank = Math.max(0, r.yank - FX.yankDecay * dt);
    let prog;
    if (r.auto) {
      r.autoT += dt;
      prog = r.autoT / L.autoReelTime;
    } else {
      if (this.freezeT <= 0) {
        // Keep pulling: once the taps stop, the crook drags the rope back much faster.
        r.idle += dt;
        const give = r.idle > L.idleBreakAfter ? L.idleBreakMul : 1;
        // The finale gang holds her back: every holder adds resistance.
        const resist = this.finale && e.def.tier === 1 ? F.baseResist + F.holdResist * this.holders() : 1;
        r.tug -= L.pullBase * this.strength(e) * give * resist * dt;
      }
      if (r.tug <= 0) { this.snap(e); return; }
      prog = (r.tug - L.reelStart) / (1 - L.reelStart);
      // Far enough along: the holders lose their grip one threshold at a time.
      if (this.finale && e.def.tier === 1) this.dropHolders(r, prog);
    }
    if ((r.auto && prog >= 1) || (!r.auto && r.tug >= 1)) { this.lockUp(e); return; }
    const f = clamp(prog, 0, 1) * 0.85; // stop just short of the hero
    e.x = r.cx + (this.hx - r.cx) * f;
    e.y = r.cy + (this.hy - r.cy) * f;
    e.facing = this.hx < e.x ? 1 : -1; // pulling away from the hero
    r.x = e.x; r.y = e.y;
    if (this.finale && e.def.tier === 1) this.lineUpHolders(e, r); // the chain holds her back
  }

  /** The rope landed on Hasina: the whole line grabs on behind her. */
  ropeHolders(r) {
    const list = this.enemies.filter((e) => e.state === 'follow');
    for (const e of list) {
      e.state = 'hold';
      e.pose = 'kicked'; // the same struggle strip a roped crook uses
      e.near = Infinity;
    }
    r.holders0 = list.length;
    r.dropped = 0;
  }

  /** Crooks currently holding her back. */
  holders() { return this.enemies.filter((e) => e.state === 'hold').length; }

  /** The chain stands behind her, away from the hero, and rocks with each pull. */
  lineUpHolders(main, r) {
    const list = this.enemies.filter((e) => e.state === 'hold');
    if (!list.length) return;
    const dx = main.x - this.hx, dy = main.y - this.hy;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d; // hero → Hasina
    const v = this.view;
    const pad = CONFIG.spawn.viewMargin;
    for (const e of list) {
      const back = F.holdSpacing * ((e.slot ?? 0) + 1) - (r.yank || 0) * FX.holderRock;
      e.join = null;
      e.x = clamp(main.x + ux * back, v.minX + pad, v.maxX - pad); // at the screen edge the chain closes up
      e.y = clamp(main.y + uy * back, v.minY + pad, v.maxY - pad);
      e.facing = this.hx < e.x ? 1 : -1; // leaning away from the hero
    }
  }

  /** The pull got far enough: the last holder in the chain lets go, one per threshold. */
  dropHolders(r, p) {
    while ((r.dropped || 0) < (r.holders0 || 0) && p >= ((r.dropped || 0) + 1) / ((r.holders0 || 0) + 1)) {
      const list = this.enemies.filter((e) => e.state === 'hold');
      if (!list.length) break; // they were removed some other way
      const e = list.reduce((a, b) => ((a.slot ?? 0) >= (b.slot ?? 0) ? a : b)); // the last in the chain
      this.enemies.splice(this.enemies.indexOf(e), 1);
      this.haulAway(e);
      this.reslot();
      r.dropped = (r.dropped || 0) + 1;
      this.score += F.dropPoints;
      this.floater(this.sx(e.x), this.sy(e.y) - 24, tr('lHolderOff', { n: F.dropPoints }), '#ffe15a', 1);
      this.burst(e.x, e.y, e.def.color, 8);
      sfx.hit();
    }
  }

  /** The rope snaps: the character dashes away from the hero, then lurks again. */
  snap(e) {
    const dx = e.x - this.hx, dy = e.y - this.hy, d = Math.hypot(dx, dy) || 1;
    Object.assign(e, {
      state: 'dash', dashT: L.breakDashTime, pose: null, near: Infinity,
      tx: e.x + (dx / d) * L.ropeRange, ty: e.y + (dy / d) * L.ropeRange,
    });
    // The broken rope costs points (never below zero).
    const lost = Math.min(this.score, Math.round(e.def.tier === 1 ? L.snapPenaltyMain : e.def.points * L.snapPenaltyMul));
    this.score -= lost;
    this.floater(this.sx(e.x), this.sy(e.y) - 24, lost ? `${tr('lSnapped')} −${fmt(lost)}` : tr('lSnapped'), '#ff8a8a', 1.15);
    this.burst((e.x + this.hx) / 2, (e.y + this.hy) / 2, FX.ropeLight, 12); // rope fibres fly where it broke
    this.shake = Math.max(this.shake, 0.2);
    navigator.vibrate?.(60);
    this.combo = 0;
    play('snap');
    // She broke free: her holders regroup behind her (the ones that fell stay gone).
    if (this.finale && e.def.tier === 1) {
      for (const h of this.enemies) {
        if (h.state !== 'hold') continue;
        h.state = 'follow';
        h.pose = null;
      }
    }
    this.rope.phase = 'back';
    this.rope.target = null;
  }

  // ---------------------------------------------------------------- lockup
  /** The tug meter is full: score the catch and fling the crook into the jail. */
  lockUp(e) {
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.rope = null;
    this.heroState = 'return';
    if (e.def.tier === 1 && this.finale) this.endFinale(); // she is caught: the gang scatters
    const oldMult = this.multiplier();
    if (this.time - this.lastCatch < this.mods.comboWindow) this.combo++; else this.combo = 1;
    this.lastCatch = this.time;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = this.multiplier();
    const isMain = e.def.tier === 1;
    const pts = (isMain ? L.mainPoints : e.def.points) * mult;
    this.score += pts;
    this.floater(this.sx(e.x), this.sy(e.y) - 24, `+${fmt(pts)}`, mult > 1 ? '#ffe15a' : '#ffffff', isMain ? 1.6 : 1);
    this.burst(e.x, e.y, e.def.color, isMain ? 40 : 14);
    playReact(e.def.clips?.defeat || e.def.sound || 'catch', this.combo, isMain);
    play(HEROES[this.hero]?.sound || 'kick');
    if (mult > oldMult) sfx.combo();
    if (isMain) { this.shake = 0.4; navigator.vibrate?.([40, 30, 40]); }
    this.cheerT = L.cheerTime;
    if (Math.random() < (isMain ? 1 : CONFIG.powerups.dropChance + this.mods.dropBonus)) {
      const p = this.insidePoint({ x: this.hx, y: this.hy }); // drops land inside BD, near the hero
      if (p) this.dropPowerup(p.x, p.y);
    }
    if (e.def.splits) { // splitters scatter into lurkers near where they were roped
      const { into, n } = e.def.splits;
      for (let i = 0; i < n; i++) {
        const p = this.lurkPoint(e, L.waypointMaxDist);
        // Splitter children come out of the roped character: no hole, no emerge.
        const kind = this.pickAllowed(into);
        if (p && kind) this.spawn(kind, p, false, false);
      }
    }
    this.yanks.push({ def: e.def, type: e.type, x0: e.x, y0: e.y, t: 0 });
  }

  /** Crooks flying into the jail; on landing they are locked up. */
  updateYanks(dt) {
    for (const y of [...this.yanks]) {
      y.t += dt;
      if (y.t < L.yankTime) continue;
      this.yanks.splice(this.yanks.indexOf(y), 1);
      this.jail.push(y.type);
      this.locked++;
      this.stats.caught++;
      this.burst(DHAKA[0], DHAKA[1], '#9aa0a6', 12); // dust as it hits the cell
      play('jail');
      this.jailShakeT = FX.jailShake;
      this.jailPopT = FX.jailPop;
      if (!this.finale && this.locked % L.levelEvery === 0) { // level up (the counter pauses during the finale)
        this.level++;
        this.wave = this.level;
        this.spawnInterval = Math.max(L.spawnEveryMin, L.spawnEvery * Math.pow(L.spawnSpeedup, this.level - 1));
        this.hooks.onBanner?.(tr('lLevelUp', { n: this.level }));
        sfx.wave();
      }
      if (y.def.tier === 1) this.win(y);
    }
  }

  win(yank = null) {
    this.won = true;
    this.score += L.winBonusPerLife * this.lives;
    this.stats.mains++;
    // Hasina always gets the last word, from inside the jail.
    if (yank?.def) this.quip({ def: yank.def, x: DHAKA[0], y: DHAKA[1] }, true);
    // gold confetti: a big many-coloured burst around the jail
    const confetti = ['#ffe15a', '#ffd700', '#fff6c9', '#ffb4b4', '#7cffb2', '#6fd3ff'];
    for (let i = 0; i < confetti.length; i++) {
      const a = (i / confetti.length) * Math.PI * 2;
      this.burst(DHAKA[0] + Math.cos(a) * L.gotInRadius, DHAKA[1] + Math.sin(a) * L.gotInRadius, confetti[i], 26);
    }
    this.hooks.onBanner?.(tr('lWinTitle'));
    play('win');
    this.mode = 'over';
    setTimeout(() => this.hooks.onGameOver?.(this.summary()), 1600);
  }

  /** Fade a character out, moving away from the map centre (reuses the flee effect). */
  haulAway(e) {
    const dx = e.x - DHAKA[0], dy = e.y - DHAKA[1], d = Math.hypot(dx, dy) || 1;
    this.fleeing.push({
      def: e.def, type: e.type, x: this.sx(e.x), y: this.sy(e.y),
      vx: (dx / d) * CONFIG.kick.fleeSpeedPx, vy: (dy / d) * CONFIG.kick.fleeSpeedPx,
      traveled: 0, spin: Math.random() * Math.PI * 2,
    });
  }

  /** Hasina overstayed her welcome: she fades away and cools down before returning. */
  mainSlip(e) {
    this.enemies.splice(this.enemies.indexOf(e), 1);
    if (this.rope?.target === e) this.rope = null;
    this.haulAway(e);
    if (this.finale) this.endFinale(tr('lFinaleGone')); // the line leaves with her
    else this.hooks.onBanner?.(tr('lMainGone'));
    this.mainCooldownT = L.mainCooldown;
    this.mainT = 0;
  }

  // ---------------------------------------------------------------- input
  onPointer(ev) {
    if (!this.active || this.mode !== 'playing') return;
    ev.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left, py = ev.clientY - rect.top;
    // power-ups first
    for (const pu of this.powerups) {
      if (Math.hypot(this.sx(pu.x) - px, this.sy(pu.y) - py) < CONFIG.input.powerupTapRadiusPx) { this.collect(pu); return; }
    }
    const r = this.rope;
    if (r?.phase === 'reel') { // reeling a tough crook: every tap pulls
      if (!r.auto) {
        r.tug += L.reelPerTap / this.strength(r.target);
        r.twang = 1; // each yank makes the taut rope vibrate
        r.yank = 1; // ...and the hero rocks back with it
        r.pulls++; // one tap = one hand-over-hand pull frame
        r.idle = 0;
        this.burst(this.hx, this.hy + 0.06, '#c9b08a', 3); // heels dig in
        this.ripple(px, py);
        play('pull');
      }
      return;
    }
    if (r) return; // the rope is still flying
    // the crook under the tap, else the tapped spot itself
    let best = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (e.state === 'follow' || e.state === 'hold') continue; // only Hasina can be targeted
      const d = Math.hypot(this.sx(e.x) - px, this.sy(e.y) - py);
      const hitR = Math.max(this.rpx(e.r) * CONFIG.input.hitRadiusMultiplier, CONFIG.input.minHitRadiusPx) * this.mods.tapRadius;
      if (d < hitR && d < bestD) { best = e; bestD = d; }
    }
    let target = best;
    if (this.finale && this.nearFollower(px, py)) {
      // a tap on the procession (or right next to it) throws at Hasina herself
      const main = this.enemies.find((e) => e.def.tier === 1);
      if (main) target = main;
    }
    if (!target) target = { x: (px - this.ox) / this.s, y: (py - this.oy) / this.s };
    if (Math.hypot(target.x - this.hx, target.y - this.hy) <= L.ropeRange) this.throwRope(target);
    else { this.chaseTarget = target; this.heroState = 'chase'; } // out of reach: run there first
  }

  /** True when the tap lands on, or right beside, a member of the line. */
  nearFollower(px, py) {
    for (const e of this.enemies) {
      if (e.state !== 'follow' && e.state !== 'hold') continue;
      const d = Math.hypot(this.sx(e.x) - px, this.sy(e.y) - py);
      const hitR = Math.max(this.rpx(e.r) * CONFIG.input.hitRadiusMultiplier, CONFIG.input.minHitRadiusPx) * this.mods.tapRadius;
      if (d < Math.max(F.assistPx, hitR)) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- update
  updateEffects(dt) {
    super.updateEffects(dt);
    this.cheerT = Math.max(0, this.cheerT - dt);
    this.jailShakeT = Math.max(0, this.jailShakeT - dt);
    this.jailPopT = Math.max(0, this.jailPopT - dt);
  }

  updatePlay(dt) {
    this.time += dt;
    this.freezeT = Math.max(0, this.freezeT - dt);
    if (this.time - this.lastCatch > this.mods.comboWindow) this.combo = 0;

    // population: keep the map filled up to the level cap (paused during the finale)
    const cap = Math.min(L.maxOnMapCap, Math.floor(L.maxOnMapBase + L.maxOnMapPerLevel * (this.level - 1)));
    this.spawnT -= dt;
    if (!this.finale && this.spawnT <= 0 && this.enemies.length + this.warnings.length < cap) {
      const type = this.pickType();
      if (type) this.warn(type);
      this.spawnT = this.spawnInterval * rand(CONFIG.waves.jitterMin, CONFIG.waves.jitterMax);
    }

    // Hasina: schedule once enough crooks are locked up, then telegraph her
    if (this.mainCooldownT > 0) this.mainCooldownT -= dt;
    if (this.mainAt !== null) {
      this.mainAt -= dt;
      if (this.mainAt <= 0) { this.mainAt = null; this.startFinale(); }
    } else if (
      this.locked >= L.mainAfterLocked && this.mainCooldownT <= 0
      && !this.enemies.some((e) => e.def.tier === 1)
      && !this.warnings.some((w) => w.type === MAIN_ID)
    ) {
      this.mainAt = rand(L.mainDelay[0], L.mainDelay[1]);
    }

    // sneak attempts, more often at higher levels (none during the finale)
    this.sneakT -= dt;
    if (this.sneakT <= 0 && !this.finale) {
      this.startSneak();
      this.sneakT = this.sneakInterval() * rand(CONFIG.waves.jitterMin, CONFIG.waves.jitterMax);
    }

    for (const w of [...this.warnings]) {
      w.t -= dt;
      if (w.t <= 0) { this.warnings.splice(this.warnings.indexOf(w), 1); this.spawn(w.type, w.p, true); }
    }

    for (const pu of this.powerups) pu.t += dt;
    this.powerups = this.powerups.filter((pu) => pu.t < pu.life);

    this.updateHero(dt);
    this.updateRope(dt);
    if (this.mode !== 'playing') return;
    this.updateYanks(dt);

    const frozen = this.freezeT > 0;
    for (const e of [...this.enemies]) {
      e.t += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.hop > 0) e.hop = Math.max(0, e.hop - dt / FX.hopFade);
      // Still climbing out of its hole: ropable, but no lurking, sneaking or
      // summoning until it is fully out.
      if (this.isEmerging(e)) {
        e.emergeT -= dt;
        if (e.emergeT <= 0) this.emergeOut(e);
        continue;
      }
      if (e.state === 'roped' || frozen) continue;

      // The finale: after a short reaction delay every crook joins her line.
      if (this.finale && e.joinT != null && e.state !== 'follow' && e.state !== 'hold') {
        e.joinT -= dt;
        if (e.joinT <= 0) this.becomeFollower(e);
      }
      if (e.state === 'follow') { this.updateFollower(e, dt); continue; }
      if (e.state === 'hold') continue; // placed by the tug of war each frame

      if (e.state === 'sneak') { // straight to Dhaka, no detours
        const spd = L.sneakSpeed + this.level * L.sneakSpeedPerLevel;
        const dx = DHAKA[0] - e.x, dy = DHAKA[1] - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * spd * dt;
        e.y += (dy / d) * spd * dt;
        if (Math.abs(dx) > 0.01) e.facing = dx < 0 ? -1 : 1;
        if (d <= L.gotInRadius) {
          this.gotIn(e);
          if (this.mode !== 'playing') return;
        }
        continue;
      }

      let spd = e.speed;
      if (e.state === 'dash') { // broken free: dash out, then lurk again
        spd *= L.breakDashMul;
        e.dashT -= dt;
        if (e.dashT <= 0) { e.state = 'lurk'; this.pickWaypoint(e); }
      } else { // lurk: fresh waypoint every few seconds (per-tier timer)
        e.turnT -= dt;
        if (e.turnT <= 0) this.pickWaypoint(e);
      }
      const tx = e.state === 'lurk' ? e.wx : e.tx;
      const ty = e.state === 'lurk' ? e.wy : e.ty;
      const dx = tx - e.x, dy = ty - e.y;
      const d = Math.hypot(dx, dy) || 1;
      let vx = (dx / d) * spd, vy = (dy / d) * spd;
      if (e.def.wobble && e.state === 'lurk') {
        const w = Math.sin(e.t * CONFIG.combat.wobbleFrequency + e.seed) * spd * CONFIG.combat.wobbleAmplitude;
        vx += (-dy / d) * w; vy += (dx / d) * w;
      }
      const nx = e.x + vx * dt, ny = e.y + vy * dt;
      if (e.state === 'lurk') {
        // reached the waypoint, or the next step would leave the lurk ground
        if (d < CONFIG.combat.phaseSwitchDistance) { this.pickWaypoint(e); continue; }
        if (this.lurkOK(e.x, e.y) && !this.lurkOK(nx, ny)) { this.pickWaypoint(e); continue; }
      }
      e.x = nx; e.y = ny;
      if (Math.abs(vx) > 0.01) e.facing = vx < 0 ? -1 : 1;

      if (e.def.summons && !this.finale) { // summoners call helpers to lurk points beside them
        e.summonT -= dt;
        if (e.summonT <= 0) {
          e.summonT = Math.max(CONFIG.spawn.summonMinInterval, e.def.summons.every - this.wave * CONFIG.spawn.summonSpeedupPerWave);
          const kinds = e.def.summons.types;
          const p = this.lurkPoint(e, CONFIG.spawn.summonSpread);
          const kind = this.pickAllowed(kinds);
          if (p && kind && this.enemies.length < L.maxOnMapCap) this.spawn(kind, p);
        }
      }
    }

    // Hasina slips away after mainStay s on the map (her timer pauses while roped
    // and while she is still climbing out of her hole)
    const main = this.enemies.find((e) => e.def.tier === 1);
    if (main && main.state !== 'roped' && !this.isEmerging(main)) {
      this.mainT += dt;
      if (this.mainT >= L.mainStay) this.mainSlip(main);
    }
    if (this.finale && main && main.state !== 'roped') this.recordTrail(main); // the line's path
  }

  // ---------------------------------------------------------------- render
  drawHint(t) {
    if (this.mode !== 'playing' || this.locked || this.rope) return;
    this.hintText(tr('lHint'), this.sx(this.hx), this.sy(this.hy) - L.heroSizePx * 0.8 - Math.abs(Math.sin(t * 6)) * 6);
  }

  /** Soft pulsing spotlight on the ground under Hasina: she is the only target now. */
  drawSpotlight(t) {
    const main = this.enemies.find((e) => e.def.tier === 1);
    if (!main) return;
    const { ctx } = this;
    const x = this.sx(main.x), y = this.sy(main.y);
    const r = F.spotlightPx * (1 + FX.spotlightPulse * Math.sin(t * 5));
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, `rgba(${FX.spotlightRgb},${FX.spotlightA})`);
    g.addColorStop(1, `rgba(${FX.spotlightRgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); // squashed: it lies on the ground
    ctx.fill();
  }

  drawBossBar() {
    const boss = this.enemies.find((e) => e.def.tier === 1);
    if (!boss || this.mode === 'menu') return;
    const r = this.rope;
    const roped = r?.target === boss;
    const fill = roped
      ? clamp(r.auto ? r.autoT / L.autoReelTime : r.tug, 0, 1)
      : clamp(1 - this.mainT / L.mainStay, 0, 1);
    const left = fmt(Math.max(0, Math.ceil(L.mainStay - this.mainT)));
    this.drawBar(fill, roped ? '#a8742f' : '#d9a400', `${boss.def.emoji} ${tr(`char.${boss.type}`)} · ${tr(roped ? 'lReeling' : 'lOnTheLoose')}${roped ? '' : ` · ${left}s`}`);
  }

  /**
   * Current hero animation frame, or null (the heroSprite still takes over).
   * Reeling plays the hand-over-hand pull loop; the rope out/back plays one
   * quick throw that settles on the pointing frame; otherwise cheer or run.
   */
  heroFrame(def) {
    if (!this.rope) return this.cheerT > 0 ? getFrame(def, 'cheer', this.time) : getFrame(def, 'run', this.time);
    const r = this.rope;
    // Tough crooks: every tap is one hand-over-hand pull. Small fry reel in on their own.
    if (r.phase === 'reel' && !r.auto) return getFrameAt(def, 'pull', ((r.pulls % 4) + 0.5) / 4);
    return r.phase === 'reel'
      ? getFrame(def, 'pull', this.time)
      : getFrameAt(def, 'throw', clamp((this.rope.age || 0) / FX.throwAnimTime, 0, 1));
  }

  heroSprite(def) {
    const want = this.rope?.phase === 'reel' ? ['pull', 'kick'] : this.rope ? ['throw', 'kick'] : this.cheerT > 0 ? ['cheer'] : ['run'];
    for (const p of want) if (hasAsset(def.sprites?.[p])) return getSprite(def, p);
    return getSprite(def, 'ready');
  }

  /** The jail at Dhaka: a stone box with prisoners behind bars and a 🔒 count. */
  drawJail() {
    const { ctx } = this;
    const w = Math.max(100, this.s * 0.85);
    const h = w * 0.7;
    const roofH = h * 0.17, baseH = h * 0.11;
    const pop = this.jailPopT / FX.jailPop; // 1 → 0 after a delivery
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const jx = this.sx(DHAKA[0]);
    const jy = this.sy(DHAKA[1]);
    if (this.jailShakeT > 0) ctx.translate(jx + rand(-FX.jailShakePx, FX.jailShakePx), jy + rand(-FX.jailShakePx, FX.jailShakePx));
    else ctx.translate(jx, jy);
    const L0 = -w / 2, T0 = -h / 2;

    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(0, h / 2 + 2, w * 0.58, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();

    // stone wall with brick courses
    const wallTop = T0 + roofH, wallH = h - roofH - baseH;
    let g = ctx.createLinearGradient(0, wallTop, 0, wallTop + wallH);
    g.addColorStop(0, '#7b808b'); g.addColorStop(1, '#4b4f59');
    ctx.fillStyle = g;
    ctx.fillRect(L0, wallTop, w, wallH);
    ctx.save();
    ctx.beginPath(); ctx.rect(L0, wallTop, w, wallH); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1;
    const rows = 6, bh = wallH / rows, bw = w / 6;
    ctx.beginPath();
    for (let i = 1; i < rows; i++) { ctx.moveTo(L0, wallTop + i * bh); ctx.lineTo(L0 + w, wallTop + i * bh); }
    for (let i = 0; i < rows; i++) {
      for (let x = L0 + (i % 2 ? bw / 2 : 0); x < L0 + w; x += bw) { ctx.moveTo(x, wallTop + i * bh); ctx.lineTo(x, wallTop + (i + 1) * bh); }
    }
    ctx.stroke();
    ctx.restore();

    // the cell window: dark inside, deeper at the top
    const wx = L0 + w * 0.09, wy = wallTop + wallH * 0.1, ww = w * 0.82, wh = wallH * 0.82;
    ctx.fillStyle = '#2b2e35'; // stone frame
    ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
    g = ctx.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#07080b'); g.addColorStop(1, '#232733');
    ctx.fillStyle = g;
    ctx.fillRect(wx, wy, ww, wh);

    // prisoners crowd the bars: one face per character (newest in front), with a ×N tag
    const seen = new Map();
    for (const type of this.jail) { seen.delete(type); seen.set(type, (seen.get(type) || 0)); }
    for (const type of this.jail) seen.set(type, seen.get(type) + 1);
    const faces = [...seen.entries()].slice(-4);
    ctx.save();
    ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
    const slot = ww / Math.max(faces.length, 3);
    const fs = Math.min(wh * 1.05, slot * 1.45);
    faces.forEach(([type, count], i) => {
      const cdef = CHARACTERS[type];
      if (!cdef) return;
      const fx = wx + ww / 2 + (i - (faces.length - 1) / 2) * slot;
      const fy = wy + wh - fs / 2 + 1 + Math.sin(this.time * 2 + i * 1.7) * 1.2; // shuffling about
      const frame = getFrame(cdef, 'jailed', this.time + i * 0.37);
      const spr = frame ? null : getSprite(cdef, 'idle');
      if (frame) ctx.drawImage(frame.img, frame.sx, 0, frame.side, frame.side, fx - fs / 2, fy - fs / 2, fs, fs);
      else if (spr) ctx.drawImage(spr, fx - fs / 2, fy - fs / 2, fs, fs);
      else {
        ctx.fillStyle = cdef.color;
        ctx.beginPath(); ctx.arc(fx, fy, fs * 0.38, 0, Math.PI * 2); ctx.fill();
        ctx.font = `${fs * 0.5}px ${EMOJI_FONT}`;
        ctx.fillText(cdef.emoji, fx, fy);
      }
      if (count > 1) {
        ctx.font = `800 ${Math.max(9, fs * 0.26)}px system-ui, sans-serif`;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(`×${fmt(count)}`, fx + fs * 0.26, wy + wh - fs * 0.16);
        ctx.fillStyle = '#ffe15a';
        ctx.fillText(`×${fmt(count)}`, fx + fs * 0.26, wy + wh - fs * 0.16);
      }
    });
    // shadow under the lintel
    g = ctx.createLinearGradient(0, wy, 0, wy + wh * 0.3);
    g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(wx, wy, ww, wh * 0.3);
    ctx.restore();

    // round steel bars with a highlight, one cross bar, rivets
    const bars = 5, barW = Math.max(3, w * 0.034);
    const steel = (x0, y0, x1, y1) => {
      const sg = ctx.createLinearGradient(x0, y0, x1, y1);
      sg.addColorStop(0, '#15171b'); sg.addColorStop(0.45, pop > 0.5 ? '#ffffff' : '#aab0ba'); sg.addColorStop(1, '#1d2026');
      return sg;
    };
    for (let i = 1; i <= bars; i++) {
      const bx = wx + (ww / (bars + 1)) * i;
      ctx.fillStyle = steel(bx - barW / 2, 0, bx + barW / 2, 0);
      ctx.fillRect(bx - barW / 2, wy - 2, barW, wh + 4);
    }
    const cy = wy + wh * 0.3;
    ctx.fillStyle = steel(0, cy - barW / 2, 0, cy + barW / 2);
    ctx.fillRect(wx - 2, cy - barW / 2, ww + 4, barW);
    ctx.fillStyle = '#0e0f12';
    for (let i = 1; i <= bars; i++) { ctx.beginPath(); ctx.arc(wx + (ww / (bars + 1)) * i, cy, barW * 0.42, 0, Math.PI * 2); ctx.fill(); }

    // brass padlock hanging from the cross bar
    const px = wx + ww * 0.5, py = cy + barW * 2.1, pw = barW * 2.6;
    ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = Math.max(1.5, barW * 0.5);
    ctx.beginPath(); ctx.arc(px, py - pw * 0.35, pw * 0.3, Math.PI, 0); ctx.stroke();
    roundRect(ctx, px - pw / 2, py - pw * 0.35, pw, pw * 0.8, 2);
    ctx.fillStyle = '#e2b23a'; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = '#7a5a12'; ctx.stroke();
    ctx.fillStyle = '#5a400c';
    ctx.beginPath(); ctx.arc(px, py + pw * 0.02, pw * 0.11, 0, Math.PI * 2); ctx.fill();

    // hazard-striped base
    const by = T0 + h - baseH;
    ctx.save();
    ctx.beginPath(); ctx.rect(L0 - 3, by, w + 6, baseH); ctx.clip();
    ctx.fillStyle = '#1b1c1f'; ctx.fillRect(L0 - 3, by, w + 6, baseH);
    ctx.fillStyle = '#f2c230';
    for (let x = L0 - baseH; x < L0 + w + 6; x += baseH * 1.6) {
      ctx.beginPath(); ctx.moveTo(x, by + baseH); ctx.lineTo(x + baseH, by); ctx.lineTo(x + baseH * 1.8, by); ctx.lineTo(x + baseH * 0.8, by + baseH); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // roof slab with battlements
    g = ctx.createLinearGradient(0, T0, 0, T0 + roofH);
    g.addColorStop(0, '#9aa0ab'); g.addColorStop(1, '#5d626d');
    ctx.fillStyle = g;
    ctx.fillRect(L0 - 4, T0, w + 8, roofH);
    const cw = (w + 8) / 9;
    for (let i = 0; i < 9; i += 2) ctx.fillRect(L0 - 4 + i * cw, T0 - roofH * 0.42, cw, roofH * 0.45);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(L0 - 4, T0 + roofH - 2, w + 8, 2);

    // sign: JAIL + the count, popping when someone is thrown in
    const label = `${tr('lJail')} ${fmt(this.locked)}`;
    ctx.save();
    ctx.translate(0, T0 + roofH * 0.42);
    const sc = 1 + 0.45 * Math.sin(pop * Math.PI);
    ctx.scale(sc, sc);
    ctx.font = `900 ${Math.max(11, roofH * 0.95)}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width + 16, th = Math.max(16, roofH * 1.25);
    roundRect(ctx, -tw / 2, -th / 2, tw, th, 4);
    ctx.fillStyle = '#16171a'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#f2c230'; ctx.stroke();
    ctx.fillStyle = pop > 0 ? '#ffffff' : '#f2c230';
    ctx.fillText(label, 0, 1);
    ctx.restore();

    ctx.restore();
  }

  // ---------------------------------------------------------------- rope drawing
  /**
   * Where the loop sits on a roped crook (screen px). It lands wide at head
   * height, then drops to the waist and cinches tight (with a little overshoot),
   * so it reads as a lasso pulled shut rather than a ring painted on top.
   */
  loopGeom(e, r) {
    const S = CONFIG.sprites;
    const rp = this.rpx(e.r), h = rp * S.heightMul;
    const x = this.sx(e.x), feetY = this.sy(e.y) + rp * S.feetOffset;
    const k = clamp((r.cinch ?? 1) / FX.cinchTime, 0, 1);
    const wide = Math.max(h * 0.4, L.loopRadius * this.mods.tapRadius * this.s * 0.7);
    const rx = wide + (h * FX.waistHalfW - wide) * easeOutBack(k);
    const y = feetY - h * (FX.waistAt + 0.4 * (1 - easeOutCubic(k)));
    const ry = rx * 0.3;
    const side = this.hx < e.x ? -1 : 1; // the knot faces the hero
    const cx = x - side * h * FX.leanShift * easeOutCubic(k); // waist is off the head line
    return { x: cx, y, rx, ry, k, top: feetY - h, kx: cx + side * rx * 0.92, ky: y + ry * 0.35, side };
  }

  /** Two-tone stroke along a path: dark rope body + a dashed twisted-strand highlight. */
  ropeStroke(path, t, w = FX.ropeW, tint = null) {
    const { ctx } = this;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = FX.ropeDark;
    ctx.lineWidth = w;
    ctx.beginPath(); path(); ctx.stroke();
    ctx.strokeStyle = FX.ropeLight;
    ctx.lineWidth = w * 0.45;
    ctx.setLineDash([w * 1.4, w * 1.1]);
    ctx.lineDashOffset = -t * 30; // strands seem to run as the rope is hauled in
    ctx.beginPath(); path(); ctx.stroke();
    if (tint) { // warning glow over the whole rope
      ctx.setLineDash([]);
      ctx.strokeStyle = tint;
      ctx.lineWidth = w * 1.25;
      ctx.beginPath(); path(); ctx.stroke();
    }
    ctx.restore();
  }

  /** The rope from the hero's hand: sagging when slack, vibrating after a yank. */
  drawRopeLine(x0, y0, x1, y1, sag, twang, t, tint = null) {
    const { ctx } = this;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len; // unit normal
    const amp = twang * FX.twangPx;
    this.ropeStroke(() => {
      const n = 18;
      for (let i = 0; i <= n; i++) {
        const s = i / n;
        const bow = sag * 4 * s * (1 - s); // gravity sag (screen-down)
        const wob = amp * Math.sin(s * Math.PI) * Math.sin(s * Math.PI * 3 - t * 45);
        const px = x0 + dx * s + nx * wob, py = y0 + dy * s + bow + ny * wob;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    }, t, FX.ropeW, tint);
  }

  /** The hero's lean-back jerk right after a tap on the rope (rotation about the feet + a step back). */
  heroPose(size) {
    const y = this.rope?.phase === 'reel' ? (this.rope.yank || 0) : 0;
    return { a: -this.heroFacing * y * FX.yankLean, dx: -this.heroFacing * y * FX.yankBackPx, pivot: size * 0.46 };
  }

  /**
   * Screen position of the hero's rope hand: the measured hand point of the frame
   * on screen (HEROES[id].hands), mirrored and moved with the same lean as the
   * sprite. Falls back to a fixed offset for stills / the emoji disc.
   */
  heroHand(def, frame, size, pose, cx, cy) {
    const anim = this.rope?.phase === 'reel' ? 'pull' : 'throw';
    const uv = frame && this.rope ? def.hands?.[anim]?.[frame.i] : null;
    const [u, v] = uv || [0.72, 0.4];
    const lx = this.heroFacing * (u - 0.5) * size, ly = (v - 0.5) * size - pose.pivot;
    const c = Math.cos(pose.a), s = Math.sin(pose.a);
    return [cx + pose.dx + lx * c - ly * s, cy + pose.pivot + lx * s + ly * c];
  }

  /** Back half (behind the body) or front half + knot of the loop around a roped crook. */
  drawLoop(g, front, t) {
    const { ctx } = this;
    // back = upper half of the ellipse (angles π..2π), front = lower half
    this.ropeStroke(() => ctx.ellipse(g.x, g.y, g.rx, g.ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2), t, FX.ropeW * (front ? 1 : 0.85));
    if (!front) return;
    // knot + a short loose tail where the rope runs off to the hero
    ctx.fillStyle = FX.ropeDark;
    ctx.beginPath(); ctx.arc(g.kx, g.ky, FX.ropeW * 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = FX.ropeLight;
    ctx.beginPath(); ctx.arc(g.kx - g.side, g.ky - 1, FX.ropeW * 0.5, 0, Math.PI * 2); ctx.fill();
    this.ropeStroke(() => { ctx.moveTo(g.kx, g.ky); ctx.quadraticCurveTo(g.kx + g.side * 2, g.ky + 6, g.kx - g.side * 3, g.ky + 11); }, t, FX.ropeW * 0.8);
  }

  /** A roped crook: loop behind, body squeezed as the loop bites, loop in front. */
  drawEnemy(e, t) {
    // The spotlight is a ground effect: drawn with the first sprite of the frame, so it sits under them all.
    if (this.finale && this.enemies[0] === e) this.drawSpotlight(t);
    const r = this.rope;
    if (r?.phase !== 'reel' || r.target !== e) { super.drawEnemy(e, t); return; }
    const { ctx } = this;
    const g = this.loopGeom(e, r);
    this.drawLoop(g, false, t);
    const bite = Math.sin(g.k * Math.PI) * FX.squeeze; // squeeze peaks mid-cinch
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.scale(1 - bite, 1 + bite * 0.5);
    ctx.translate(-g.x, -g.y);
    super.drawEnemy(e, t);
    ctx.restore();
    this.drawLoop(g, true, t);
  }

  /** Caught crooks spinning along a parabola into the jail. */
  drawYanks() {
    const { ctx } = this;
    const jx = this.sx(DHAKA[0]);
    const jy = this.sy(DHAKA[1]);
    for (const y of this.yanks) {
      const k = clamp(y.t / L.yankTime, 0, 1);
      const x = this.sx(y.x0) + (jx - this.sx(y.x0)) * k;
      const yy = this.sy(y.y0) + (jy - this.sy(y.y0)) * k - 4 * L.yankArcPx * k * (1 - k);
      const r = this.rpx(y.def.radius);
      ctx.save();
      ctx.translate(x, yy);
      ctx.rotate(y.t * FX.spinSpeed);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Struggle strip while flying through the air (own poses, no fake lean).
      const frame = getFrame(y.def, 'struggle', y.t);
      if (frame) {
        ctx.drawImage(frame.img, frame.sx, 0, frame.side, frame.side, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      } else {
        const spr = getSprite(y.def, 'kicked');
        if (spr) {
          if (!hasPose(y.def, 'kicked')) {
            // One image per character: fake the kicked pose with a backward lean + squash.
            ctx.rotate(-18 * Math.PI / 180);
            ctx.scale(1.06, 0.92);
          }
          ctx.drawImage(spr, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
        } else {
          ctx.fillStyle = y.def.color;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(0,0,0,0.5)';
          ctx.stroke();
          ctx.font = `${r * 1.25}px ${EMOJI_FONT}`;
          ctx.fillText(y.def.emoji, 0, 0);
        }
      }
      ctx.restore();
    }
  }

  drawLayer(t) {
    if (this.mode === 'menu') return;
    const { ctx } = this;
    const def = HEROES[this.hero] || HEROES[Object.keys(HEROES)[0]];
    const size = L.heroSizePx;

    // 1. the jail at Dhaka
    this.drawJail();

    // 2. the hero's orbit
    ctx.save();
    ctx.setLineDash([4, 8]);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.sx(DHAKA[0]), this.sy(DHAKA[1]), L.orbitRadius * this.s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. sneakers run a red dashed line to Dhaka
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255,60,80,0.55)';
    ctx.lineWidth = 2;
    for (const e of this.enemies) {
      if (e.state !== 'sneak') continue;
      ctx.beginPath();
      ctx.moveTo(this.sx(e.x), this.sy(e.y));
      ctx.lineTo(this.sx(DHAKA[0]), this.sy(DHAKA[1]));
      ctx.stroke();
    }
    ctx.restore();

    // 4. lockup deliveries flying into the jail
    this.drawYanks();

    const hx = this.sx(this.hx), hy = this.sy(this.hy);
    const running = !this.rope && this.mode === 'playing';
    const bob = running ? Math.abs(Math.sin(t * 12)) * 3 : 0;
    // The hero's frame is picked first: the rope must start in the hand of that exact frame.
    const frame = this.heroFrame(def);
    const sprite = frame ? null : this.heroSprite(def);
    const pose = this.heroPose(size);
    const [handX, handY] = this.heroHand(def, frame, size, pose, hx, hy - bob);

    // 5. rope + loop + tug meter (while reeling, the loop itself is drawn around
    //    the crook in drawEnemy so its back half can go behind the body)
    const r = this.rope;
    if (r) {
      let ex = this.sx(r.x), ey = this.sy(r.y);
      let tension = 0;
      if (r.phase === 'reel') {
        const g = this.loopGeom(r.target, r);
        ex = g.kx; ey = g.ky; // the rope ends at the knot on the hero's side
        tension = r.auto ? 1 : clamp(r.tug, 0, 1);
      }
      const len = Math.hypot(ex - handX, ey - handY);
      // slack while flying, nearly straight once it's pulled tight
      const sag = r.phase === 'reel' ? 3 + 9 * (1 - tension) : 10 + len * 0.08;
      // about to snap: the rope flashes red
      const fray = r.phase === 'reel' && !r.auto ? clamp(1 - r.tug / FX.frayBelow, 0, 1) : 0;
      const tint = fray > 0 ? `rgba(255,60,60,${(fray * (0.55 + 0.45 * Math.sin(t * 26))).toFixed(3)})` : null;
      this.drawRopeLine(handX, handY, ex, ey, sag, r.phase === 'reel' ? r.twang : 0, t, tint);
      if (r.phase !== 'reel') { // the open loop spinning through the air
        const loopR = L.loopRadius * this.mods.tapRadius * this.s;
        this.ropeStroke(() => ctx.ellipse(ex, ey, loopR, loopR * 0.6, r.phase === 'out' ? (t * 8) % (Math.PI * 2) : 0, 0, Math.PI * 2), t);
      }

      if (r.phase === 'reel' && !r.auto) {
        const g = this.loopGeom(r.target, r);
        const bw = 54, bh = 7, bx = g.x - bw / 2, by = g.top - 22;
        const v = clamp(r.tug, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
        ctx.fillStyle = v > 0.6 ? '#7cffb2' : v > 0.3 ? '#ffe15a' : '#ff5a5a';
        ctx.fillRect(bx, by, bw * v, bh);
        const pulse = 1 + 0.15 * Math.sin(t * 18);
        ctx.save();
        ctx.scale(pulse, pulse); // hintText clamps to the screen: give it the real position, pre-divided by the pulse
        this.hintText(tr('lTapFast'), g.x / pulse, (by - 14) / pulse, pulse);
        ctx.restore();
      }
    }

    // 6. chase: a dotted line to the target (dust puffs come from the particles)
    if (!r && this.heroState === 'chase') {
      const p = this.heroTargetPos();
      if (p) {
        ctx.save();
        ctx.setLineDash([2, 7]);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(this.sx(p.x), this.sy(p.y));
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. the hero (animation strip when present, else still poses, else emoji disc)
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(hx, hy + size * 0.42, size * 0.32, size * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(hx + pose.dx, hy - bob);
    ctx.translate(0, pose.pivot); ctx.rotate(pose.a); ctx.translate(0, -pose.pivot); // rock back about the feet
    if (frame) {
      if (this.heroFacing < 0) ctx.scale(-1, 1); // sprites face right
      ctx.drawImage(frame.img, frame.sx, 0, frame.side, frame.side, -size / 2, -size / 2, size, size);
    } else if (sprite) {
      if (this.heroFacing < 0) ctx.scale(-1, 1); // sprites face right
      // One image per hero: fake the rope poses by leaning the ready pose.
      if (r?.phase === 'reel' && !hasPose(def, 'pull')) ctx.rotate(-12 * Math.PI / 180); // leaning back
      else if (r && r.phase !== 'reel' && !hasPose(def, 'throw')) ctx.rotate(10 * Math.PI / 180); // lean into the throw
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    } else {
      const rr = size * 0.4;
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.cheerT > 0 ? '#ffe15a' : 'rgba(0,0,0,0.5)';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${rr * 1.3}px ${EMOJI_FONT}`;
      ctx.fillText(def.emoji, 0, 0);
      if (!r) { // coiled rope on the hip
        ctx.font = `${rr * 0.8}px ${EMOJI_FONT}`;
        ctx.fillText('🪢', rr * 0.9 * this.heroFacing, rr * 0.5);
      }
    }
    ctx.restore();
    // range ring while idle, so players learn the reach
    if (!r && this.mode === 'playing') {
      ctx.strokeStyle = 'rgba(201,162,107,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(hx, hy, L.ropeRange * this.s, 0, Math.PI * 2); ctx.stroke();
    }
  }
}
