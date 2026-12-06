import {
  BD, MYANMAR, INDIA, OTHER_LAND, ISLANDS, INDIA_EDGES, INDIA_LEN, DHAKA, BBOX, proj, pointInPoly, distToPoly,
} from './map.js';
import {
  CHARACTERS, POWERUPS, MAIN_ID,
} from './data/enemies.js';
import { HEROES } from './data/heroes.js';
import { BASE_MODS } from './perks.js';
import { sfx, play, playReact, playTaunt } from './audio.js';
import { t as tr, fmt } from './i18n.js';
import { CONFIG } from './config.js';
import { getSprite, getFrame, getFrameAt, hasPose, hasAnim } from './assets.js';

export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Linear blend between two CONFIG values (the Kick Rush ramps). */
const lerp = (a, b, k) => a + (b - a) * k;

// CONFIG.spawn.noGo projected to map units once.
const NO_GO = CONFIG.spawn.noGo.map((z) => {
  const [x, y] = proj(z.lon, z.lat);
  const [ex, ey] = proj(z.lon + z.rLon, z.lat - z.rLat);
  return { x, y, rx: ex - x, ry: ey - y };
});
/** True inside a no-spawn zone (CONFIG.spawn.noGo). */
export const noGo = (x, y) => NO_GO.some((z) => ((x - z.x) / z.rx) ** 2 + ((y - z.y) / z.ry) ** 2 < 1);

export function weighted(pool) {
  const total = pool.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [k, w] of pool) { if ((r -= w) <= 0) return k; }
  return pool[0][0];
}

/** Ease-out-cubic: fast rise, soft landing (climbing out of a hole). */
export const easeOutCubic = (k) => 1 - (1 - k) ** 3;
/** Ease-out-back: slight overshoot, so holes "pop" open instead of growing flat. */
export const easeOutBack = (k) => {
  const c = 1.70158;
  const p = k - 1;
  return 1 + (c + 1) * p ** 3 + c * p ** 2;
};

// Rendering-only spawn-hole values (visuals, not balance; sizes live in CONFIG.spawn).
const HOLE_FX = {
  flat: 0.38, // ellipse height = width × this
  rimPx: 3, // dirt rim thickness
  rim: '#9a6b3c', // brown dirt rim (light enough to read on the dark map)
  mainRim: '#ffd700', // Hasina gets a gold rim
  glow: 'rgba(255,215,0,0.75)', // soft gold glow around her hole
  dirt: '#a07448', // dirt speck colour
  crownPx: 18, // her 👑 bobs this far above the hole
  popS: 0.2, // s, unannounced holes (packs/summons) pop open this fast
};

export class Game {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks; // onHud, onBanner, onGameOver
    this.mode = 'menu';
    this.active = true; // only the active mode's game draws and takes input (main.js)
    this.insets = { top: CONFIG.layout.hudTop, bottom: CONFIG.layout.hudBottom };
    this.reset();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  reset() {
    if (!this.hero || !HEROES[this.hero]) this.hero = Object.keys(HEROES)[0];
    this.score = 0;
    this.wave = 0;
    this.time = 0;
    this.combo = 0; // stays 0 in Kick Rush (no combos); Catch 'Em counts with it
    this.bestCombo = 0;
    this.lastCatch = -10;
    this.shield = 0;
    this.freezeT = 0;
    this.enemies = [];
    this.particles = [];
    this.floaters = [];
    this.kicks = []; // on-screen kick animations (screen px)
    this.fleeing = []; // caught intruders running away (screen px)
    this.quips = []; // reaction speech bubbles (screen px): { text, x, y, t, life }
    this.powerups = []; // always empty in Kick Rush (no drops); Catch 'Em uses it
    this.warnings = []; // telegraphed spawns: { type, p, t }
    this.holes = []; // spawn holes in the ground: { x, y, w (px), t, phase, main }
    this.mods = { ...BASE_MODS }; // run modifiers (values in js/perks.js)
    this.lastQuipT = -10; // game time of the last new bubble (cooldown gate)
    this.spawnT = 0;
    this.shake = 0;
    this.flash = 0;
    this.breachAt = null;
    this.stats = { caught: 0, taps: 0, hits: 0, closeCalls: 0, mains: 0, leaked: 0, lost: 0 };
    this.waveStats = { taps: 0, hits: 0, leaks: 0 };
    this.mainCount = 0;
    this.recent = []; // character ids picked last (see pickFresh)
    this.lives = 0; // Kick Rush has no hearts; Catch 'Em sets its own in reset()
    this.maxLives = 0;
    this.won = false;
    this.reason = ''; // how the run ended: 'main' | 'win'
    this.leakFlash = 0;
    this.lastWarnSound = -1;
    this.lastPopSound = -1; // game time of the last "out of the hole" pop (throttle)
    // Kick Rush state (PLAN-v4): act 1 clock, who got in, Hasina's gang
    this.act = 'rush'; // 'rush' | 'gather' | 'finale'
    this.clock = CONFIG.rush.rushTime;
    this.gotIn = 0;
    this.gang = []; // types of the crooks that got in (they come back behind Hasina)
    this.followers = null; // the gang objects lined up behind Hasina (act 2 only)
  }

  // ---------------------------------------------------------------- layout
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.layout.dprCap);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    const top = this.insets.top;
    const bottom = this.insets.bottom;
    const Y = CONFIG.layout;
    const bh = BBOX.maxY - BBOX.minY;
    const mw = BBOX.maxX - BBOX.minX + Y.padX * 2;
    const mh = bh + Y.padTop + Y.padBottom;
    const availH = Math.max(100, h - top - bottom);
    this.s = Math.min(w / mw, availH / mh);
    const cx = (BBOX.minX + BBOX.maxX) / 2;
    const cy = (BBOX.minY + BBOX.maxY) / 2;
    this.ox = w / 2 - cx * this.s;
    // Spare height (portrait phones): sit a little below the middle, but keep both paddings.
    const lo = top + (bh / 2 + Y.padTop) * this.s;
    const hi = Math.max(lo, top + availH - (bh / 2 + Y.padBottom) * this.s);
    this.oy = clamp(top + availH * Y.anchorY, lo, hi) - cy * this.s;
    // visible area in map units (used to keep spawns on screen)
    this.view = {
      minX: (0 - this.ox) / this.s, maxX: (w - this.ox) / this.s,
      minY: (top - this.oy) / this.s, maxY: (h - bottom - this.oy) / this.s,
    };
    this.buildPaths();
  }

  buildPaths() {
    const mk = (poly) => {
      const p = new Path2D();
      poly.forEach(([x, y], i) => (i ? p.lineTo : p.moveTo).call(p, this.sx(x), this.sy(y)));
      p.closePath();
      return p;
    };
    const mkMulti = (rings) => {
      const p = new Path2D();
      for (const ring of rings) {
        ring.forEach(([x, y], i) => (i ? p.lineTo : p.moveTo).call(p, this.sx(x), this.sy(y)));
        p.closePath();
      }
      return p;
    };
    this.bdPath = mk(BD);
    this.indiaPath = mkMulti(INDIA);
    this.otherPath = mkMulti(OTHER_LAND);
    this.myPath = mk(MYANMAR);
    this.islandsPath = mkMulti(ISLANDS);
    this.indiaBorder = new Path2D();
    for (const e of INDIA_EDGES) {
      this.indiaBorder.moveTo(this.sx(e.a[0]), this.sy(e.a[1]));
      this.indiaBorder.lineTo(this.sx(e.b[0]), this.sy(e.b[1]));
    }
  }

  sx(x) { return this.ox + x * this.s; }
  sy(y) { return this.oy + y * this.s; }
  rpx(r) { return Math.max(r * this.s, CONFIG.layout.minRadiusPx); }

  // ---------------------------------------------------------------- flow
  start(heroId) {
    if (heroId && HEROES[heroId]) this.hero = heroId;
    this.reset();
    this.mode = 'playing';
    this.nextWave();
  }

  pause() { if (this.mode === 'playing') this.mode = 'paused'; }
  resume() { if (this.mode === 'paused') { this.mode = 'playing'; this.last = performance.now(); } }

  /**
   * Starts the run (Game.start() calls this): act 1, the 45 s rush. No waves,
   * no breaks, no queue — the clock and the spawn ramp drive everything.
   */
  nextWave() {
    const R = CONFIG.rush;
    this.act = 'rush';
    this.clock = R.rushTime;
    this.wave = 1;
    this.waveStats = { taps: 0, hits: 0, leaks: 0 };
    this.spawnT = CONFIG.waves.firstSpawnDelay;
    this.hooks.onBanner?.(tr('kStart'), tr('kStartSub', { n: R.rushTime }));
    sfx.wave();
  }

  /** How many of this character are on the map or about to climb out. */
  countOf(type) {
    let n = 0;
    for (const e of this.enemies) if (e.type === type) n++;
    for (const w of this.warnings) if (w.type === type) n++;
    return n;
  }

  /** True when one more of this character may appear (CONFIG.spawn.maxSameType; Hasina is unique anyway). */
  roomFor(type) {
    return CHARACTERS[type]?.tier === 1 || this.countOf(type) < CONFIG.spawn.maxSameType;
  }

  /**
   * `type` if there is room for it, else another character from the current pool
   * that still has room (so a wave keeps its size), else null (nothing may spawn now).
   */
  allowedType(type, pool = this.wavePool(this.wave)) {
    if (this.roomFor(type)) return type;
    const open = pool.filter(([k]) => this.roomFor(k));
    return open.length ? this.pickFresh(open) : null;
  }

  /**
   * A weighted pick that avoids the characters picked most recently (CONFIG.spawn.noRepeat),
   * so the line-up keeps changing instead of the same face coming over and over.
   */
  pickFresh(pool) {
    const keep = Math.min(CONFIG.spawn.noRepeat, pool.length - 1);
    const recent = this.recent.slice(this.recent.length - keep);
    const fresh = pool.filter(([k]) => !recent.includes(k));
    const type = weighted(fresh.length ? fresh : pool);
    this.recent.push(type);
    if (this.recent.length > CONFIG.spawn.noRepeat) this.recent.shift();
    return type;
  }

  /** A random entry of `kinds` that still has room, or null. */
  pickAllowed(kinds) {
    const open = kinds.filter((k) => this.roomFor(k));
    return open.length ? open[Math.floor(Math.random() * open.length)] : null;
  }

  /** [id, weight] pairs of the tier 2/3 characters unlocked by wave n (CONFIG.waves). */
  wavePool(n) {
    const w = CONFIG.waves;
    return Object.entries(CHARACTERS)
      .filter(([, c]) => c.tier > 1 && n >= (c.unlock ?? 1))
      .map(([k, c]) => [k, w.poolBackbone[k] ?? (c.tier === 3 ? w.poolTier3Base + n * w.poolTier3PerWave : w.poolTier2Base + n * w.poolTier2PerWave)]);
  }

  /** 0..1, how much of the act-1 clock is spent (the spawn and speed ramps read this). */
  rushK() {
    return clamp(1 - this.clock / CONFIG.rush.rushTime, 0, 1);
  }

  /** One act-1 spawn tick: telegraph a fresh crook (room permitting). */
  rushWarn() {
    const pool = this.wavePool(1).filter(([id]) => this.roomFor(id));
    if (pool.length) this.warn(this.pickFresh(pool));
  }

  /** 0..1, how much of the combo window is left (for the HUD timer). */
  comboLeft() {
    if (this.combo < 2) return 0;
    return clamp(1 - (this.time - this.lastCatch) / this.mods.comboWindow, 0, 1);
  }

  // ---------------------------------------------------------------- spawning
  /** A random spawn point `d` (map units) outside the border; `dMin`/`dMax` default to CONFIG.spawn. */
  spawnPoint(dMin = CONFIG.spawn.min, dMax = CONFIG.spawn.max) {
    const v = this.view;
    const m = CONFIG.spawn.viewMargin;
    for (let tries = 0; tries < CONFIG.spawn.tries; tries++) {
      let r = Math.random() * INDIA_LEN;
      let edge = INDIA_EDGES[0];
      for (const e of INDIA_EDGES) { if ((r -= e.len) <= 0) { edge = e; break; } }
      const t = Math.random();
      const px = edge.a[0] + (edge.b[0] - edge.a[0]) * t;
      const py = edge.a[1] + (edge.b[1] - edge.a[1]) * t;
      let nx = -(edge.b[1] - edge.a[1]) / edge.len;
      let ny = (edge.b[0] - edge.a[0]) / edge.len;
      if (pointInPoly(BD, px + nx * CONFIG.spawn.normalProbe, py + ny * CONFIG.spawn.normalProbe)) { nx = -nx; ny = -ny; }
      const d = rand(dMin, dMax);
      const x = clamp(px + nx * d, v.minX + m, v.maxX - m);
      const y = clamp(py + ny * d, v.minY + m, v.maxY - m);
      if (pointInPoly(BD, x, y) || noGo(x, y)) continue;
      if (!INDIA.some((ring) => pointInPoly(ring, x, y))) continue;
      if (distToPoly(BD, x, y) < CONFIG.spawn.minBorderDist) continue;
      return { x, y, tx: px - nx * CONFIG.spawn.targetInset, ty: py - ny * CONFIG.spawn.targetInset };
    }
    return null;
  }

  /**
   * Open a hole at a spawn point (picked now unless `p` is given); the intruder
   * climbs out later. Returns false when there is no valid point.
   */
  warn(type, p = this.spawnPoint()) {
    if (!p) return false;
    const w = { type, p, t: CONFIG.spawn.warnTime };
    // The hole opens (pops) while the warning counts down — it replaced the old ring.
    w.hole = this.addHole(p.x, p.y, CHARACTERS[type], 'open');
    this.warnings.push(w);
    // Rate-limited spawn-warning sound (at most one per warnThrottle seconds).
    if (this.time - this.lastWarnSound >= CONFIG.waves.warnThrottle) {
      this.lastWarnSound = this.time;
      sfx.warn();
    }
    return true;
  }

  /**
   * `primary` = a telegraphed spawn at a border spawn point (gets the fairness
   * speed scaling and spawns its whole pack). Pack members pass `at` without
   * `primary`. `emerge` = climb out of a hole.
   */
  spawn(type, at = null, primary = !at, emerge = true) {
    const def = CHARACTERS[type];
    if (!this.roomFor(type)) return; // never more than maxSameType of one character
    const p = at || this.spawnPoint();
    if (!p) return;
    // On narrow screens a spawn can be clamped close to the border. Scale speed so the
    // time-to-border stays about the same as on a large screen (fair on phones).
    let fair = 1;
    if (primary) fair = clamp(Math.hypot(p.tx - p.x, p.ty - p.y) / ((CONFIG.spawn.min + CONFIG.spawn.max) / 2), CONFIG.spawn.fairnessMin, CONFIG.spawn.fairnessMax);
    const R = CONFIG.rush;
    const e = {
      type, def,
      x: p.x, y: p.y, tx: p.tx, ty: p.ty, phase: 0,
      hp: def.hp, maxHp: def.hp, r: def.radius,
      // act 1 speeds up over the rush (CONFIG.rush ramp) with the usual fair/jitter
      speed: def.speed * lerp(R.speedStart, R.speedEnd, this.rushK()) * fair * rand(CONFIG.spawn.speedJitterMin, CONFIG.spawn.speedJitterMax),
      t: 0, seed: Math.random() * 10, hitFlash: 0, hop: 0,
      home: { x: p.x, y: p.y }, facing: 1,
    };
    if (def.tier === 2) e.hp = e.maxHp = R.seniorTaps; // every senior leader takes the same kicks
    if (def.tier === 1) {
      // act 2: Hasina — her kicks and speed grow with the gang that got in.
      // Her speed is set by the length of her own walk, so the finale takes
      // the same time on every screen (holes sit closer on narrow phones).
      e.walk = this.walkToBorder(p);
      e.hp = e.maxHp = R.mainTaps + R.tapsPerGang * this.gang.length;
      e.speed = (e.walk / R.mainTime) * (1 + R.gangSpeedUp * this.gang.length);
    }
    if (emerge) this.emergeAt(e, p, def);
    this.enemies.push(e);
    if (def.tier === 1) this.spawnFollowers(e);
    // packs: spawn the rest of the group next to the first one
    if (primary && def.group > 1) {
      for (let i = 1; i < def.group; i++) {
        const a = Math.random() * Math.PI * 2;
        this.spawn(type, {
          x: p.x + Math.cos(a) * CONFIG.spawn.packSpread, y: p.y + Math.sin(a) * CONFIG.spawn.packSpread,
          tx: p.tx + rand(-CONFIG.spawn.packTargetJitter, CONFIG.spawn.packTargetJitter), ty: p.ty + rand(-CONFIG.spawn.packTargetJitter, CONFIG.spawn.packTargetJitter),
        });
      }
    }
  }

  /** The crooks who got in earlier climb out of their own holes behind Hasina. */
  spawnFollowers(main) {
    this.followers = this.gang.map((type) => {
      const def = CHARACTERS[type];
      // Plain draw objects: `plain` skips the HP bar and name tag, they are
      // never in `this.enemies` and can't be caught — a tap lands on Hasina.
      return {
        type, def, x: 0, y: 0, r: def.radius, hp: 1, maxHp: 1,
        t: 0, seed: Math.random() * 10, hitFlash: 0, hop: 0, facing: 1, plain: true,
      };
    });
    this.placeFollowers(main);
    for (const f of this.followers) this.emergeAt(f, { x: f.x, y: f.y }, f.def);
  }

  /** Unit vector from Hasina's border target back through her (the hole side). */
  behindDir(p) {
    const dx = p.x - p.tx, dy = p.y - p.ty;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }

  /**
   * The gang stands two abreast behind Hasina (CONFIG.rush.follow*), kept on
   * screen: where the view ends the back rows close up instead of walking off.
   */
  placeFollowers(m) {
    const R = CONFIG.rush;
    const u = this.behindDir(m);
    const v = this.view;
    const pad = CONFIG.spawn.viewMargin;
    this.followers.forEach((f, i) => {
      const back = R.followSpacing * (Math.floor(i / 2) + 1);
      const side = (i % 2 ? 1 : -1) * R.followSide;
      f.x = clamp(m.x + u.x * back - u.y * side, v.minX + pad, v.maxX - pad);
      f.y = clamp(m.y + u.y * back + u.x * side, v.minY + pad, v.maxY - pad);
      f.tx = m.tx; f.ty = m.ty; // so they flee back toward the hole when the run ends
      f.home = { x: f.x + u.x, y: f.y + u.y };
      f.facing = m.facing;
    });
  }

  /**
   * Map units from `p` along the straight line to its border target until the
   * path first enters Bangladesh (the border bulges: that can be well before
   * the target).
   */
  walkToBorder(p) {
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const step = CONFIG.rush.walkProbe;
    for (let s = step; s < d; s += step) {
      if (pointInPoly(BD, p.x + (dx / d) * s, p.y + (dy / d) * s)) return s;
    }
    return d;
  }

  /**
   * Where Hasina's hole opens: the candidate with the longest walk to the
   * border and the most room behind it for her gang (on a portrait phone that
   * is north of the border, where the map has spare height).
   */
  finalePoint() {
    const R = CONFIG.rush;
    const v = this.view;
    const pad = CONFIG.spawn.viewMargin;
    const need = R.followSpacing * (Math.ceil(this.gang.length / 2) + 0.5);
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < R.mainTries; i++) {
      const p = this.spawnPoint(...R.mainDist);
      if (!p) continue;
      const u = this.behindDir(p);
      // how far the line behind her can run before it leaves the screen
      const roomX = u.x > 0 ? (v.maxX - pad - p.x) / u.x : u.x < 0 ? (v.minX + pad - p.x) / u.x : Infinity;
      const roomY = u.y > 0 ? (v.maxY - pad - p.y) / u.y : u.y < 0 ? (v.minY + pad - p.y) / u.y : Infinity;
      const score = Math.min(this.walkToBorder(p), R.mainDist[1]) + Math.min(roomX, roomY, need);
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  }

  /** True while the enemy is still climbing out of its spawn hole. */
  isEmerging(e) { return e.emergeT > 0; }

  /**
   * The enemy climbs out of a hole. A telegraphed spawn reuses the hole its
   * warning opened at the same spot; packs and summons (no warning time) get
   * one that pops open right away, already in the emerge phase.
   */
  emergeAt(e, p, def) {
    let hole = this.holes.find((h) => h.phase === 'open' && !h.e && h.x === p.x && h.y === p.y);
    if (!hole) hole = this.addHole(p.x, p.y, def, 'emerge');
    hole.phase = 'emerge';
    hole.e = e;
    e.hole = hole;
    e.emergeT = CONFIG.spawn.emergeTime;
  }

  /** Open a spawn hole sized to who is coming out (CONFIG.spawn). */
  addHole(x, y, def, phase) {
    const w = Math.max(CONFIG.spawn.holeMinPx, this.rpx(def.radius) * CONFIG.spawn.holeSizeMul);
    // 10–12 jittered lumps make the dirt rim look dug rather than drawn.
    const lumps = [];
    const n = 10 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) lumps.push({ a: (i / n) * Math.PI * 2 + rand(-0.25, 0.25), d: rand(0.9, 1.12), s: rand(1.6, 3.4) });
    const hole = { x, y, w, t: 0, phase, main: def.tier === 1, lumps, seed: Math.random() * 10, e: null };
    this.holes.push(hole);
    for (let i = 0; i < 3; i++) this.dirtFlick(hole); // dirt kicks up as it opens
    return hole;
  }

  /** One brown dirt speck flicks out of the hole rim (burst()-style particle). */
  dirtFlick(h) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(50, 170);
    this.particles.push({
      x: this.sx(h.x) + Math.cos(a) * h.w * 0.25, y: this.sy(h.y) + Math.sin(a) * h.w * 0.1,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, // biased upwards, like kicked-up dirt
      life: rand(0.3, 0.7), max: 0.7, color: HOLE_FX.dirt, size: rand(2, 5),
    });
  }

  /**
   * Hole lifecycle: 'open' while telegraphed → 'emerge' while its enemy climbs
   * out → 'close' once the enemy is out (or was removed early — e.g. caught or
   * roped mid-climb). Runs from updateEffects so holes also open/close during
   * the wave break, and freezes while paused like the kicks.
   */
  updateHoles(dt) {
    for (const h of this.holes) {
      h.t += dt;
      if (h.phase === 'open') {
        // Dirt keeps flicking out of the rim while the hole opens.
        if (h.t < CONFIG.spawn.warnTime && Math.random() < 0.4) this.dirtFlick(h);
        // Its warning never matured (the run ended mid-telegraph): close up.
        if (h.t > CONFIG.spawn.warnTime + CONFIG.spawn.holeCloseTime * 2) { h.phase = 'close'; h.t = 0; }
      } else if (h.phase === 'emerge' && (!h.e || h.e.emergeT <= 0 || !(this.enemies.includes(h.e) || this.followers?.includes(h.e)))) {
        h.phase = 'close'; // enemy is out — or was caught before finishing the climb
        h.t = 0;
      }
    }
    this.holes = this.holes.filter((h) => h.phase !== 'close' || h.t < CONFIG.spawn.holeCloseTime);
  }

  /** Fully out of the hole: a little hop, brown dust, and a rate-limited pop. */
  emergeOut(e) {
    e.emergeT = 0;
    e.hop = 1;
    this.burst(e.x, e.y, HOLE_FX.dirt, 8);
    // Throttled like the warn sound, so a pack emerging together pops once.
    if (this.time - this.lastPopSound >= CONFIG.waves.warnThrottle) {
      this.lastPopSound = this.time;
      sfx.pop();
    }
  }

  // ---------------------------------------------------------------- input
  onPointer(ev) {
    if (!this.active || this.mode !== 'playing') return;
    ev.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;

    // power-ups first
    for (const pu of this.powerups) {
      if (Math.hypot(this.sx(pu.x) - px, this.sy(pu.y) - py) < CONFIG.input.powerupTapRadiusPx) {
        this.collect(pu);
        return;
      }
    }

    this.stats.taps++; this.waveStats.taps++;
    let best = null; let bestD = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(this.sx(e.x) - px, this.sy(e.y) - py);
      const hitR = Math.max(this.rpx(e.r) * CONFIG.input.hitRadiusMultiplier, CONFIG.input.minHitRadiusPx) * this.mods.tapRadius;
      if (d < hitR && d < bestD) { best = e; bestD = d; }
    }
    // A tap that hits no one but lands on a gang member counts as a tap on Hasina.
    if (!best && this.followers?.length) {
      const main = this.enemies.find((e) => e.def.tier === 1);
      if (main) {
        for (const f of this.followers) {
          const d = Math.hypot(this.sx(f.x) - px, this.sy(f.y) - py);
          const hitR = Math.max(this.rpx(f.r) * CONFIG.input.hitRadiusMultiplier, CONFIG.input.minHitRadiusPx) * this.mods.tapRadius;
          if (d < hitR && d < bestD) { best = main; bestD = d; }
        }
      }
    }
    if (!best) {
      sfx.miss();
      this.ripple(px, py);
      return;
    }
    this.stats.hits++; this.waveStats.hits++;
    this.damage(best, 1);
  }

  damage(e, amount, heroId = null) {
    // A hit knocks it fully out of the hole (knockback would leave it half-clipped).
    if (this.isEmerging(e)) this.emergeOut(e);
    e.hp -= amount;
    e.hitFlash = CONFIG.combat.hitFlashTime;
    if (e.hp > 0) {
      sfx.hit();
      if (e.def.tier === 1) {
        // Hasina: each tap shoves her back toward her hole, never past it.
        const dx = e.home.x - e.x, dy = e.home.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        const kb = Math.min(CONFIG.rush.mainKnockback * e.walk, d);
        e.x += (dx / d) * kb; e.y += (dy / d) * kb;
      } else {
        // crooks: knock back away from the border
        const dx = e.x - e.tx, dy = e.y - e.ty;
        const d = Math.hypot(dx, dy) || 1;
        const kb = CONFIG.combat.knockback * this.mods.knockback;
        e.x += (dx / d) * kb; e.y += (dy / d) * kb;
      }
      this.spawnKick(e, heroId);
      e.hop = 1; // little hop while being kicked back
      this.burst(e.x, e.y, e.def.color, 6);
      return;
    }
    this.catch(e, heroId);
  }

  catch(e, heroId = null) {
    this.spawnKick(e, heroId);
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.spawnFleeing(e);
    if (e.def.tier === 1) { this.rushWin(e); return; } // act 2 is over: she went back down her hole
    // Score is one number: crooks kicked out (CONFIG.rush).
    const pts = e.def.tier === 2 ? CONFIG.rush.seniorScore : CONFIG.rush.smallScore;
    this.score += pts;
    this.stats.caught++;
    this.floater(this.sx(e.x), this.sy(e.y) - 20, `+${fmt(pts)}`, '#ffffff', 1);
    this.burst(e.x, e.y, e.def.color, 14);
    playReact(e.def.clips?.defeat || e.def.sound || 'catch', 0, false);
    this.quip(e); // "Ouch!" — the caught one gets a word (CONFIG.fun)
  }

  // Flee direction (normalised screen vector: from border target out to spawn home)
  fleeVector(e) {
    const hx = e.home?.x ?? e.x, hy = e.home?.y ?? e.y;
    let dx = hx - e.tx, dy = hy - e.ty;
    let len = Math.hypot(dx, dy);
    if (!len || len < 1e-6) { dx = e.x - e.tx; dy = e.y - e.ty; len = Math.hypot(dx, dy); }
    if (!len) return { x: 0, y: -1 };
    return { x: dx / len, y: dy / len };
  }

  /** Hero pops up behind the intruder and kicks it; plays the hero's kick sound. */
  spawnKick(e, heroId) {
    const hero = heroId && HEROES[heroId] ? heroId : this.hero;
    const dir = this.fleeVector(e);
    const dist = this.rpx(e.r) + CONFIG.kick.heroOffsetPx;
    this.kicks.push({
      hero,
      x: this.sx(e.x) - dir.x * dist,
      y: this.sy(e.y) - dir.y * dist,
      dirX: dir.x, dirY: dir.y,
      t: 0, life: CONFIG.kick.heroShowTime,
    });
    this.burst(e.x, e.y, '#ffe15a', 8);
    play(HEROES[hero].sound || 'kick');
  }

  /** Caught intruder runs back towards India (screen px) and fades away. */
  spawnFleeing(e) {
    const dir = this.fleeVector(e);
    this.fleeing.push({
      def: e.def, type: e.type,
      x: this.sx(e.x), y: this.sy(e.y),
      vx: dir.x * CONFIG.kick.fleeSpeedPx, vy: dir.y * CONFIG.kick.fleeSpeedPx,
      traveled: 0, spin: Math.random() * Math.PI * 2,
    });
  }

  multiplier() { return Math.min(CONFIG.scoring.multiplierMax, 1 + Math.floor((this.combo - 1) / CONFIG.scoring.multiplierStep)); }

  dropPowerup(x, y) {
    const kinds = this.powerupKinds().filter((k) => k !== 'shield' || this.shield < CONFIG.powerups.maxShield);
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.powerups.push({ kind, x, y, t: 0, life: CONFIG.powerups.life });
  }

  /** Power-up kinds this mode can drop (overridden by other modes). */
  powerupKinds() { return Object.keys(POWERUPS); }

  collect(pu) {
    this.powerups.splice(this.powerups.indexOf(pu), 1);
    const def = POWERUPS[pu.kind];
    if (pu.kind === 'freeze') this.freezeT = this.mods.freezeTime;
    if (pu.kind === 'shield') this.shield = Math.min(CONFIG.powerups.maxShield, this.shield + 1);
    this.floater(this.sx(pu.x), this.sy(pu.y) - 24, tr(`pu.${pu.kind}`), def.color, 1.2);
    this.burst(pu.x, pu.y, def.color, 16);
    if (pu.kind === 'freeze') sfx.freeze();
    else if (pu.kind === 'shield') sfx.shield();
    else sfx.power();
  }

  breach(e) {
    this.enemies.splice(this.enemies.indexOf(e), 1);
    if (e.def.tier > 1) {
      // Act 1: a crook that gets in costs nothing — it comes back behind Hasina.
      this.gotIn++;
      this.stats.leaked++;
      if (this.gang.length < CONFIG.rush.gangMax) this.gang.push(e.type);
      this.leakFlash = 0.35;
      sfx.leak();
      this.floater(this.sx(e.x), this.sy(e.y) - 20, tr('leaked'), '#ff5a6a', e.def.tier === 2 ? 1.3 : 1);
      this.burst(e.x, e.y, '#ff5a6a', 12);
      return;
    }
    // Act 2: Hasina got in — the run is lost, the score is kept.
    this.gameOver('main', e);
  }

  /** The run is lost: Hasina got in. */
  gameOver(reason, e) {
    this.reason = reason;
    this.breachAt = { x: e.x, y: e.y, def: e.def, type: e.type };
    this.mode = 'over';
    this.shake = 0.8;
    sfx.over();
    navigator.vibrate?.([200, 80, 200]);
    setTimeout(() => this.hooks.onGameOver?.(this.summary()), 1100);
  }

  /** Act 1 is over: the survivors run off and Hasina is announced. */
  startGather() {
    this.act = 'gather';
    this.clock = CONFIG.rush.gatherTime;
    this.warnings = []; // pending telegraphs are dropped; their holes close by themselves
    for (const e of this.enemies) this.spawnFleeing(e); // neither scored nor "got in"
    this.enemies = [];
    this.hooks.onBanner?.(tr('kComing'), this.gang.length ? tr('kComingGang', { n: this.gang.length }) : tr('kComingSub'));
    sfx.boss();
    navigator.vibrate?.(80);
  }

  /** Act 2: Hasina's hole opens further out than the crooks' (CONFIG.rush.mainDist). */
  startFinale() {
    const p = this.finalePoint() || this.spawnPoint();
    if (!p) { this.clock = 0.2; return; } // no free spot this instant: try again in a moment
    this.act = 'finale';
    this.warn(MAIN_ID, p);
  }

  /** Hasina is kicked back into her hole: the run is won. */
  rushWin(e) {
    const R = CONFIG.rush;
    this.won = true;
    this.reason = 'win';
    this.score += R.winBonus;
    if (this.followers) {
      for (const f of this.followers) this.spawnFleeing(f);
      this.followers = null;
    }
    const confetti = ['#ffe15a', '#ffd700', '#fff6c9', '#ffb4b4', '#7cffb2', '#6fd3ff'];
    for (let i = 0; i < confetti.length; i++) {
      const a = (i / confetti.length) * Math.PI * 2;
      this.burst(DHAKA[0] + Math.cos(a) * 0.5, DHAKA[1] + Math.sin(a) * 0.5, confetti[i], 26);
    }
    this.shake = 0.5;
    this.flash = 0.3;
    this.hooks.onBanner?.(tr('kRushWin'), tr('kRushWinSub'));
    playReact(e.def.clips?.defeat || e.def.sound, 0, true);
    play('win');
    navigator.vibrate?.([60, 40, 60, 40, 120]);
    this.mode = 'over';
    setTimeout(() => this.hooks.onGameOver?.(this.summary()), 1800);
  }

  /** The gang climbs out with Hasina, then keeps its place behind her. */
  updateFollowers(dt) {
    if (!this.followers?.length) return;
    const m = this.enemies.find((e) => e.def.tier === 1);
    if (!m) return;
    for (const f of this.followers) {
      f.t += dt; // keeps the walk cycle and bobbing alive
      if (this.isEmerging(f)) { f.emergeT -= dt; if (f.emergeT <= 0) this.emergeOut(f); }
    }
    if (!this.isEmerging(m)) this.placeFollowers(m); // they stay by their holes until she walks
  }

  summary() {
    const R = CONFIG.rush;
    return {
      score: this.score, caught: this.stats.caught, gotIn: this.gotIn,
      won: this.won, reason: this.reason, hero: this.hero, mode: 'classic',
      wave: 1, mains: this.won ? 1 : this.stats.mains, // stats.mains keeps Catch 'Em's count
      stars: R.stars.filter((th) => this.score >= th).length,
      nextStar: R.stars.find((th) => this.score < th) ?? 0, // 0 = all three earned
      accuracy: this.stats.taps ? Math.round((this.stats.hits / this.stats.taps) * 100) : 0,
      intruderType: this.breachAt?.type ?? '',
    };
  }

  // ---------------------------------------------------------------- update
  update(dt) {
    this.updateEffects(dt);
    if (this.mode !== 'playing') return;
    this.updatePlay(dt);
  }

  /** Cosmetic timers, particles, kicks and fleeing intruders (all modes). */
  updateEffects(dt) {
    // A character with taunt lines (Hasina) keeps talking while she is on the map.
    const talker = this.mode === 'playing' && this.enemies.find((e) => e.def.clips?.taunt);
    if (talker) playTaunt(talker.def.clips.taunt);
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.leakFlash = Math.max(0, this.leakFlash - dt);
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 40 * dt; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);

    // Reaction bubbles age and drift up in every mode (like particles).
    for (const q of this.quips) { q.t += dt; q.y -= 20 * dt; }
    this.quips = this.quips.filter((q) => q.t < q.life);

    // Kick visuals and fleeing intruders: animate even when not playing (like
    // particles), but freeze while the pause screen is open.
    if (this.mode !== 'paused') {
      for (const k of this.kicks) k.t += dt;
      this.kicks = this.kicks.filter((k) => k.t < k.life);
      for (const f of this.fleeing) {
        f.x += f.vx * dt; f.y += f.vy * dt;
        f.traveled += Math.hypot(f.vx, f.vy) * dt;
      }
      this.fleeing = this.fleeing.filter((f) => f.traveled < CONFIG.kick.fleeDistancePx);
      // Spawn holes age here too, so they keep opening/closing during the
      // gather pause and after the run ends (pause freezes them, like the kicks).
      this.updateHoles(dt);
    }
  }

  updatePlay(dt) {
    this.time += dt;
    this.freezeT = Math.max(0, this.freezeT - dt);

    // act clock: the rush countdown, then the short gather pause
    this.clock -= dt;
    if (this.clock <= 0) {
      if (this.act === 'rush') this.startGather();
      else if (this.act === 'gather') this.startFinale();
    }

    // act 1 spawning: one telegraph (sometimes two) on a shrinking interval
    if (this.act === 'rush') {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.rushWarn();
        if (Math.random() < CONFIG.rush.doubleChance) this.rushWarn();
        this.spawnT = lerp(CONFIG.rush.spawnStart, CONFIG.rush.spawnEnd, this.rushK()) * rand(CONFIG.waves.jitterMin, CONFIG.waves.jitterMax);
      }
    }

    // telegraphed spawns become intruders
    for (const w of [...this.warnings]) {
      w.t -= dt;
      if (w.t <= 0) { this.warnings.splice(this.warnings.indexOf(w), 1); this.spawn(w.type, w.p, true); }
    }

    // power-ups expire (Catch 'Em only; the list stays empty in Kick Rush)
    for (const pu of this.powerups) pu.t += dt;
    this.powerups = this.powerups.filter((pu) => pu.t < pu.life);

    // intruders
    const frozen = this.freezeT > 0;
    for (const e of [...this.enemies]) {
      e.t += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.hop > 0) e.hop = Math.max(0, e.hop - dt / 0.25);
      // Still climbing out of the hole: tappable, but no walking or breach
      // checks until it is fully out. Hasina walks the same way — straight
      // at her border target (she never gets close enough to switch phases).
      if (this.isEmerging(e)) {
        e.emergeT -= dt;
        if (e.emergeT <= 0) this.emergeOut(e);
        continue;
      }
      if (frozen) continue;
      const tx = e.phase === 0 ? e.tx : DHAKA[0];
      const ty = e.phase === 0 ? e.ty : DHAKA[1];
      const dx = tx - e.x, dy = ty - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (e.phase === 0 && d < CONFIG.combat.phaseSwitchDistance) e.phase = 1;
      const spd = e.speed;
      let vx = (dx / d) * spd, vy = (dy / d) * spd;
      if (e.def.wobble) {
        const w = Math.sin(e.t * CONFIG.combat.wobbleFrequency + e.seed) * spd * CONFIG.combat.wobbleAmplitude;
        vx += (-dy / d) * w; vy += (dx / d) * w;
      }
      e.x += vx * dt; e.y += vy * dt;
      if (Math.abs(vx) > 0.01) e.facing = vx < 0 ? -1 : 1;
      e.near = distToPoly(BD, e.x, e.y);
      if (pointInPoly(BD, e.x, e.y)) {
        this.breach(e);
        if (this.mode !== 'playing') return;
      }
    }

    // the gang keeps its place behind Hasina
    this.updateFollowers(dt);
  }

  // ---------------------------------------------------------------- effects
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(60, 260);
      this.particles.push({
        x: this.sx(x), y: this.sy(y), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.3, 0.7), max: 0.7, color, size: rand(2, 5),
      });
    }
  }

  ripple(px, py) {
    this.particles.push({ x: px, y: py, vx: 0, vy: 0, life: 0.3, max: 0.3, color: '#ffffff', ring: true, size: 4 });
  }

  floater(x, y, text, color, scale = 1, small = false) {
    this.floaters.push({ x, y, text, color, life: 0.9, scale: small ? 0.7 : scale });
  }

  /**
   * A caught character complains in a little speech bubble just above its
   * head. Chances and timing come from CONFIG.fun; tier 1 (Hasina) uses the
   * `quipsMain` lines. `force` skips both the chance and the cooldown.
   */
  quip(e, force = false) {
    const F = CONFIG.fun;
    if (!force) {
      if (this.time - this.lastQuipT < F.quipCooldown) return;
      if (Math.random() >= (e.def.tier === 1 ? F.mainQuipChance : F.quipChance)) return;
    }
    this.lastQuipT = this.time;
    const lines = tr(e.def.tier === 1 ? 'quipsMain' : 'quips');
    if (!Array.isArray(lines) || !lines.length) return;
    const r = this.rpx(e.def.radius ?? 0.1);
    // Tail tip sits a little above the sprite's head (kept below the HUD).
    const y = Math.max(this.sy(e.y) - r * CONFIG.sprites.heightMul - 4, this.insets.top + 16);
    this.quips.push({ text: lines[Math.floor(Math.random() * lines.length)], x: this.sx(e.x), y, t: 0, life: F.quipTime });
  }

  // ---------------------------------------------------------------- render
  render() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.shake > 0) {
      const m = this.shake * 12;
      ctx.translate(rand(-m, m), rand(-m, m));
    }
    const t = performance.now() / 1000;

    // sea (full-canvas background)
    const sea = ctx.createLinearGradient(0, 0, 0, this.h);
    sea.addColorStop(0, '#12476b');
    sea.addColorStop(1, '#0a2a44');
    ctx.fillStyle = sea;
    ctx.fillRect(-20, -20, this.w + 40, this.h + 40);
    // neighbour land. Each country is simplified on its own, so shared borders leave
    // hairline gaps; stroking every shape in its own colour closes them.
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    for (const [path, color] of [[this.indiaPath, '#2b2633'], [this.otherPath, '#2f2a36'], [this.myPath, '#332d3c']]) {
      ctx.fillStyle = color; ctx.strokeStyle = color;
      ctx.fill(path); ctx.stroke(path);
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    ctx.stroke(this.indiaPath);
    ctx.stroke(this.myPath);

    // (Neighbour and sea name labels were removed 2026-12-05: the user wants a clean map.)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Bangladesh
    ctx.save();
    ctx.fillStyle = '#0f6a45';
    ctx.fill(this.bdPath);
    ctx.fill(this.islandsPath);
    ctx.clip(this.bdPath);
    ctx.fillStyle = 'rgba(218,26,52,0.82)';
    ctx.beginPath();
    ctx.arc(this.sx(DHAKA[0] - 0.15), this.sy(DHAKA[1]), this.s * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke(this.islandsPath);

    // border
    const danger = this.enemies.some((e) => e.near < CONFIG.combat.dangerDistance);
    const mainDanger = this.enemies.some((e) => e.def.tier === 1 && e.near < CONFIG.combat.dangerDistance * 2);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke(this.bdPath);
    ctx.lineWidth = 3;
    ctx.strokeStyle = danger ? `rgba(255,${80 + 60 * Math.sin(t * 12)},80,1)` : '#7cffb2';
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 12;
    ctx.stroke(this.indiaBorder);
    ctx.shadowBlur = 0;

    // Dhaka
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.sx(DHAKA[0]), this.sy(DHAKA[1]), 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `600 ${Math.max(10, this.s * 0.09)}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(tr('map.dhaka'), this.sx(DHAKA[0]), this.sy(DHAKA[1]) + Math.max(12, this.s * 0.1));

    // power-ups
    for (const pu of this.powerups) {
      const x = this.sx(pu.x), y = this.sy(pu.y);
      const fade = pu.life - pu.t < CONFIG.powerups.blinkTime ? (Math.sin(t * 20) > 0 ? 1 : 0.3) : 1;
      const r = 18 + Math.sin(t * 6) * 2;
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.strokeStyle = POWERUPS[pu.kind].color;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = `20px ${EMOJI_FONT}`;
      ctx.fillText(POWERUPS[pu.kind].emoji, x, y + 1);
      ctx.globalAlpha = 1;
    }

    // spawn holes in the ground (they replaced the dashed warning rings)
    for (const h of this.holes) this.drawHole(h, t);

    // fleeing intruders (before live enemies)
    for (const f of this.fleeing) this.drawFleeing(f, t);

    // intruders — in act 2 the gang joins the line-up behind Hasina (sorted by y)
    const drawn = this.followers?.length
      ? [...this.enemies, ...this.followers].sort((a, b) => a.y - b.y)
      : this.enemies;
    for (const e of drawn) this.drawEnemy(e, t);

    // kicks (hero pops up behind the intruder, on top)
    for (const k of this.kicks) this.drawKick(k);
    this.drawLayer(t);
    this.drawHint(t);

    // breach marker
    if (this.breachAt) {
      const x = this.sx(this.breachAt.x), y = this.sy(this.breachAt.y);
      ctx.strokeStyle = '#ff3b4f';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const r = ((t * 60 + i * 25) % 75) + 10;
        ctx.globalAlpha = 1 - r / 85;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.font = `28px ${EMOJI_FONT}`;
      ctx.fillText(this.breachAt.def.emoji, x, y);
    }

    // particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.ring) {
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4 + (1 - p.life / p.max) * 20, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;

    // floating text
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = `800 ${16 * f.scale}px system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      const half = ctx.measureText(f.text).width / 2 + 6;
      const fx = clamp(f.x, half, Math.max(half, this.w - half)); // whole text on screen, also at the edges
      ctx.strokeText(f.text, fx, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fx, f.y);
    }
    ctx.globalAlpha = 1;

    // reaction speech bubbles (before the full-screen overlays)
    this.drawQuips();

    // overlays
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.freezeT > 0) {
      ctx.fillStyle = `rgba(111,211,255,${0.12 + 0.05 * Math.sin(t * 4)})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    if (this.leakFlash > 0) {
      ctx.fillStyle = `rgba(255,40,60,${this.leakFlash * 0.5})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    this.drawBossBar();
    if (mainDanger && this.mode === 'playing') {
      const g = ctx.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.4, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.75);
      g.addColorStop(0, 'rgba(255,0,0,0)');
      g.addColorStop(1, `rgba(255,0,40,${0.18 + 0.08 * Math.sin(t * 10)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  /** Extra mode-specific drawing on top of the characters (other modes override). */
  drawLayer() {}

  /** First-run hint over the first intruder. */
  drawHint(t) {
    if (this.mode !== 'playing' || this.stats.caught !== 0 || !this.enemies.length) return;
    const e = this.enemies[0];
    this.hintText(tr('tapHint'), this.sx(e.x), this.sy(e.y) - this.rpx(e.r) - 22 - Math.abs(Math.sin(t * 6)) * 8);
  }

  /** `scale` = the canvas scale it is drawn under (a pulsing hint), so the screen clamp stays right. */
  hintText(text, x, y, scale = 1) {
    const { ctx } = this;
    ctx.font = `800 18px system-ui, sans-serif`;
    const half = (ctx.measureText(text).width / 2) * scale + 6;
    x = clamp(x * scale, half, Math.max(half, this.w - half)) / scale; // keep the whole hint on screen
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#ffe15a';
    ctx.fillText(text, x, y);
  }

  /**
   * Reaction speech bubbles: a white rounded bubble with a small tail
   * pointing down at the speaker. Pops in over 0.1 s, fades out over the
   * last 0.25 s of its life.
   */
  drawQuips() {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px system-ui, sans-serif';
    for (const q of this.quips) {
      const grow = Math.min(1, q.t / 0.1);
      const fade = clamp((q.life - q.t) / 0.25, 0, 1);
      const scale = 0.6 + 0.4 * grow;
      const bw = ctx.measureText(q.text).width + 16;
      const bh = 24;
      const x = clamp(q.x, bw / 2 + 4, this.w - bw / 2 - 4); // keep it on screen
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(x, q.y); // (x, y) = tip of the tail, under the bubble
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(-bw / 2 + 7, -bh);
      ctx.arcTo(bw / 2, -bh, bw / 2, 0, 7);
      ctx.arcTo(bw / 2, 0, -bw / 2, 0, 7);
      ctx.arcTo(-bw / 2, 0, -bw / 2, -bh, 7);
      ctx.arcTo(-bw / 2, -bh, bw / 2, -bh, 7);
      ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath(); // tail
      ctx.moveTo(-5, -2);
      ctx.lineTo(5, -2);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c1f24';
      ctx.fillText(q.text, 0, -bh / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * A spawn hole in the ground: a dark ellipse with a dirt rim that pops open
   * (ease-out-back) while the spawn is telegraphed, stays open while its enemy
   * climbs out, then shrinks shut and fades. Hasina's hole gets a gold rim, a
   * soft glow and her 👑 bobbing above it, so the old ring's "she's coming"
   * cue lives on. Holes are pure decoration — they never block taps.
   */
  drawHole(h, t) {
    const { ctx } = this;
    const S = CONFIG.spawn;
    const x = this.sx(h.x), y = this.sy(h.y);
    // How wide open the ellipse is right now (eased 0..1).
    let k;
    if (h.phase === 'open') k = easeOutBack(clamp(h.t / S.warnTime, 0, 1));
    else if (h.phase === 'emerge') k = easeOutBack(clamp(h.t / HOLE_FX.popS, 0, 1)); // unannounced holes pop straight open
    else k = 1 - clamp(h.t / S.holeCloseTime, 0, 1); // closing: shrink back to nothing
    const w = h.w * Math.max(0, k);
    if (w < 2) return;
    const hh = w * HOLE_FX.flat;
    const fade = h.phase === 'close' ? Math.max(0, 1 - h.t / S.holeCloseTime) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    const rim = h.main ? HOLE_FX.mainRim : HOLE_FX.rim;
    if (h.main) { // soft gold glow so her hole stands out from the dirt ones
      ctx.shadowColor = HOLE_FX.glow;
      ctx.shadowBlur = 16;
    }
    // dark inside: radial gradient squeezed into the ellipse by the y scale
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, HOLE_FX.flat);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    g.addColorStop(0, '#050505');
    g.addColorStop(1, '#1d140c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // dirt rim + the irregular lumps picked when the hole opened
    ctx.strokeStyle = rim;
    ctx.lineWidth = HOLE_FX.rimPx;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, hh / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = rim;
    for (const l of h.lumps) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(l.a) * (w / 2) * l.d, y + Math.sin(l.a) * (hh / 2) * l.d, l.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (h.main) { // her crown bobs above the hole: "she's coming"
      ctx.font = `20px ${EMOJI_FONT}`;
      ctx.fillText('👑', x, y - HOLE_FX.crownPx - Math.sin(t * 5 + h.seed) * 3);
    }
    ctx.restore();
  }

  /** Hasina's HP bar under the HUD while she is on the map (act 2). */
  drawBossBar() {
    const boss = this.enemies.find((e) => e.def.tier === 1);
    if (!boss || this.mode === 'menu') return;
    this.drawBar(boss.hp / boss.maxHp, '#d9a400', tr('kBossBar', { n: Math.max(0, boss.hp) }));
  }

  /** The bar under the HUD (both modes): `fill` 0–1, white label readable on the full and the empty part. */
  drawBar(fill, color, label) {
    const { ctx } = this;
    const bw = Math.min(360, this.w - 40), bh = 18;
    const x = (this.w - bw) / 2, y = this.insets.top + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(x - 2, y - 2, bw + 4, bh + 4);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, bw * clamp(fill, 0, 1), bh);
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(label, this.w / 2, y + bh / 2 + 1);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, this.w / 2, y + bh / 2 + 1);
  }

  drawEnemy(e, t) {
    const { ctx } = this;
    const x = this.sx(e.x), y = this.sy(e.y) - (e.hop > 0 ? Math.sin((1 - e.hop) * Math.PI) * CONFIG.kick.fleeHopPx * 0.5 : 0);
    const r = this.rpx(e.r);
    const emerging = this.isEmerging(e);
    if (emerging) {
      // Rising out of the hole: nothing below the hole's centre line is drawn,
      // so the body looks like it comes up out of the ground.
      ctx.save();
      const line = this.sy(e.hole?.y ?? e.y);
      const big = 1e5; // generous: keeps everything above the hole line visible
      ctx.beginPath();
      ctx.rect(-big, -big, 2 * big, big + line);
      ctx.clip();
    }
    ctx.globalAlpha = 1;

    if (e.near < CONFIG.combat.dangerDistance) {
      ctx.strokeStyle = `rgba(255,60,80,${0.5 + 0.5 * Math.sin(t * 14)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2); ctx.stroke();
    }
    if (e.def.tier === 1) { // pulsing aura so the main target is never missed
      const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.2);
      g.addColorStop(0, `rgba(255,215,0,${0.35 + 0.15 * Math.sin(t * 6)})`);
      g.addColorStop(1, 'rgba(255,215,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // shadow — only once it stands on the ground, not while climbing out
    if (!emerging) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.9, r * 0.8, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    const bob = Math.sin(e.t * 10 + e.seed) * (this.freezeT > 0 ? 0 : 2);
    const frozen = this.freezeT > 0;
    // Frozen uses the idle pose (getSprite falls back to walk).
    const pose = e.pose ?? (frozen ? 'idle' : 'walk');
    const sprite = getSprite(e.def, pose);

    if (sprite) {
      // Full-body, feet-anchored, no coloured circle. Art faces right.
      const S = CONFIG.sprites;
      const h = r * S.heightMul;
      // Climbing out: pushed down by the still-hidden part of the body.
      const out = emerging ? easeOutCubic(1 - e.emergeT / CONFIG.spawn.emergeTime) : 1;
      // Animation strip frame, or null (missing strip / still loading) → the
      // static sprite + faked poses below. Emerge follows the climb progress,
      // roped crooks struggle, frozen holds walk frame 0, otherwise the walk
      // cycle runs (e.seed desyncs crowds walking in step).
      let frame = null;
      let emergeStrip = false; // an emerge strip rises by itself: no push-down
      if (emerging && hasAnim(e.def, 'emerge')) {
        frame = getFrameAt(e.def, 'emerge', out);
        emergeStrip = !!frame;
      } else if (pose === 'kicked') frame = getFrame(e.def, 'struggle', e.t);
      else if (frozen) frame = getFrameAt(e.def, 'walk', 0);
      else if (pose === 'walk') frame = getFrame(e.def, 'walk', e.t + e.seed);
      // Strips carry their own bounce, so drop the code bob when one is playing.
      const feetY = y + (frame ? 0 : bob) + r * S.feetOffset + (emergeStrip ? 0 : (1 - out) * h);
      ctx.save();
      ctx.translate(x, feetY);
      if ((e.facing ?? 1) < 0) ctx.scale(-1, 1);
      if (!frame) { // strips have real poses: skip the fakes
        if (pose === 'kicked' && !hasPose(e.def, 'kicked')) {
          // One image per character: fake the kicked pose with a backward lean + squash.
          ctx.rotate(-18 * Math.PI / 180);
          ctx.scale(1.06, 0.92);
        } else if (pose === 'walk') {
          ctx.rotate(Math.sin(e.t * 8 + e.seed) * 4 * Math.PI / 180); // gentle waddle
        }
      }
      if (e.hitFlash > 0 && 'filter' in ctx) ctx.filter = 'brightness(2.2)';
      if (frame) ctx.drawImage(frame.img, frame.sx, 0, frame.side, frame.side, -h / 2, -h, h, h);
      else ctx.drawImage(sprite, -h / 2, -h, h, h);
      if ('filter' in ctx) ctx.filter = 'none';
      ctx.restore();
      if (frozen) {
        ctx.fillStyle = 'rgba(160,230,255,0.45)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      // HP bar above the sprite top (once it is fully out of the hole).
      if (!emerging && !e.plain && e.maxHp > 1) {
        const bw = r * 2, bh = 5;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x - bw / 2, feetY - h - 11, bw, bh);
        ctx.fillStyle = e.hp / e.maxHp > 0.4 ? '#7cffb2' : '#ff5a5a';
        ctx.fillRect(x - bw / 2, feetY - h - 11, bw * (e.hp / e.maxHp), bh);
      }
      // Name tag below the feet (once it is fully out of the hole).
      if (!emerging && !e.plain && e.def.tier <= 2) {
        ctx.font = `700 ${Math.max(9, r * 0.45)}px system-ui, sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.fillText(tr(`char.${e.type}`).toUpperCase(), x, feetY + 10);
      }
      ctx.globalAlpha = 1;
      if (emerging) ctx.restore();
      return;
    }

    // No sprite: coloured circle + emoji, exactly as before.
    const out = emerging ? easeOutCubic(1 - e.emergeT / CONFIG.spawn.emergeTime) : 1;
    const cy = y + (1 - out) * r * 2; // pushed down by the still-hidden part
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.def.color;
    ctx.beginPath(); ctx.arc(x, cy + bob, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();
    ctx.font = `${r * 1.25}px ${EMOJI_FONT}`;
    ctx.fillText(e.def.emoji, x, cy + bob + r * 0.06);
    if (frozen) {
      ctx.fillStyle = 'rgba(160,230,255,0.45)';
      ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.fill();
    }

    // HP bar
    if (!emerging && !e.plain && e.maxHp > 1) {
      const bw = r * 2, bh = 5;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - bw / 2, y - r - 11, bw, bh);
      ctx.fillStyle = e.hp / e.maxHp > 0.4 ? '#7cffb2' : '#ff5a5a';
      ctx.fillRect(x - bw / 2, y - r - 11, bw * (e.hp / e.maxHp), bh);
    }
    // name tag
    if (!emerging && !e.plain && e.def.tier <= 2) {
      ctx.font = `700 ${Math.max(9, r * 0.45)}px system-ui, sans-serif`;
      ctx.fillStyle = '#fff';
      ctx.fillText(tr(`char.${e.type}`).toUpperCase(), x, y + r + 10);
    }
    ctx.globalAlpha = 1;
    if (emerging) ctx.restore();
  }

  /** Hero pops up behind the intruder (screen px): ready pose, then kick. */
  drawKick(k) {
    const { ctx } = this;
    const def = HEROES[k.hero] || HEROES[Object.keys(HEROES)[0]];
    const K = CONFIG.kick;
    const life = k.life;
    const t = Math.min(k.t, life);
    const alpha = t < life * 0.7 ? 1 : Math.max(0, 1 - (t - life * 0.7) / (life * 0.3));
    const pop = 0.6 + 0.4 * Math.min(1, k.t / 0.08);
    const size = K.heroSizePx * pop;
    const winding = k.t < K.windupTime;
    const kickArt = hasPose(def, 'kick');
    const fakeKick = !winding && !kickArt; // one image per hero: fake it with the ready pose
    const pose = winding || !kickArt ? 'ready' : 'kick';
    const sprite = getSprite(def, pose);
    // the kick strip follows the kick's own progress (wind-up → kick → land)
    const animFrame = hasAnim(def, 'kick') ? getFrameAt(def, 'kick', clamp(k.t / life, 0, 1)) : null;
    const cx = k.x + k.dirX * size * 0.55;
    const cy = k.y + k.dirY * size * 0.55;

    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(k.x, k.y);
    if (fakeKick) ctx.translate(k.dirX * size * 0.18, k.dirY * size * 0.18); // lunge at the intruder
    if (animFrame) {
      if (k.dirX < 0) ctx.scale(-1, 1); // sprites face right
      ctx.drawImage(animFrame.img, animFrame.sx, 0, animFrame.side, animFrame.side, -size / 2, -size / 2, size, size);
    } else if (sprite) {
      if (k.dirX < 0) ctx.scale(-1, 1); // sprites face right
      if (fakeKick) ctx.rotate(14 * Math.PI / 180); // lean into the kick
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    } else {
      const r = size / 2;
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.stroke();
      ctx.font = `${r * 1.3}px ${EMOJI_FONT}`;
      ctx.fillText(def.emoji, 0, 0);
      // foot emoji swings from behind to the front during the kick
      const p = winding ? 0 : Math.min(1, (k.t - K.windupTime) / Math.max(0.0001, life - K.windupTime));
      const off = (p * 2 - 1) * size * 0.62;
      ctx.font = `${size * 0.52}px ${EMOJI_FONT}`;
      ctx.fillText('🦶', k.dirX * off, k.dirY * off);
    }
    ctx.restore();

    // impact lines at the contact point (once the foot lands)
    if (!winding && alpha > 0) {
      const base = Math.atan2(k.dirY, k.dirX);
      ctx.strokeStyle = '#ffe15a';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const ang = base + (i - 1.5) * 0.45;
        const len = size * 0.28;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * size * 0.22, cy + Math.sin(ang) * size * 0.22);
        ctx.lineTo(cx + Math.cos(ang) * (size * 0.22 + len), cy + Math.sin(ang) * (size * 0.22 + len));
        ctx.stroke();
      }
      if (fakeKick) { // no kick art: a small bang where the foot lands
        ctx.font = `${Math.round(size * 0.5)}px ${EMOJI_FONT}`;
        ctx.fillText('💥', cx, cy);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Caught intruder running back towards India (screen px), fading away. */
  drawFleeing(f, t) {
    const { ctx } = this;
    const K = CONFIG.kick;
    const def = f.def;
    const r = this.rpx(def.radius);
    const alpha = K.fleeFade ? Math.max(0, 1 - f.traveled / K.fleeDistancePx) : 1;
    const hopT = Math.min(1, f.traveled / (K.fleeSpeedPx * 0.25));
    const hop = hopT < 1 ? Math.sin(hopT * Math.PI) * K.fleeHopPx : 0;
    const tilt = Math.sin(f.traveled * 0.05 + f.spin) * K.fleeWobbleDeg * Math.PI / 180;
    const kickedArt = hasPose(def, 'kicked');
    const sprite = getSprite(def, 'kicked');
    // Kicked strip animates the flee; its time base is seconds since the kick
    // (traveled / speed), so it holds the last frame as the crook fades out.
    const frame = hasAnim(def, 'kicked')
      ? getFrame(def, 'kicked', f.traveled / K.fleeSpeedPx) : null;

    ctx.globalAlpha = alpha;
    if (def.tier === 1) { // gold aura kept while fleeing
      const g = ctx.createRadialGradient(f.x, f.y - hop, r * 0.8, f.x, f.y - hop, r * 2.2);
      g.addColorStop(0, `rgba(255,215,0,${0.35 + 0.15 * Math.sin(t * 6)})`);
      g.addColorStop(1, 'rgba(255,215,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y - hop, r * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y - hop + r * 0.9, r * 0.8, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(f.x, f.y - hop);
    ctx.rotate(tilt);
    if (f.vx < 0) ctx.scale(-1, 1); // mirrored when moving left
    if (frame) {
      // Full-body, feet-anchored (the strip leans/poses itself).
      const S = CONFIG.sprites;
      const h = r * S.heightMul;
      ctx.drawImage(frame.img, frame.sx, 0, frame.side, frame.side, -h / 2, r * S.feetOffset - h, h, h);
    } else if (sprite) {
      // Full-body, feet-anchored, no coloured circle (kicked pose).
      const S = CONFIG.sprites;
      const h = r * S.heightMul;
      if (!kickedArt) {
        // One image per character: fake the kicked pose with a backward lean + squash.
        ctx.rotate(-18 * Math.PI / 180);
        ctx.scale(1.06, 0.92);
      }
      ctx.drawImage(sprite, -h / 2, r * S.feetOffset - h, h, h);
    } else {
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.stroke();
      ctx.font = `${r * 1.25}px ${EMOJI_FONT}`;
      ctx.fillText(def.emoji, 0, 0);
    }
    ctx.restore();

    // dust puffs behind
    ctx.font = `${r * 0.75}px ${EMOJI_FONT}`;
    ctx.fillText('💨', f.x - f.vx * 0.045, f.y - f.vy * 0.045 - hop * 0.5);
    ctx.fillText('💨', f.x - f.vx * 0.099, f.y - f.vy * 0.099 - hop * 0.4);
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- loop
  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.active) {
      this.update(dt);
      this.render();
      this.hooks.onHud?.(this);
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}
