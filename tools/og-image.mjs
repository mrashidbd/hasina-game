// Renders the link-preview images (1200×630 JPEG: WhatsApp wants previews under ~300 KB) with the
// same drawCard() the game uses for share cards, in headless Chromium, one per mode:
//   icons/og-kick.jpg  (Kick 'Em; also the site's own preview in index.html and kick/index.html)
//   icons/og-catch.jpg (Catch 'Em; catch/index.html, the page Catch 'Em share links open)
// Usage (a static server must serve the repo, e.g. python3 -m http.server 8765):
//   node tools/cdp.mjs tools/og-image.mjs
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const OUTS = { classic: 'icons/og-kick.jpg', lasso: 'icons/og-catch.jpg' };

export default async ({ ev, sleep }) => {
  await sleep(2500);
  for (const [mode, out] of Object.entries(OUTS)) {
    const data = await ev(`await (async () => {
      const { preloadImages } = await import('./js/assets.js');
      await new Promise((done) => { let n = 0; preloadImages(() => { if (++n >= 21) done(); }); setTimeout(done, 4000); });
      const { drawCard, cardArtReady } = await import('./js/share.js');
      await cardArtReady();
      await document.fonts.load('800 20px "NE Display"');
      await new Promise((r) => setTimeout(r, 300));
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 630;
      drawCard(c.getContext('2d'), 1200, 630, { promo: true, mode: '${mode}', hero: 'studentF' });
      return c.toDataURL('image/jpeg', 0.86);
    })()`);
    writeFileSync(path.resolve(out), Buffer.from(data.split(',')[1], 'base64'));
    console.log(`wrote ${out}`);
  }
};
