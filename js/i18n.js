// All UI strings (English only). Keep text here, not in the code: t('key') / data-i18n="key".
const STRINGS = {
  en: {
    title: 'No Entry!',
    tagline: "They keep saying they're coming back.",
    menuAsk: 'How you wanna deal with the Awami goons?!',
    play: "🦶 KICK 'EM",
    how: 'How to play & points',
    install: '📲 Install app',
    iosHint: 'On iPhone: tap <b>Share</b> → <b>Add to Home Screen</b> to install.',
    disclaimer: 'Characters are placeholders. Satire / fan game.',
    best: "Kick 'Em best: {score} · wave {wave}",
    noBest: 'No record yet. Be the first guard!',
    howTitle: 'How to play',
    rules: [
      '<b>Tap / click</b> intruders to catch them and send them back.',
      '<b>Tap</b> an intruder and <b>your hero</b> kicks them back towards India.',
      'If <b>Hasina</b> crosses the border, it\'s <b>game over</b> (unless you have a 🛡️ shield, which throws her back).',
      'You have <b>5 ❤️</b>. Every other crook that gets in costs <b>one ❤️</b> and points (senior leader <b>200</b>, small leader <b>50</b>). No ❤️ left: the border falls.',
      'Hasina comes every 3rd wave and is tougher each time. <b>Kick her out 3 times and she gives up: you win!</b>',
      'Catch quickly in a row for a <b>combo</b>: every 5 catches raises the multiplier (up to <b>x5</b>). Missed taps break the combo.',
      'Catch someone right at the border: <b>Close call +25</b>.',
      'Clear a wave: <b>+50 × wave</b>. 90%+ accuracy: <b>+25 × wave</b>. Nobody got in: <b>+30 × wave</b>.',
      'A flashing <b>!</b> marks where the next intruder will appear (a gold 👑 means Hasina).',
    ],
    intruders: 'Intruders',
    tier1: 'Main target', tier1Note: 'Gets in = GAME OVER',
    tier2: 'Senior leaders', tier3: 'Small leaders', tierPenalty: 'Gets in = −{n} points',
    powerups: 'Power-ups',
    tapCollect: '(tap to collect)',
    keys: 'Desktop: <kbd>R</kbd> turn (rope mode) · <kbd>P</kbd>/<kbd>Esc</kbd> pause · <kbd>Enter</kbd> play',
    gotIt: 'Got it',
    taps: '{n} taps', tap1: '1 tap', fromWave: 'from wave {n}', pts: 'pts',
    paused: 'Paused', resume: '▶ Resume', quit: 'Quit to menu',
    overClassic: 'SHE GOT IN!',
    kOverrunTitle: 'OVERRUN!', kOverrunReason: 'Too many crooks got in. The border fell on wave {wave}.',
    kWinTitle: 'SHE GAVE UP!', kWinSub: 'Kicked out for good', kWinReason: 'Hasina was kicked out {n} times and is not coming back. Border sealed!',
    kFinal: 'FINAL SHOWDOWN', kFinalSub: '⚠️ Kick Hasina out once more and she gives up!',
    hlClassicOverrun: 'Kicked out {n} crooks before the border fell. Rematch! 🦶',
    hlClassicWin: 'Kicked Hasina out {n} times. She gave up for good! 🦶',
    presents: 'Caught Studio Bangla presents',
    breached: 'BORDER BREACHED!',
    breachReason: '{who} got into Bangladesh on wave {wave}.',
    record: '🏆 NEW RECORD!',
    again: '↻ Play again', menu: 'Menu',
    // Share loop (js/share.js): headline, rank, share buttons, challenge links.
    hlClassic: 'Hasina\'s comeback attempts: {tries}. Kicked out: {n}! 🦶',
    hlClassic0: 'Hasina slipped in this time… the kick is coming next round! 🦶',
    hlLassoWin: 'Hasina is behind bars! Case closed. 🔒',
    hlLasso: 'I put {n} crooks behind bars! 🔒',
    shareTail: 'I scored {score} as "{rank}" in No Entry! Can you beat me?',
    rank: ['Sleepy guard', 'Rookie guard', 'Border watcher', 'Kick master', 'Comeback canceller', 'Border legend'],
    cardKicker: "THEY SAID THEY'RE COMING BACK",
    cardPromo: "They keep saying they're coming back. We keep kicking them out!",
    cardStatsClassic: '{caught} crooks kicked out · wave {wave}',
    cardStatsLasso: '{locked} jailed · level {level}',
    cardCta: 'Your turn! Play free:',
    shareImg: '📤 Share my result',
    shareWa: 'WhatsApp',
    shareFb: 'Facebook',
    shareStory: 'Story image',
    savedImg: 'Image saved!',
    changeHero: 'Change hero',
    challenge: 'Your friend scored <b>{score}</b> in {mode}. Hasina kicked out: <b>{k}</b>. Can you beat that?',
    quickPlay: '▶ PLAY NOW',
    modeClassic: "Kick 'Em",
    modeLasso: "Catch 'Em",
    vsWin: "You beat your friend's {score}! 🎉",
    vsLose: "Your friend's score: {score}. Try again!",
    sWave: 'Wave reached', sCaught: 'Intruders caught', sCombo: 'Best combo', sAcc: 'Accuracy',
    sClose: 'Close calls', sMain: 'Hasina stopped', sLeaked: 'Got in', sLost: 'Points lost', sBest: 'Best score',
    hudScore: 'SCORE', hudWave: 'WAVE',
    comboHud: '{n} combo · x{m}',
    wave: 'Wave {n}', mainIncoming: '⚠️ Hasina is coming!', nIntruders: '{n} intruders',
    cleared: 'Wave {n} cleared!', clearBonus: 'Clear bonus +{n}', sharp: 'Sharpshooter +{n}', noLeaks: 'Sealed +{n}', leaked: 'GOT IN',
    comboLost: 'combo lost', closeCall: 'CLOSE CALL!', shieldBroken: 'SHIELD BROKEN!',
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
    playLasso: "🪢 CATCH 'EM",
    hudLevel: 'LEVEL', hudLocked: 'JAILED', hudLives: 'LIVES', dirBtn: 'Reverse direction',
    lLevelUp: 'LEVEL {n}!',
    lSneaking: 'sneaking in!', lGotIn: 'GOT IN!',
    lJail: 'JAIL', lSnapped: 'SNAPPED!', lDodged: 'dodged!', lTapFast: 'TAP TAP!',
    lHint: '👆 Tap a crook to throw the rope',
    lMainSpotted: '👑 Hasina spotted!', lMainSub: 'The fastest of them all — lock her up before she slips away!',
    lMainGone: '💨 Hasina slipped away!',
    lReeling: 'tap to reel in!', lOnTheLoose: 'on the loose',
    lWinTitle: 'YOU WIN!', lWinReason: 'Hasina is behind bars — case closed in {time} s!',
    lLostTitle: 'OVERRUN!', lOverSneak: 'Three crooks made it into Dhaka. The city is overrun.',
    lHowTitle: "🪢 Catch 'Em",
    kHowTitle: "🦶 Kick 'Em",
    lRules: [
      'The crooks <b>lurk on Indian land</b> around Bangladesh. Every now and then one <b>sneaks in</b> and runs for Dhaka — 3 that get in end the run (❤️❤️❤️).',
      'Your hero <b>circles the jail at Dhaka</b>. <b>Tap</b> a crook or a spot: in reach (the faint ring) the rope flies at once; out of reach the hero runs over, throws and returns. ⇄ (or <kbd>R</kbd>) flips the orbit direction.',
      'The loop homes in on the crook you tapped (stealthy or dodging ones can slip it). Small crooks are pulled in at once; tough ones need <b>fast, steady tapping</b> to fill the tug meter. Stop tapping and the rope snaps: the crook runs off and you <b>lose points</b>.',
      'Caught crooks are flung into the <b>jail at Dhaka</b> — points × combo. Every <b>6 lockups</b> is a level-up: more crooks, faster crooks, sneakier crooks.',
      'After <b>12 lockups Hasina</b> shows up — fastest of them all, she never sneaks in, and slips away if not caught in ~30 s. <b>Lock her up and you win!</b> Bonus: 500 × ❤️ left.',
    ],
    sLevel: 'Level reached', sLocked: 'Locked up', sLives: '❤️ left', sTime: 'Time (s)',
    bestLasso: "Catch 'Em best: {score} · level {wave}",
    copied: 'Copied!', copiedSub: 'Share text copied to clipboard',
    char: {
      hasina: 'Hasina', quader: 'Obaidul Quader', nanok: 'Nanok', taposh: 'Taposh',
      shamim: 'Samim Osman', arafat: 'Arafat',
      nazmul: 'Siddique Nazmul', zakir: 'Zakir', momotaz: 'Momotaz', inan: 'Inan',
      shohag: 'Shohag', saddam: 'Saddam', murad: 'Murad', ferdous: 'Ferdous',
      mahi: 'Mahiya Mahi', somrat: 'Somrat', riyaz: 'Riyaz',
    },
    trait: {
      hasina: 'Slow, very tough, calls in helpers', quader: 'Calls in small leaders',
      nanok: 'Takes 3 kicks', taposh: 'Jumps aside when kicked', shamim: 'Very tough, very slow',
      arafat: 'Flickers like a TV signal',
      nazmul: 'Basic', zakir: 'Basic', momotaz: 'Basic',
      inan: 'Fast, zig-zags', shohag: 'Fast, zig-zags', saddam: 'Comes in a pack of 3',
      murad: 'Fast, zig-zags', ferdous: 'Fades in and out', mahi: 'Fades in and out',
      somrat: 'Splits in two when kicked', riyaz: 'Splits in two when kicked',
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
    map: { india: 'INDIA', myanmar: 'MYANMAR', bay: 'BAY OF BENGAL', dhaka: 'Dhaka' },
    pu: { freeze: 'FREEZE!', shield: '+1 SHIELD' },
    puName: { freeze: 'Freeze', shield: 'Shield' },
    puDesc: {
      freeze: 'Freezes everyone for 4s',
      shield: 'Throws Hasina back once (max 3)',
    },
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
