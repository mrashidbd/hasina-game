// Share loop (PLAN-v3 phase 1): funny headlines, challenge links
// and a drawn share card (PNG) that goes through the system share sheet,
// WhatsApp/Facebook or a plain download. All card sizes scale from min(w,h).
import { CONFIG } from './config.js';
import { bust } from './version.js';
import { t, fmt } from './i18n.js';
import { getSprite } from './assets.js';
import { EMOJI_FONT } from './game.js';
import { HEROES } from './data/heroes.js';
import { CHARACTERS } from './data/enemies.js';

const CARD_FONT = '"NE Bangla", "NE Display", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const CARD_SIZES = { post: [1080, 1350], story: [1080, 1920] };
// Host + path of the canonical URL, printed at the bottom of every card.
const URL_TEXT = (() => {
  try {
    const u = new URL(CONFIG.share.url);
    return `${u.host}${u.pathname}`.replace(/\/$/, '');
  } catch { return CONFIG.share.url; }
})();

const font = (weight, size) => `${weight} ${Math.round(size)}px ${CARD_FONT}`;
const shadow = (ctx, blur) => { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = blur; ctx.shadowOffsetY = blur * 0.15; };
const unshadow = (ctx) => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };

/** The funny one-liner for a run: Kick Rush leads with the score, win or not. */
export function headline(s) {
  if (s?.mode === 'lasso') return s.won ? t('hlLassoWin') : t('hlLasso', { n: s.locked || 0 });
  return s?.won ? t('hlRushWin', { score: s.score }) : t('hlRushLose', { score: s.score });
}

/** Text for share sheets / WhatsApp / the clipboard. */
export function shareText(s) {
  return `${headline(s)} ${t('shareTail', { score: s.score })}`;
}

/** A link that challenges a friend to beat this run. */
export function challengeUrl(s) {
  // kick/ or catch/: a tiny page with that mode's link preview that forwards to the game
  return `${CONFIG.share.url}${CONFIG.share.pages[s.mode] || ''}?c=${s.score}&k=${s.mains || 0}&m=${s.mode}`;
}

export function whatsappUrl(s) {
  return `https://wa.me/?text=${encodeURIComponent(`${shareText(s)} ${challengeUrl(s)}`)}`;
}

export function facebookUrl(s) {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(challengeUrl(s))}`;
}

// ---------------------------------------------------------------- card drawing

/** Word-wrap with the current ctx font; Bangla text uses spaces, so this is enough. */
export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [' '];
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A sprite centred at (x, y), rotated `rot`, or the def's emoji on a coloured circle. */
function drawFigure(ctx, img, def, x, y, size, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (img) {
    const ar = img.naturalWidth / img.naturalHeight || 1;
    const iw = size * ar;
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = size * 0.12;
    ctx.drawImage(img, -iw / 2, -size / 2, iw, size);
  } else {
    const r = size / 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = def.color;
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = size * 0.12;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.font = `${Math.round(size * 0.55)}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(def.emoji, 0, size * 0.03);
  }
  ctx.restore();
}

/** Yellow 8-spike "impact" burst between the hero and the flying target. */
function drawStar(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffe15a';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const rr = i % 2 === 0 ? r : r * 0.42;
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** White motion lines trailing down-left from the kicked-away figure. */
function drawMotionLines(ctx, x, y, size) {
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, size * 0.05);
  for (let i = 0; i < 4; i++) {
    const len = size * (0.45 - i * 0.07);
    const ox = -size * (0.5 + i * 0.06);
    const oy = size * (0.38 - i * 0.24);
    ctx.globalAlpha = 0.85 - i * 0.16;
    ctx.beginPath();
    ctx.moveTo(x + ox, y + oy);
    ctx.lineTo(x + ox - len * 0.6, y + oy + len * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

/** Five dark vertical bars over Hasina (Rope 'Em! win): a jail cell. */
function drawJail(ctx, cx, cy, size, u) {
  const bw = size * 1.15;
  const bh = size * 1.3;
  const x0 = cx - bw / 2;
  const y0 = cy - bh / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,11,0.5)'; // dark backdrop so the bars read as a cell
  roundRect(ctx, x0, y0, bw, bh, u * 0.02);
  ctx.fill();
  ctx.fillStyle = '#122b1e';
  for (let i = 0; i < 5; i++) {
    const bx = x0 + bw * (0.13 + 0.185 * i);
    roundRect(ctx, bx - size * 0.045, y0 + u * 0.015, size * 0.09, bh - u * 0.03, size * 0.045);
    ctx.fill();
  }
  ctx.fillStyle = '#0d2218'; // top / bottom rails
  roundRect(ctx, x0 - u * 0.012, y0, bw + u * 0.024, u * 0.022, u * 0.011);
  ctx.fill();
  roundRect(ctx, x0 - u * 0.012, y0 + bh - u * 0.022, bw + u * 0.024, u * 0.022, u * 0.011);
  ctx.fill();
  ctx.restore();
}

/** Hero kicking + Hasina flying (or jailed after a Rope 'Em! win) on the flag disc. */
function drawCharacters(ctx, cx, cy, u, heroDef, lassoWin) {
  const size = u * 0.3;
  // Big soft Bangladesh-flag red disc behind the duo.
  const r = u * 0.42;
  const disc = ctx.createRadialGradient(cx, cy - u * 0.02, r * 0.3, cx, cy - u * 0.02, r);
  disc.addColorStop(0, 'rgba(244,42,65,0.92)');
  disc.addColorStop(0.75, 'rgba(244,42,65,0.85)');
  disc.addColorStop(1, 'rgba(244,42,65,0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy - u * 0.02, r, 0, Math.PI * 2);
  ctx.fill();

  const heroX = cx - u * 0.13;
  const heroY = cy + u * 0.06;
  const mainX = cx + u * 0.15;
  const mainY = cy - u * 0.07;
  const heroImg = getSprite(heroDef, 'kick'); // sprites face right: hero looks at Hasina
  const mainImg = getSprite(CHARACTERS.hasina, 'kicked');

  if (lassoWin) {
    drawFigure(ctx, mainImg, CHARACTERS.hasina, mainX, mainY, size * 0.95);
    drawJail(ctx, mainX, mainY, size, u);
  } else {
    drawMotionLines(ctx, mainX, mainY, size);
    drawFigure(ctx, mainImg, CHARACTERS.hasina, mainX, mainY, size, 25 * Math.PI / 180);
    drawStar(ctx, mainX - size * 0.32, mainY + size * 0.22, u * 0.05); // the kick lands here
  }
  // The hero leans forward into the kick (no kick pose art yet).
  drawFigure(ctx, heroImg, heroDef, heroX, heroY, size * 1.08, lassoWin ? 0 : 12 * Math.PI / 180);
}

// The game logo (icons/logo.webp). Cards fall back to the text title until it has loaded.
const LOGO = typeof Image === 'undefined' ? null : new Image();
if (LOGO) LOGO.src = bust('icons/logo.webp');
const STUDIO = typeof Image === 'undefined' ? null : new Image();
if (STUDIO) STUDIO.src = bust('icons/studio-logo.webp');
const logoReady = () => !!(LOGO && LOGO.complete && LOGO.naturalWidth);

/** Logo of height `hgt`, centred on cx with its top at `top`. */
function drawLogo(ctx, cx, top, hgt) {
  const wid = hgt * LOGO.naturalWidth / LOGO.naturalHeight;
  shadow(ctx, hgt * 0.08);
  ctx.drawImage(LOGO, cx - wid / 2, top, wid, hgt);
  unshadow(ctx);
}

// Caught Studio Bangla brand colours (the studio logo's red, deepened for backgrounds).
const BRAND = { red: '#d81818', deep: '#6a0a0c', dark: 'rgb(28,4,5)', darkA: 'rgba(28,4,5,A)' };
const studioReady = () => !!(STUDIO && STUDIO.complete && STUDIO.naturalWidth);

/** The card's text area: studio red glowing at (gx, gy), fading to near-black. */
function brandFill(ctx, x, y, bw, bh, gx, gy) {
  const r = Math.hypot(bw, bh) * 0.75;
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
  g.addColorStop(0, '#a3161a');
  g.addColorStop(0.45, BRAND.deep);
  g.addColorStop(1, BRAND.dark);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, bw, bh);
}

/** The studio logo, very big and faint, centred on (cx, cy): the card's watermark. */
function drawStudioWatermark(ctx, cx, cy, hgt, alpha = 0.16) {
  if (!studioReady()) return;
  const wid = hgt * STUDIO.naturalWidth / STUDIO.naturalHeight;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(STUDIO, cx - wid / 2, cy - hgt / 2, wid, hgt);
  ctx.restore();
}

// The logo's letters are black: like on the menu, it gets a thin white rim on dark backgrounds.
let studioRim = null;
function studioWithRim() {
  if (studioRim || !studioReady() || typeof document === 'undefined') return studioRim;
  const pad = 6, w = STUDIO.naturalWidth, h = STUDIO.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w + pad * 2; c.height = h + pad * 2;
  const x = c.getContext('2d');
  const sil = document.createElement('canvas');
  sil.width = w; sil.height = h;
  const sx = sil.getContext('2d');
  sx.drawImage(STUDIO, 0, 0);
  sx.globalCompositeOperation = 'source-in';
  sx.fillStyle = '#fff';
  sx.fillRect(0, 0, w, h);
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) x.drawImage(sil, pad + Math.cos(a) * 4, pad + Math.sin(a) * 4);
  x.drawImage(STUDIO, pad, pad);
  studioRim = c;
  return c;
}

/**
 * "Caught Studio Bangla presents": the studio logo (height `hgt`) centred on cx with its top at
 * `top`, and PRESENTS under it, as on the start screen. Returns the height used.
 */
function drawPresents(ctx, cx, top, hgt) {
  const img = studioWithRim();
  if (!img) return 0;
  const wid = hgt * img.width / img.height;
  shadow(ctx, hgt * 0.08);
  ctx.drawImage(img, cx - wid / 2, top, wid, hgt);
  unshadow(ctx);
  const size = hgt * 0.16;
  ctx.font = font(800, size);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  const label = t('presents').toUpperCase().split('').join(String.fromCharCode(8202)); // hair spaces: letter-spaced
  ctx.fillText(label, cx, top + hgt + size * 0.95);
  return hgt + size * 1.2;
}

function drawTitle(ctx, cx, baseline, size) {
  ctx.font = font(900, size);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  shadow(ctx, size * 0.25);
  ctx.fillText(t('title'), cx, baseline);
  unshadow(ctx);
}

function drawHeadLines(ctx, lines, cx, top, size) {
  ctx.font = font(800, size);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe15a';
  shadow(ctx, size * 0.3);
  let y = top;
  for (const line of lines) {
    ctx.fillText(line, cx, y + size);
    y += size * 1.3;
  }
  unshadow(ctx);
}

/** Big score + pts and the small stat line (skipped for promo). */
function drawScoreBlock(ctx, s, cx, y, f) {
  ctx.textAlign = 'left';
  const baseline = y + f.score;
  ctx.font = font(900, f.score);
  const num = fmt(s.score);
  const numW = ctx.measureText(num).width;
  ctx.font = font(700, f.small * 1.1);
  const pts = t('pts');
  const ptsW = ctx.measureText(pts).width;
  const gap = f.small * 0.5;
  const x0 = cx - (numW + gap + ptsW) / 2;
  shadow(ctx, f.score * 0.16);
  ctx.fillStyle = '#fff';
  ctx.font = font(900, f.score);
  ctx.fillText(num, x0, baseline);
  ctx.font = font(700, f.small * 1.1);
  ctx.fillText(pts, x0 + numW + gap, baseline);
  unshadow(ctx);

  const stat = s.mode === 'lasso'
    ? t('cardStatsLasso', { locked: s.locked || 0, level: s.level || 1 })
    : t('cardStatsRush', { caught: s.caught || 0, gotIn: s.gotIn || 0 });
  ctx.font = font(600, f.small);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'center';
  ctx.fillText(stat, cx, baseline + f.small * 2);
}

function drawFooter(ctx, cx, h, u) {
  const ctaSize = u * 0.036;
  const urlSize = u * 0.032;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = font(800, ctaSize);
  const yUrl = h - u * 0.045;
  ctx.fillText(t('cardCta'), cx, yUrl - urlSize * 1.5);
  ctx.globalAlpha = 0.7;
  ctx.font = font(700, urlSize);
  ctx.fillText(URL_TEXT, cx, yUrl);
  ctx.globalAlpha = 1;
}

// Painted scene per mode (Google Flow art, assets/share/): the hero kicking Hasina out, or
// Hasina roped into the jail. Cards fall back to the drawn sprites until it has loaded.
const ART_FILES = { classic: 'assets/share/kick.webp', lasso: 'assets/share/catch.webp' };
const ART = {};
if (typeof Image !== 'undefined') {
  for (const [mode, src] of Object.entries(ART_FILES)) { ART[mode] = new Image(); ART[mode].src = bust(src); }
}
const artFor = (mode) => {
  const img = ART[mode === 'lasso' ? 'lasso' : 'classic'];
  return img && img.complete && img.naturalWidth ? img : null;
};
/** Resolves once both scenes have loaded (or failed): call before drawing a card off-screen. */
export const cardArtReady = () => Promise.all([...Object.values(ART), LOGO, STUDIO].filter(Boolean).map((i) => i.decode().catch(() => {})));

/** `img` scaled to cover the box (x, y, bw, bh), anchored at `ay` (0 top … 1 bottom) vertically. */
function drawCover(ctx, img, x, y, bw, bh, ay = 0.5) {
  const sc = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
  const iw = img.naturalWidth * sc, ih = img.naturalHeight * sc;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, bw, bh); ctx.clip();
  ctx.drawImage(img, x + (bw - iw) / 2, y + (bh - ih) * ay, iw, ih);
  ctx.restore();
}

/** Vertical shade: transparent at `from`, `color` at `to` (fractions of h; from > to shades upward). */
function shade(ctx, w, h, from, to, color) {
  const g = ctx.createLinearGradient(0, h * from, 0, h * to);
  g.addColorStop(0, color.replace('A', '0'));
  g.addColorStop(1, color.replace('A', '1'));
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.min(from, to) * h, w, Math.abs(to - from) * h);
}

/** The mode's name on a pill: gold for Catch 'Em, green for Kick 'Em (the menu card colours). */
function drawModePill(ctx, mode, cx, y, size) {
  const label = (mode === 'lasso' ? t('playLasso') : t('play')).toUpperCase();
  ctx.font = font(800, size);
  const tw = ctx.measureText(label).width;
  const pw = tw + size * 1.6, ph = size * 1.7;
  const g = ctx.createLinearGradient(0, y, 0, y + ph);
  if (mode === 'lasso') { g.addColorStop(0, '#e6b866'); g.addColorStop(1, '#a8742f'); } else { g.addColorStop(0, '#22b874'); g.addColorStop(1, '#0f6a45'); }
  shadow(ctx, size * 0.5);
  ctx.fillStyle = g;
  roundRect(ctx, cx - pw / 2, y, pw, ph, ph / 2);
  ctx.fill();
  unshadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, y + ph * 0.68);
  return ph;
}

/**
 * Draw a share card. `data` is a game summary or `{ promo: true }`.
 * Portrait (1080×1350 / 1080×1920): the mode's painted scene fills the card, the logo and the
 * mode pill sit on the sky at the top, the headline and score on a dark shade at the bottom.
 * Landscape (1200×630, link previews): the scene on the left, the text on the right.
 */
export function drawCard(ctx, w, h, data) {
  const u = Math.min(w, h);
  const s = data && data.promo ? null : data;
  const mode = (s?.mode ?? data?.mode) === 'lasso' ? 'lasso' : 'classic'; // promo cards may name a mode too
  const heroDef = HEROES[s?.hero] || HEROES.farmer;
  const lassoWin = mode === 'lasso' && s?.won;
  const art = artFor(mode);
  const portrait = h >= w;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Base: the studio red fading to near-black (shows wherever the scene does not reach).
  brandFill(ctx, 0, 0, w, h, w / 2, portrait ? h * 0.8 : h / 2);

  const f = {
    head: u * (portrait ? 0.05 : 0.045),
    score: u * (portrait ? 0.15 : 0.105),
    small: u * (portrait ? 0.034 : 0.033),
    pill: u * (portrait ? 0.034 : 0.03),
  };
  const pad = u * 0.07;
  const headLine = s ? headline(s) : t(mode === 'lasso' ? 'cardPromoLasso' : 'cardPromo');

  if (portrait) {
    const cx = w / 2;
    // Bottom block first (built upward from the footer), so the scene can stop just above it.
    ctx.font = font(800, f.head);
    const lines = wrapText(ctx, headLine, w - pad * 2);
    const footTop = h - u * 0.13 - u * 0.04;
    const statH = s ? f.small * 2.2 : 0;
    const scoreH = s ? f.score * 1.05 : 0;
    const headH = lines.length * f.head * 1.3;
    const yHead = footTop - statH - scoreH - headH - u * 0.03;

    // The scene fills the width down to the headline (cover-cropped around the action), then fades out.
    const artBottom = yHead + u * 0.02;
    if (art) {
      const artH = Math.min(artBottom, w * art.naturalHeight / art.naturalWidth);
      // below the scene: the studio red, with the studio logo huge and faint behind the text
      brandFill(ctx, 0, artH - u * 0.2, w, h - artH + u * 0.2, cx, h);
      drawStudioWatermark(ctx, cx, (artH + h) / 2, Math.min(h - artH, w) * 1.05);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, w, artH); ctx.clip();
      drawCover(ctx, art, 0, 0, w, artH, 0.5);
      ctx.restore();
      shade(ctx, w, h, (artH - u * 0.24) / h, artH / h, BRAND.darkA.replace('28,4,5', '58,7,9'));
    } else {
      drawStudioWatermark(ctx, cx, h * 0.7, u * 0.9);
      drawCharacters(ctx, cx, artBottom * 0.55, u, heroDef, lassoWin);
    }

    // Top: logo + mode pill. A post card (4:5) has little sky to spare, so they sit small in the
    // top-left corner; a story card (9:16) centres them over a soft top shade.
    // The studio's "presents" mark: beside the game logo on a post card, above it on a story.
    const compact = h / w < 1.5;
    const logoH = logoReady() ? u * (compact ? 0.15 : 0.2) : 0;
    const logoW = logoH ? logoH * LOGO.naturalWidth / LOGO.naturalHeight : u * 0.3;
    const lx = compact ? u * 0.04 + logoW / 2 : cx;
    shade(ctx, w, h, compact ? 0.16 : 0.27, 0, 'rgba(28,4,5,A)');
    let y = u * 0.03;
    if (compact) {
      // beside the game logo (the scenes keep the top-left sky free; the right has Hasina's head)
      const sh = u * 0.1;
      drawPresents(ctx, u * 0.04 + logoW + u * 0.03 + (sh * 1.25) / 2, y + u * 0.015, sh);
    } else {
      y += drawPresents(ctx, cx, y, u * 0.13) + u * 0.01;
    }
    if (logoH) drawLogo(ctx, lx, y, logoH); else drawTitle(ctx, lx, y + u * 0.09, u * 0.08);
    y += (logoH || u * 0.11) + u * 0.005;
    drawModePill(ctx, mode, lx, y, compact ? f.pill * 0.85 : f.pill);

    drawHeadLines(ctx, lines, cx, yHead, f.head);
    if (s) drawScoreBlock(ctx, s, cx, yHead + headH + u * 0.015, f);
    drawFooter(ctx, cx, h, u);
  } else {
    // left: the scene; a soft edge blends it into the text side
    const artW = w * 0.46;
    const colW = w - artW - pad * 1.5;
    const cx = artW + pad * 0.5 + colW / 2;
    // right: the studio red glowing behind the text, the studio logo huge and faint across it
    brandFill(ctx, artW - u * 0.2, 0, w - artW + u * 0.2, h, cx, h * 0.45);
    drawStudioWatermark(ctx, cx + u * 0.04, h * 0.56, h * 1.25);
    if (art) {
      drawCover(ctx, art, 0, 0, artW, h, 0.45);
      const g = ctx.createLinearGradient(artW - u * 0.18, 0, artW, 0);
      g.addColorStop(0, 'rgba(58,7,9,0)');
      g.addColorStop(1, 'rgba(58,7,9,0.9)');
      ctx.fillStyle = g;
      ctx.fillRect(artW - u * 0.18, 0, u * 0.18, h);
    } else {
      drawCharacters(ctx, w * 0.26, h * 0.55, u, heroDef, lassoWin);
    }
    ctx.font = font(800, f.head);
    const lines = wrapText(ctx, headLine, colW);
    const logoH = logoReady() ? u * (s ? 0.2 : 0.36) : 0;
    let y = h * (s ? 0.035 : 0.05);
    y += drawPresents(ctx, cx, y, u * (s ? 0.1 : 0.14)) + u * 0.005;
    if (logoH) drawLogo(ctx, cx, y, logoH); else drawTitle(ctx, cx, y + u * 0.1, u * 0.1);
    y += (logoH || u * 0.13) + u * 0.01;
    if (s) y += drawModePill(ctx, mode, cx, y, f.pill) + u * 0.01;
    drawHeadLines(ctx, lines, cx, y, f.head);
    y += lines.length * f.head * 1.3 + u * 0.02;
    if (s) drawScoreBlock(ctx, s, cx, y, f);
    drawFooter(ctx, cx, h, u);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- card export

/** Off-screen PNG of the share card: 'post' (1080×1350) or 'story' (1080×1920). */
export async function makeCardBlob(s, size = 'post') {
  const [w, h] = CARD_SIZES[size] || CARD_SIZES.post;
  await cardArtReady();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  drawCard(canvas.getContext('2d'), w, h, s);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
}

function triggerDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Save a card PNG to downloads (the "Story image" button). */
export async function downloadCard(s, size = 'post') {
  triggerDownload(await makeCardBlob(s, size), `no-entry-${size}.png`);
}

/**
 * Share the run: image + text through the system sheet when possible, a
 * text-only share next, download + clipboard as the last resort.
 * Returns 'shared' | 'downloaded' | 'cancelled'; never throws.
 * Pass the already-rendered preview `blob` when there is one: Safari only opens
 * the share sheet while the tap's user activation is fresh, so no await first.
 */
export async function shareResult(s, blob = null) {
  const text = `${shareText(s)} ${challengeUrl(s)}`;
  try {
    if (!blob) blob = await makeCardBlob(s, 'post');
    const file = new File([blob], 'keep-them-out.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ text: shareText(s), url: challengeUrl(s) });
      return 'shared';
    }
    triggerDownload(blob, 'keep-them-out.png');
    try { await navigator.clipboard?.writeText(text); } catch { /* clipboard needs a gesture */ }
    return 'downloaded';
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
    try { await downloadCard(s, 'post'); } catch { /* nothing more we can do */ }
    return 'downloaded';
  }
}
