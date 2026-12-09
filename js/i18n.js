// All UI strings (English only). Keep text here, not in the code: t('key') / data-i18n="key".
// Display names are Bangla nicknames (user, 2026-12-07); the ids in the code keep the old names.
const BOSS = 'ফেরাউন'; // Hasina's display name, used inside the sentences below
const STRINGS = {
  en: {
    title: 'No Entry!',
    tagline: "They keep saying they're coming back.",
    menuAsk: 'How you wanna deal with the Awami goons?!',
    play: "KICK 'EM", playSub: 'Kick them back out',
    how: '❓ How to play',
    install: '📲 Install app',
    iosHint: 'On iPhone: tap <b>Share</b> → <b>Add to Home Screen</b> to install.',
    best: "Kick 'Em best: {score}",
    noBest: 'No record yet. Be the first guard!',
    howTitle: 'How to play',
    intruders: 'Intruders',
    tier1: 'Main target',
    tier2: 'Senior leaders', tier3: 'Small leaders',
    keys: 'Desktop: <kbd>R</kbd> turn (rope mode) · <kbd>P</kbd>/<kbd>Esc</kbd> pause · <kbd>Enter</kbd> play',
    gotIt: 'Got it',
    pts: 'pts',
    paused: 'Paused', resume: '▶ Resume', quit: 'Quit to menu',
    presents: 'presents',
    // Kick 'Em "Kick Rush" (PLAN-v4)
    hudTime: 'TIME', hudGotIn: 'GOT IN',
    kStart: "KICK 'EM OUT!", kStartSub: `{n} seconds. Then ${BOSS} comes.`,
    kBossBar: `👑 Kick ${BOSS} out · {n} to go`,
    kRushWin: 'KICKED OUT!', kRushWinSub: `${BOSS} is gone`,
    kRushLose: 'SHE GOT IN!',
    // the line under the headline on the result screen: what to try next
    kNextStar: 'Score {n} to earn the next ⭐', kAllStars: 'All three stars! Now beat your own best.',
    kLoseGang: 'Her gang of {n} made her stronger. Clear the map before the clock runs out!', kLoseSolo: 'So close! Tap faster to kick her back.',
    hlRushWin: `Scored {score} kicking crooks out, then sent ${BOSS} packing! 🦶`,
    hlRushLose: `Scored {score} kicking crooks out… then ${BOSS} slipped in! 🦶`,
    sKicked: 'Crooks kicked out', sGotIn: 'Got in', sHasina: BOSS, sHasinaOut: 'Kicked out', sHasinaIn: 'Got in', sHasinaJailed: 'Jailed', sHasinaAway: 'Got away',
    kRules: [
      '<b>Tap</b> the crooks to kick them out before they cross the border. Any that slip in still count, and the police drag them to jail.',
      `After <b>45 seconds</b> ${BOSS} comes, with everyone still on the map behind her.`,
      '<b>Tap fast</b> to kick her back out and win!',
    ],
    // how-to roster (shared by both modes): tier notes + what the number on the right is
    tierNote1: 'Comes last',
    tierNote2: 'Tough: 3 kicks, or fast taps on the rope',
    tierNote3: 'Easy: 1 kick, or 1 tap',
    rosterNote: "The points on the right are for Catch 'Em.",
    // Catch 'Em finale (PLAN-v4)
    lFinale: `${BOSS} IS HERE!`, lFinaleSub: 'Forget the rest. Rope her!',
    lHolderOff: 'LOST GRIP +{n}', lFinaleGone: 'She got away!',
    record: '🏆 NEW RECORD!',
    again: '↻ Play again', menu: 'Menu', back: '‹ Back',
    // Share loop (js/share.js): headline, share buttons, challenge links.
    hlLassoWin: `${BOSS} is behind bars! Case closed. 🔒`,
    hlLasso: 'I put {n} crooks behind bars! 🔒',
    shareTail: 'I scored {score} in No Entry! Can you beat me?',
    cardPromo: "They keep saying they're coming back. We keep kicking them out!",
    cardPromoLasso: "They keep saying they're coming back. We keep roping them into jail!",
    cardStatsRush: '{caught} crooks kicked out · {gotIn} got in',
    cardStatsLasso: '{locked} jailed · level {level}',
    cardCta: 'Your turn! Play free:',
    shareImg: '📤 Share my result',
    shareWa: 'WhatsApp',
    shareFb: 'Facebook',
    shareStory: 'Story image',
    savedImg: 'Image saved!',
    changeHero: 'Change hero',
    challenge: 'Your friend scored <b>{score}</b> in {mode}. Can you beat that?',
    quickPlay: '▶ PLAY NOW',
    modeClassic: "Kick 'Em",
    modeLasso: "Catch 'Em",
    vsWin: "You beat your friend's {score}! 🎉",
    vsLose: "Your friend's score: {score}. Try again!",
    sBest: 'Best score',
    hudScore: 'SCORE', hudWave: 'WAVE',
    comboHud: '{n} combo · x{m}',
    leaked: 'GOT IN',
    comboLost: 'combo lost',
    tapHint: '👆 TAP!',
    // Funny reaction bubbles ("Ouch!") over caught characters (js/game.js).
    quips: [
      'Ouch!', 'Not again!', 'I was just visiting!', 'My lawyer will hear of this!',
      'Let me go!', "It wasn't me!", 'Help!', 'Okay okay!', 'Wrong person!',
      'I live here, I swear!', 'I dropped my wallet!', 'My hat!', 'Not so hard!', 'Wait, my shoe!',
    ],
    quipsMain: [
      'Do you know who I am?!', 'This is a conspiracy!', 'Call Delhi!',
      'I will remember this!', 'How dare you!', 'This is all a mistake!',
    ],
    // "Catch 'Em" mode (js/lasso.js)
    playLasso: "CATCH 'EM", playLassoSub: 'Rope them into jail',
    hudLevel: 'LEVEL', hudLocked: 'JAILED',
    lLevelUp: 'LEVEL {n}!',
    lJail: 'JAIL', lSnapped: 'SNAPPED!', lTapFast: 'TAP TAP!',
    lHint: '👆 Tap a crook to throw the rope',
    lReeling: 'tap to reel in!', lOnTheLoose: 'on the loose',
    lWinTitle: 'YOU WIN!', lWinReason: `${BOSS} is in jail. Now beat your own score!`,
    lLostTitle: 'SHE GOT AWAY!', lOverEscaped: `${BOSS} slipped away. Rope her and tap faster next time!`,
    lHowTitle: "🪢 Catch 'Em",
    kHowTitle: "🦶 Kick 'Em",
    lRules: [
      '<b>Tap</b> a crook: your hero runs into reach and ropes them into the jail. Tough ones need <b>fast taps</b>, or the rope snaps.',
      `After <b>45 seconds</b> ${BOSS} comes, and everyone still on the map lines up behind her.`,
      'Rope her and <b>tap fast</b>. Jail her within 30 seconds to win!',
    ],
    sLevel: 'Level reached', sLocked: 'Locked up',
    bestLasso: "Catch 'Em best: {score} · level {wave}",
    copiedSub: 'Share text copied to clipboard',
    char: {
      hasina: BOSS, quader: 'কাউয়া', nanok: 'পিনিক', taposh: 'আহো ভাতিজা',
      shamim: 'বোরকা শামীম', arafat: 'কুমড়ো পটাশ',
      nazmul: 'কালা মাগুর', zakir: 'কাচড়া', momotaz: 'শিল্পী খালা', inan: 'সান্ডা',
      shohag: 'গোবদা', saddam: 'হিজড়া', murad: 'টাকলা', ferdous: 'ফটকা',
      mahi: 'ট্রাক', somrat: 'ক্যাসিনো সম্রাট', riyaz: 'ইউরোপ',
    },
    trait: {
      // "In Catch 'Em: …" = a trick that only exists in that mode (Kick 'Em keeps everyone simple)
      hasina: 'The boss. Comes last, never alone', quader: "In Catch 'Em: calls in small leaders",
      nanok: 'Heavy and stubborn', taposh: 'Quick on his feet', shamim: 'Slow, but very tough on the rope',
      arafat: 'Smooth talker',
      nazmul: 'Basic', zakir: 'Basic', momotaz: 'Basic',
      inan: 'Fast, zig-zags', shohag: 'Fast, zig-zags', saddam: 'Small and quick',
      murad: 'Fast, zig-zags', ferdous: 'Film star', mahi: 'Film star',
      somrat: "In Catch 'Em: splits in two when roped", riyaz: "In Catch 'Em: splits in two when roped",
    },
    hero: {
      farmer: 'Farmer', studentM: 'Student', studentF: 'Student', common: 'Common People',
    },
    heroTitle: 'Choose your champion',
    heroDesc: {
      farmer: 'Hard work, harder kicks', studentM: 'Quick feet, fearless heart',
      studentF: 'Sharp mind, sharper kick', common: 'The people’s champion',
    },
    start: '▶ Start',
    map: { dhaka: 'Dhaka' },
  },
};

/** English only (the Bangla strings were removed on 2026-11-28). */
export const getLang = () => 'en';

/** Format a number for display. */
export function fmt(n) {
  return Number(n).toLocaleString('en-US');
}

/** Look up a key like 'char.cadre' and fill {placeholders}. Numbers are formatted. */
export function t(key, vars = {}) {
  const get = (dict) => key.split('.').reduce((o, k) => o?.[k], dict);
  let s = get(STRINGS.en) ?? key;
  if (typeof s !== 'string') return s;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, typeof v === 'number' ? fmt(v) : v);
  return s;
}
