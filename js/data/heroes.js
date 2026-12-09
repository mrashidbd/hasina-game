// Hero roster. Names match the art/sound file names (see docs/prompts/).
import { spritePaths, animPaths } from './asset-manifest.js';

// anims: frame strips for the moving poses (assets/heroes/<id>/<anim>-strip.webp).
const heroAnims = (id) => animPaths('heroes', id, ['kick', 'run', 'throw', 'pull', 'cheer']);

// hands: where the rope hand is in each frame of the pull / throw strips, as [u, v]
// fractions of the square frame (art faces right). Measured from the art; the rope
// is drawn from this point so it stays in the hero's grip. Re-measure if the art changes.
const HANDS = {
  farmer: {
    pull: [[0.78, 0.5], [0.8, 0.49], [0.78, 0.44], [0.78, 0.49]],
    throw: [[0.73, 0.29], [0.26, 0.33], [0.73, 0.3], [0.78, 0.41]],
  },
  studentM: {
    pull: [[0.74, 0.5], [0.75, 0.48], [0.75, 0.46], [0.75, 0.47]],
    throw: [[0.28, 0.29], [0.28, 0.37], [0.73, 0.35], [0.78, 0.445]],
  },
  studentF: {
    pull: [[0.77, 0.47], [0.77, 0.47], [0.77, 0.465], [0.74, 0.47]],
    throw: [[0.71, 0.25], [0.27, 0.31], [0.77, 0.28], [0.77, 0.375]],
  },
  common: {
    pull: [[0.78, 0.47], [0.8, 0.47], [0.785, 0.47], [0.78, 0.485]],
    throw: [[0.73, 0.34], [0.25, 0.38], [0.76, 0.36], [0.77, 0.45]],
  },
};

export const HEROES = {
  farmer: {
    emoji: '👨‍🌾', color: '#7a9e43', sprites: spritePaths('heroes', 'farmer', ['ready', 'kick', 'cheer', 'run', 'throw', 'pull']), anims: heroAnims('farmer'), hands: HANDS.farmer, sound: 'hero_farmer',
  },
  studentM: {
    emoji: '👨‍🎓', color: '#4a6fa5', sprites: spritePaths('heroes', 'studentM', ['ready', 'kick', 'cheer', 'run', 'throw', 'pull']), anims: heroAnims('studentM'), hands: HANDS.studentM, sound: 'hero_studentM',
  },
  studentF: {
    emoji: '👩‍🎓', color: '#b565a7', sprites: spritePaths('heroes', 'studentF', ['ready', 'kick', 'cheer', 'run', 'throw', 'pull']), anims: heroAnims('studentF'), hands: HANDS.studentF, sound: 'hero_studentF',
  },
  common: {
    emoji: '🧑', color: '#c9a227', sprites: spritePaths('heroes', 'common', ['ready', 'kick', 'cheer', 'run', 'throw', 'pull']), anims: heroAnims('common'), hands: HANDS.common, sound: 'hero_common',
  },
};

// The Kick 'Em police (not a pickable hero): officers fetch the crooks that got in.
// Art may be missing: the game falls back to the 👮 emoji in a round badge.
export const POLICE = {
  emoji: '👮', color: '#2d4f8f', sprites: spritePaths('heroes', 'police', ['ready', 'run', 'drag']), anims: animPaths('heroes', 'police', ['run', 'drag']), sound: null,
};
