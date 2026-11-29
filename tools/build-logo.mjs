// Builds the game logo and the app icons from the Flow logo render (flat magenta background).
//   URL=about:blank node tools/cdp.mjs tools/build-logo.mjs
// Env: LOGO (default art-src/logo/logo_c.jpg; art-src/ is git-ignored).
// Writes icons/logo.webp (menu + share cards), icon-192.png, icon-512.png,
// icon-maskable-512.png and apple-touch-icon.png.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SRC = process.env.LOGO || 'art-src/logo/logo_c.jpg';

const PAGE = String.raw`
window.logoKeyed = async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const w = img.width, h = img.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, w, h), p = d.data;
  // Wider thresholds than the sprite keyer: the flag-red disc has some blue in it and must stay solid.
  const LO = 60, HI = 130;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    const m = Math.min(r, b) - g;
    const a = m > HI ? 0 : m < LO ? 255 : Math.round(255 * (HI - m) / (HI - LO));
    p[i + 3] = a < 40 ? 0 : a;
    if (a < 255 && m > 0) { p[i] = r - m; p[i + 2] = b - m; } // despill the fringe only
    if (p[i + 3] > 128) {
      const x = (i / 4) % w, y = (i / 4 / w) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  ctx.putImageData(d, 0, 0);
  const t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
  t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
  window.logoCanvas = t;
  return [t.width, t.height];
};
window.logoOut = (width) => {
  const s = window.logoCanvas, c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * s.height / s.width);
  const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(s, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.9);
};
// App icon: the card's green gradient, the logo at "fill" of the width. radius 0 = full bleed.
window.logoIcon = (size, fill, radius) => {
  const s = window.logoCanvas, c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#0b3d2a'); g.addColorStop(1, '#0f6a45');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(0, 0, size, size, size * radius); ctx.fill();
  const lw = size * fill, lh = lw * s.height / s.width;
  ctx.drawImage(s, (size - lw) / 2, (size - lh) / 2, lw, lh);
  return c.toDataURL('image/png');
};`;

const write = (file, dataUrl) => {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  writeFileSync(path.resolve(file), buf);
  console.log(`wrote ${file} (${(buf.length / 1024).toFixed(0)} KB)`);
};

export default async ({ ev }) => {
  await ev(PAGE);
  const src = `data:image/jpeg;base64,${readFileSync(path.resolve(SRC)).toString('base64')}`;
  const [w, h] = await ev(`await logoKeyed(${JSON.stringify(src)})`);
  console.log(`keyed ${SRC}: ${w}x${h} after trim`);
  write('icons/logo.webp', await ev('logoOut(720)'));
  write('icons/icon-512.png', await ev('logoIcon(512, 0.94, 0.2)'));
  write('icons/icon-192.png', await ev('logoIcon(192, 0.94, 0.2)'));
  write('icons/icon-maskable-512.png', await ev('logoIcon(512, 0.7, 0)'));
  write('icons/apple-touch-icon.png', await ev('logoIcon(180, 0.9, 0)'));
};
