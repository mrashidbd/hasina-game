// Names a new build: bumps BUILD in js/version.js (kto-v27 → kto-v28, or the name given) and
// rewrites every `kto-vNN` build tag in index.html, kick/ + catch/index.html, css/style.css,
// manifest.webmanifest and sw.js
// (the `?v=` cache-busting queries and the SW fallback) to match. Run it before every deploy:
//   node tools/set-version.mjs          (next number)
//   node tools/set-version.mjs kto-v40  (a given name)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const file = (f) => path.join(root, f);
const src = fs.readFileSync(file('js/version.js'), 'utf8');
const cur = src.match(/BUILD = '(kto-v(\d+))'/);
if (!cur) throw new Error('BUILD not found in js/version.js');
const next = process.argv[2] || `kto-v${Number(cur[2]) + 1}`;
if (!/^kto-v\d+$/.test(next)) throw new Error(`build name must look like kto-v28, got ${next}`);

fs.writeFileSync(file('js/version.js'), src.replace(cur[0], `BUILD = '${next}'`));
for (const f of ['index.html', 'kick/index.html', 'catch/index.html', 'css/style.css', 'manifest.webmanifest', 'sw.js']) {
  const s = fs.readFileSync(file(f), 'utf8');
  const n = (s.match(/kto-v\d+/g) || []).length;
  fs.writeFileSync(file(f), s.replace(/kto-v\d+/g, next));
  console.log(`${f}: ${n} tag(s)`);
}
console.log(`build ${cur[1]} → ${next}`);
