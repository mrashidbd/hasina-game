// Sound catalogue: a `file` (optional, from the asset manifest) plus a
// `synth` fallback name in js/audio.js. File names follow
// docs/prompts/sound-design.md conventions.
import { CHARACTERS } from './enemies.js';
import { HEROES } from './heroes.js';
import { ASSET_FILES } from './asset-manifest.js';

// Derived from the rosters so a new character automatically gets a sound slot.
const ENEMY_IDS = Object.keys(CHARACTERS);
const HERO_IDS = Object.keys(HEROES);
// Game sounds (sound-design.md §3) and the closest existing synth fallback.
const GAME_SYNTH = {
  hit: 'hit', miss: 'miss', catch: 'catch', combo: 'catch', close: 'power',
  power: 'power', freeze: 'power', shield: 'shield',
  wave: 'wave', cleared: 'wave', warn: 'warn',
  boss: 'boss', leak: 'leak', over: 'over',
  record: 'wave', tap: 'tap', pop: 'pop',
  // Catch 'Em (rope) sounds; the synth names are what they used before they had files.
  throw: 'tap', cinch: 'hit', pull: 'hit', snap: 'leak', jail: 'hit', win: 'wave',
};

const entry = (file, synth) => ({ file, synth, volume: 1 });

export const SOUNDS = {};
for (const id of ENEMY_IDS) {
  SOUNDS[`enemy_${id}`] = entry(`assets/sfx/enemies/${id}.mp3`, id === 'hasina' ? 'boss' : 'catch');
}
for (const id of HERO_IDS) {
  SOUNDS[`hero_${id}`] = entry(`assets/sfx/heroes/${id}.mp3`, 'kick');
}
for (const [name, synth] of Object.entries(GAME_SYNTH)) {
  SOUNDS[name] = entry(`assets/sfx/game/${name}.mp3`, synth);
}
// A character can have several clips: assets/sfx/enemies/<id>.mp3 and/or <id>-1.mp3, <id>-2.mp3 …
// OWN_CLIPS['enemy_<id>'] lists the sound ids; audio.js picks one at random.
export const OWN_CLIPS = {};
for (const f of ASSET_FILES) {
  const m = f.match(/^assets\/sfx\/enemies\/([a-zA-Z]+)(-\d+)?\.(mp3|ogg)$/);
  if (!m || !SOUNDS[`enemy_${m[1]}`]) continue;
  const base = `enemy_${m[1]}`;
  const id = m[2] ? `${base}_${m[2].slice(1)}` : base;
  if (m[2]) SOUNDS[id] = entry(f, SOUNDS[base].synth);
  (OWN_CLIPS[base] ||= []).includes(id) || OWN_CLIPS[base].push(id);
}
// Generic crook reactions ("ouch!", "ore baba!"): every file dropped into assets/sfx/react/
// joins the pool that audio.js `playReact` picks from at random.
export const REACT_IDS = [];
for (const f of ASSET_FILES) {
  const m = f.match(/^assets\/sfx\/react\/([^/]+)\.(mp3|ogg)$/);
  if (!m || SOUNDS[`react_${m[1]}`]) continue;
  SOUNDS[`react_${m[1]}`] = entry(f, 'catch');
  REACT_IDS.push(`react_${m[1]}`);
}
// Legacy hero-impact fallback (`play(HEROES[hero].sound || 'kick')`).
SOUNDS.kick = { file: null, synth: 'kick', volume: 1 };
