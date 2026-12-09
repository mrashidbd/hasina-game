// The build number: the one place a release is named. `node tools/set-version.mjs` bumps it and
// rewrites every `?v=` in index.html, css/style.css and manifest.webmanifest to match.
// Every file URL the game loads carries `?v=<BUILD>`, and the service worker is registered as
// `sw.js?v=<BUILD>` (its cache is named after it), so a new build can never be served from an
// old cache: not the browser's, not the host's (which keeps images 7 days), not the SW's.
export const BUILD = 'kto-v28';

/** `url` with this build's cache-busting query (keeps any existing query). */
export const bust = (url) => `${url}${url.includes('?') ? '&' : '?'}v=${BUILD}`;
