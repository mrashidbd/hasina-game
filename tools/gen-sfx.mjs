#!/usr/bin/env node
// Generates the sounds in tools/sfx/list.mjs with the ElevenLabs API (no npm).
//   node tools/gen-sfx.mjs            everything that is missing
//   ONLY=react/ouch1,enemies/quader node tools/gen-sfx.mjs
//   DRY=1 node tools/gen-sfx.mjs      list what would be made, spend nothing
// Key: ELEVENLABS_API (or ELEVENLABS_API_KEY) in the git-ignored .env at the repo root.
// Raw downloads go to art-src/sfx/ (git-ignored); ffmpeg trims silence, makes them mono and
// evens out the loudness into assets/sfx/<out>.mp3. Then run: node tools/build-assets.mjs
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIST, VOICES, TTS_MODEL } from './sfx/list.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(readFileSync(path.join(root, '.env'), 'utf8').split('\n')
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\s]*)"?\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const KEY = env.ELEVENLABS_API || env.ELEVENLABS_API_KEY;
if (!KEY) { console.error('No ELEVENLABS_API in .env'); process.exit(1); }
const API = 'https://api.elevenlabs.io/v1';
const headers = { 'xi-api-key': KEY, 'content-type': 'application/json' };

const credits = async () => {
  const d = await (await fetch(`${API}/user/subscription`, { headers })).json();
  return d.character_limit - d.character_count;
};

async function generate(item) {
  const url = item.kind === 'tts'
    ? `${API}/text-to-speech/${VOICES[item.voice]}?output_format=mp3_44100_128`
    : `${API}/sound-generation?output_format=mp3_44100_128`;
  const body = item.kind === 'tts'
    ? { text: item.text, model_id: TTS_MODEL }
    : { text: item.text, duration_seconds: item.dur, prompt_influence: item.influence ?? 0.5 };
  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  return Buffer.from(await r.arrayBuffer());
}

// Trim leading/trailing silence, mono, peak-normalise to -1 dB, short fade so cuts don't click.
function finish(raw, out) {
  mkdirSync(path.dirname(out), { recursive: true });
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.03,areverse';
  const peak = spawnSync('ffmpeg', ['-hide_banner', '-i', raw, '-af', `${trim},volumedetect`, '-f', 'null', '-'])
    .stderr.toString().match(/max_volume: (-?[\d.]+) dB/);
  const gain = peak ? -1 - Number(peak[1]) : 0;
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-af', `${trim},volume=${gain.toFixed(1)}dB`,
    '-ac', '1', '-ar', '44100', '-b:a', '96k', out]);
}

const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
let left = await credits();
console.log(`credits left: ${left}`);
for (const item of LIST) {
  if (only && !only.includes(item.out)) continue;
  const out = path.join(root, 'assets/sfx', `${item.out}.mp3`);
  const raw = path.join(root, 'art-src/sfx', `${item.out}.mp3`);
  if (existsSync(out)) { console.log(`skip ${item.out} (exists)`); continue; }
  if (process.env.DRY) { console.log(`would make ${item.out} (${item.kind})`); continue; }
  try {
    if (!existsSync(raw)) { mkdirSync(path.dirname(raw), { recursive: true }); writeFileSync(raw, await generate(item)); }
    finish(raw, out);
    const now = await credits();
    console.log(`made ${item.out}: cost ${left - now} credits, ${now} left`);
    left = now;
  } catch (e) { console.log(`FAILED ${item.out}: ${e.message}`); }
}
