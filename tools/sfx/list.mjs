// What tools/gen-sfx.mjs generates. `out` is relative to assets/sfx/ (no extension).
//   kind 'sfx': ElevenLabs sound-effects prompt, `dur` seconds (0.5–30; billed per second).
//   kind 'tts': spoken line with a stock cartoon voice (never a cloned or real person's voice).
// Add a line, run the tool; files that already exist are skipped (delete one to redo it).

// Stock ElevenLabs voices (premade, "characters_animation" style).
export const VOICES = { callum: 'N2lVS1w4EtoT3dr4eOWO', harry: 'SOYHLrjzK2X1ezoPC6cr', charlie: 'IKne3meq5aSn9XLyUdCD' };
export const TTS_MODEL = 'eleven_v3'; // supports Bengali and [tags] for delivery

export const LIST = [
  // ---- generic crook reactions (random pick when hit / roped / jailed) ----
  { out: 'react/ouch1', kind: 'sfx', dur: 0.5, text: 'Cartoon man yelps "ow!" in pain, short, funny, dry studio recording' },
  { out: 'react/ouch2', kind: 'sfx', dur: 0.5, text: 'Cartoon man squeals a high-pitched "eek!" in surprise, short, funny, dry studio recording' },
  { out: 'react/oof', kind: 'sfx', dur: 0.5, text: 'Cartoon man grunts "oof!" as if hit in the belly, short, funny, dry studio recording' },
  { out: 'react/aah', kind: 'sfx', dur: 0.7, text: 'Cartoon man screams "aaah!" while being flung away, comedic, dry studio recording' },
  { out: 'react/waa', kind: 'sfx', dur: 0.8, text: 'Grown man crying like a baby, one short comedic "waaah" wail, dry studio recording' },
  { out: 'react/bachao', kind: 'tts', voice: 'charlie', text: '[screaming] বাঁচাও! বাঁচাও!' },
  // ---- game effects (assets/sfx/game/<sound id>) ----
  { out: 'game/throw', kind: 'sfx', dur: 0.5, text: 'Lasso rope thrown through the air, fast whoosh, cartoon, no background' },
  { out: 'game/cinch', kind: 'sfx', dur: 0.5, text: 'Rope loop pulled tight around something with a quick zip and a soft thump, cartoon' },
  { out: 'game/pull', kind: 'sfx', dur: 0.5, text: 'One short creak of a thick rope under strain being pulled, close, dry' },
  { out: 'game/snap', kind: 'sfx', dur: 0.5, text: 'Thick rope snapping with a sharp crack and twang, cartoon' },
  { out: 'game/jail', kind: 'sfx', dur: 1, text: 'Heavy iron jail cell door slamming shut with a metallic clang and lock click' },
  { out: 'game/hit', kind: 'sfx', dur: 0.5, text: 'Cartoon kick impact, punchy thwack with a comic boing, short' },
  { out: 'game/win', kind: 'sfx', dur: 2, text: 'Short triumphant victory fanfare with dhol drums and brass, happy cartoon game win jingle' },
  { out: 'game/over', kind: 'sfx', dur: 1.5, text: 'Sad comedic trombone "wah wah wah" game over sting' },
  // ---- character specials ----
  { out: 'enemies/quader', kind: 'sfx', dur: 1, text: 'A single crow cawing twice, "caw caw", close, clear, no background' },
];
