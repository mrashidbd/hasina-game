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
    best: "Kick 'Em best: {score}",
    noBest: 'No record yet. Be the first guard!',
    howTitle: 'How to play',
    intruders: 'Intruders',
    tier1: 'Main target',
    tier2: 'Senior leaders', tier3: 'Small leaders',
    powerups: 'Power-ups',
    tapCollect: '(tap to collect)',
    keys: 'Desktop: <kbd>R</kbd> turn (rope mode) · <kbd>P</kbd>/<kbd>Esc</kbd> pause · <kbd>Enter</kbd> play',
    gotIt: 'Got it',
    pts: 'pts',
    paused: 'Paused', resume: '▶ Resume', quit: 'Quit to menu',
    presents: 'Caught Studio Bangla presents',
    // Kick 'Em "Kick Rush" (PLAN-v4)
    hudTime: 'TIME', hudGotIn: 'GOT IN',
    kStart: "KICK 'EM OUT!", kStartSub: '{n} seconds. Then Hasina comes.',
    kComing: 'HASINA IS COMING!', kComingSub: 'Keep tapping to kick her out!', kComingGang: 'She brought the {n} who got in!',
    kBossBar: '👑 Kick Hasina out · {n} to go',
    kRushWin: 'KICKED OUT!', kRushWinSub: 'Hasina is gone',
    kRushLose: 'SHE GOT IN!',
    // the line under the headline on the result screen: what to try next
    kNextStar: 'Score {n} to earn the next ⭐', kAllStars: 'All three stars! Now beat your own best.',
    kLoseGang: 'The {n} who got in made her stronger. Keep them out next time!', kLoseSolo: 'So close! Tap faster to kick her back.',
    hlRushWin: 'Scored {score} kicking crooks out, then sent Hasina packing! 🦶',
    hlRushLose: 'Scored {score} kicking crooks out… then Hasina slipped in! 🦶',
    sKicked: 'Crooks kicked out', sGotIn: 'Got in', sHasina: 'Hasina', sHasinaOut: 'Kicked out', sHasinaIn: 'Got in',
    kRules: [
      '<b>Tap</b> a crook and your hero kicks them out. Small leaders take <b>1 kick</b> (score 1), senior leaders take <b>3</b> (score 3).',
      'You have <b>45 seconds</b>. Anyone who gets in comes back later, behind Hasina.',
      'Then <b>Hasina</b> comes with everyone who got in. <b>Keep tapping</b> to kick her back before she crosses the border!',
    ],
    // how-to roster (shared by both modes): tier notes + what the number on the right is
    tierNote1: 'The finale of both modes',
    tierNote2: "Kick 'Em: 3 kicks · Catch 'Em: tap fast to reel in",
    tierNote3: "Kick 'Em: 1 kick · Catch 'Em: pulled in at once",
    rosterNote: "The points on the right are for Catch 'Em.",
    // Catch 'Em finale (PLAN-v4)
    lFinale: 'HASINA IS HERE!', lFinaleSub: 'Forget the rest. Rope her!',
    lHolderOff: 'LOST GRIP +{n}', lFinaleGone: 'She got away… for now',
    record: '🏆 NEW RECORD!',
    again: '↻ Play again', menu: 'Menu',
    // Share loop (js/share.js): headline, rank, share buttons, challenge links.
    hlLassoWin: 'Hasina is behind bars! Case closed. 🔒',
    hlLasso: 'I put {n} crooks behind bars! 🔒',
    shareTail: 'I scored {score} as "{rank}" in No Entry! Can you beat me?',
    rank: ['Sleepy guard', 'Rookie guard', 'Border watcher', 'Kick master', 'Comeback canceller', 'Border legend'],
    cardKicker: "THEY SAID THEY'RE COMING BACK",
    cardPromo: "They keep saying they're coming back. We keep kicking them out!",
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
    comboLost: 'combo lost', shieldBroken: 'SHIELD BROKEN!',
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
    lMainSpotted: '👑 Hasina spotted!', lMainSub: 'Lock her up before she slips away!',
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
      'After <b>12 lockups Hasina</b> arrives. Everyone else <b>lines up behind her</b> and no new crooks come: she is the only target. Rope her and <b>tap fast</b> — the line holds her back, and they lose their grip one by one. She leaves if not roped in 30 s. <b>Lock her up and you win!</b> Bonus: 500 × ❤️ left.',
    ],
    sLevel: 'Level reached', sLocked: 'Locked up', sLives: '❤️ left',
    bestLasso: "Catch 'Em best: {score} · level {wave}",
    copiedSub: 'Share text copied to clipboard',
    char: {
      hasina: 'Hasina', quader: 'Obaidul Quader', nanok: 'Nanok', taposh: 'Taposh',
      shamim: 'Samim Osman', arafat: 'Arafat',
      nazmul: 'Siddique Nazmul', zakir: 'Zakir', momotaz: 'Momotaz', inan: 'Inan',
      shohag: 'Shohag', saddam: 'Saddam', murad: 'Murad', ferdous: 'Ferdous',
      mahi: 'Mahiya Mahi', somrat: 'Somrat', riyaz: 'Riyaz',
    },
    trait: {
      // "In Catch 'Em: …" = a trick that only exists in that mode (Kick 'Em keeps everyone simple)
      hasina: 'The boss. Comes last, never alone', quader: "In Catch 'Em: calls in small leaders",
      nanok: 'Heavy and stubborn', taposh: "In Catch 'Em: can dodge the rope", shamim: 'Slow, but very tough on the rope',
      arafat: "In Catch 'Em: flickers like a TV signal",
      nazmul: 'Basic', zakir: 'Basic', momotaz: 'Basic',
      inan: 'Fast, zig-zags', shohag: 'Fast, zig-zags', saddam: 'Comes in a pack of 3',
      murad: 'Fast, zig-zags', ferdous: "In Catch 'Em: fades in and out", mahi: "In Catch 'Em: fades in and out",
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
    pu: { freeze: 'FREEZE!', shield: '+1 SHIELD' },
    puName: { freeze: 'Freeze', shield: 'Shield' },
    puDesc: {
      freeze: 'Freezes everyone for 4s',
      shield: 'Throws back one crook who reaches Dhaka (max 3)',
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
