import { Game } from './game.js';
import { LassoGame } from './lasso.js';
import { CHARACTERS } from './data/enemies.js';
import { HEROES } from './data/heroes.js';
import { unlockAudio, isMuted, setMuted, play as playSound, playMusic, stopMusic } from './audio.js';
import { t, fmt, getLang } from './i18n.js';
import { preloadImages, getSprite } from './assets.js';
import { CONFIG } from './config.js';
import { BUILD } from './version.js';
import {
  headline, makeCardBlob, shareResult,
  whatsappUrl, facebookUrl, downloadCard,
} from './share.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};

// The canvas only asks for a web font once it draws with it: load both now so the first
// Bangla name over a crook isn't drawn in a fallback face.
document.fonts?.load('700 16px "NE Bangla"', 'ফেরাউন').catch(() => {});
document.fonts?.load('800 16px "NE Display"', 'A').catch(() => {});

const screens = ['menu', 'heroSelect', 'quick', 'howto', 'pause', 'over'];
function show(id) {
  for (const s of screens) $(s).classList.toggle('hidden', s !== id);
  if (id === 'heroSelect' && !history.state?.heroSelect) history.pushState({ heroSelect: true }, ''); // see heroBack()
  const playing = id === null;
  $('hud').classList.toggle('hidden', !playing && id !== 'pause');
  $('playBadge').classList.toggle('hidden', !playing && id !== 'pause');
  if (id === 'over') stopMusic();
  else if (id === null) playMusic('game');
  else if (id === 'menu' || id === 'howto' || id === 'heroSelect' || id === 'quick') playMusic('menu');
}

// Set when the page was opened from a shared link (see readLink).
let challenge = null; // { score, k, mode } from ?c=&k=&m=
let quickMode = null; // mode the #quick screen's PLAY button starts

// One delegated listener for menu button clicks (tap sound).
document.addEventListener('click', (e) => {
  if (e.target.closest('.panel button')) playSound('tap');
});

// ----- HUD
const hud = {
  locked: $('locked'), score: $('score'), combo: $('combo'),
  comboBar: $('comboBar'), time: $('time'), gotIn: $('gotIn'),
};
const lastHud = {};
function setText(el, key, v) { if (lastHud[key] !== v) { lastHud[key] = v; el.textContent = v; } }
function onHud(g) {
  setText(hud.score, 'score', fmt(g.score));
  const m = g.combo > 1 ? t('comboHud', { n: g.combo, m: g.multiplier() }) : '';
  setText(hud.combo, 'combo', m);
  const left = `${Math.round(g.comboLeft() * 100)}%`;
  if (lastHud.comboBar !== left) { lastHud.comboBar = left; hud.comboBar.style.width = left; }
  // both modes: the clock before Hasina comes (0 from then on)
  setText(hud.time, 'time', fmt(Math.max(0, Math.ceil(g.clock))));
  if (g instanceof LassoGame) setText(hud.locked, 'locked', fmt(g.locked));
  else setText(hud.gotIn, 'gotIn', fmt(g.gotIn));
  if (g.mode === 'playing') {
    playMusic(g.enemies.some((e) => e.def.tier === 1) ? 'boss' : 'game');
  }
}

let bannerTimer;
function onBanner(title, sub) {
  $('bannerTitle').textContent = title;
  $('bannerSub').textContent = sub || '';
  const b = $('banner');
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('show'), 1800);
}

/** Save a run's score if it beats the stored best. Returns [isRecord, previousBest]. */
// 'kto-best' (wave-based Kick 'Em) and 'kto-best-lasso' (Catch 'Em with lives, no clock) hold
// scores of older rules that can't be compared with today's 45-second runs.
const bestKey = (m) => (m === 'lasso' ? 'kto-best-catch' : 'kto-best-rush');
function saveBest(score, wave) {
  const best = store.get(bestKey(mode), { score: 0, wave: 0 });
  const isRecord = score > best.score;
  if (isRecord) store.set(bestKey(mode), { score, wave });
  return [isRecord, best];
}

function onGameOver(s) {
  const [isRecord, best] = saveBest(s.score, s.wave);
  if (isRecord) playSound('record');
  $('overScore').textContent = fmt(s.score);
  $('overRecord').classList.toggle('hidden', !isRecord);
  lastResult = s;
  lastBest = Math.max(best.score, s.score);
  renderOver();
  show('over');
  updateBest();
}

let lastBest = 0;

/** Regenerate the card preview, debounced (language / art changes batch up). */
let cardTimer = 0;
let cardGen = 0;
let cardUrl = '';
let cardBlob = null; // the preview PNG, reused by the share button
function scheduleCardPreview() {
  clearTimeout(cardTimer);
  cardTimer = setTimeout(renderCardPreview, 120);
}
async function renderCardPreview() {
  const img = $('cardPreview');
  cardBlob = null;
  if (!lastResult) { img.classList.add('hidden'); return; }
  const gen = ++cardGen;
  try {
    const blob = await makeCardBlob(lastResult, 'post');
    if (gen !== cardGen) return; // superseded by a newer render
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardBlob = blob;
    cardUrl = URL.createObjectURL(blob);
    img.src = cardUrl;
    img.classList.remove('hidden');
  } catch { img.classList.add('hidden'); }
}

function renderOver() {
  const s = lastResult;
  if (!s) return;
  const title = $('overTitle');
  title.classList.remove('good', 'bad');
  $('overHeadline').textContent = headline(s);
  const vs = $('overVs');
  if (challenge && challenge.mode === s.mode) {
    const beaten = s.score > challenge.score;
    vs.textContent = beaten ? t('vsWin', { score: challenge.score }) : t('vsLose', { score: challenge.score });
    vs.className = beaten ? 'vs win' : 'vs lose';
  } else {
    vs.className = 'vs hidden';
  }
  if (s.mode === 'lasso') {
    title.textContent = s.won ? t('lWinTitle') : t('lLostTitle');
    title.classList.add(s.won ? 'good' : 'bad');
    $('overRank').classList.add('hidden'); // no titles after a run (user, 2026-12-06)
    $('overReason').textContent = s.won ? t('lWinReason') : t('lOverEscaped');
    $('overStats').innerHTML = [
      ['sLocked', fmt(s.locked)], ['sLevel', fmt(s.level)],
      ['sHasina', t(s.won ? 'sHasinaJailed' : 'sHasinaAway')], ['sBest', fmt(lastBest)],
    ].map(([k, v]) => `<div><span>${t(k)}</span><b>${v}</b></div>`).join('');
  } else {
    // Kick 'Em "Kick Rush": the run ended with Hasina kicked out (win) or in (loss)
    title.textContent = s.won ? t('kRushWin') : t('kRushLose');
    title.classList.add(s.won ? 'good' : 'bad');
    // the hint line: what to go for next time
    $('overReason').textContent = !s.won ? (s.gang ? t('kLoseGang', { n: s.gang }) : t('kLoseSolo'))
      : s.nextStar ? t('kNextStar', { n: s.nextStar }) : t('kAllStars');
    // the pill shows the stars only: earned ⭐, missed ☆
    const stars = '⭐'.repeat(s.stars ?? 0) + '☆'.repeat(Math.max(0, 3 - (s.stars ?? 0)));
    $('overRank').textContent = stars;
    $('overRank').classList.remove('hidden');
    $('overStats').innerHTML = [
      ['sKicked', fmt(s.caught)], ['sGotIn', fmt(s.gotIn)],
      ['sHasina', t(s.won ? 'sHasinaOut' : 'sHasinaIn')], ['sBest', fmt(lastBest)],
    ].map(([k, v]) => `<div><span>${t(k)}</span><b>${v}</b></div>`).join('');
  }
  scheduleCardPreview();
}

// One game per mode on the same canvas; only the active one draws and takes input.
const hooks = { onHud, onBanner, onGameOver };
const games = { classic: new Game($('game'), hooks), lasso: new LassoGame($('game'), hooks) };
let mode = store.get('kto-mode', 'lasso'); // Catch 'Em is the main mode
if (!games[mode]) mode = 'lasso';
let game = games[mode];
games.lasso.active = mode === 'lasso';
games.classic.active = mode === 'classic';
window.__game = game; // handy for debugging from the console
let lastResult = null;

function setMode(m) {
  if (!games[m]) return;
  if (game !== games[m]) {
    game.active = false;
    game.mode = 'menu';
    game.reset();
    game = games[m];
    game.active = true;
    game.last = performance.now();
    window.__game = game;
  }
  mode = m;
  store.set('kto-mode', m);
  document.body.dataset.mode = m;
  for (const k of Object.keys(lastHud)) delete lastHud[k];
}

function updateBest() {
  const best = store.get(bestKey('classic'), { score: 0 });
  const bestL = store.get(bestKey('lasso'), { score: 0, wave: 0 });
  const lines = [];
  if (best.score) lines.push(t('best', { score: best.score }));
  if (bestL.score) lines.push(t('bestLasso', { score: bestL.score, wave: bestL.wave }));
  $('bestLine').innerHTML = lines.length ? lines.join('<br>') : t('noBest');
}

function play(heroId = selectedHero) {
  unlockAudio();
  store.set('kto-hero', heroId);
  show(null);
  game.start(heroId);
}

let selectedHero = store.get('kto-hero', 'farmer');
if (!HEROES[selectedHero]) selectedHero = Object.keys(HEROES)[0];

function renderHeroes() {
  $('heroGrid').innerHTML = Object.entries(HEROES).map(([id, def]) => {
    const spr = getSprite(def, 'ready');
    const face = spr ? `<img src="${spr.src}" alt="">` : def.emoji;
    const style = spr ? '' : ` style="background:${def.color}"`;
    return `<button class="heroCard${id === selectedHero ? ' selected' : ''}" data-hero="${id}">
      <span class="face"${style}>${face}</span>
      <span class="nm">${t(`hero.${id}`)}</span>
      <span class="ds">${t(`heroDesc.${id}`)}</span>
    </button>`;
  }).join('');
}
$('heroGrid').onclick = (e) => {
  const b = e.target.closest('[data-hero]');
  if (!b) return;
  selectedHero = b.dataset.hero;
  store.set('kto-hero', selectedHero);
  renderHeroes();
};
$('heroGrid').ondblclick = (e) => {
  const b = e.target.closest('[data-hero]');
  if (!b) return;
  selectedHero = b.dataset.hero;
  store.set('kto-hero', selectedHero);
  play(selectedHero);
};

// ----- buttons
$('playBtn').onclick = () => { unlockAudio(); setMode('classic'); renderHeroes(); show('heroSelect'); };
$('playLassoBtn').onclick = () => { unlockAudio(); setMode('lasso'); renderHeroes(); show('heroSelect'); };
$('startBtn').onclick = () => play(selectedHero);
$('againBtn').onclick = () => play(selectedHero);
$('howBtn').onclick = () => show('howto');
$('howBack').onclick = () => show('menu');
function toMenu() {
  // Quitting mid-run still counts towards the high score.
  if (['playing', 'paused'].includes(game.mode)) saveBest(game.score, game.wave);
  game.mode = 'menu'; game.reset(); show('menu'); updateBest();
}
$('menuBtn').onclick = toMenu;
// Hero select → start screen: the Back button, Escape, and the phone's back gesture (opening the
// picker pushes a history entry, so "back" closes it instead of leaving the game).
function heroBack() {
  if ($('heroSelect').classList.contains('hidden')) return;
  if (history.state?.heroSelect) { history.back(); return; } // popstate below shows the menu
  toMenu();
}
$('heroBackBtn').onclick = heroBack;
window.addEventListener('popstate', () => { if (!$('heroSelect').classList.contains('hidden')) toMenu(); });
$('quitBtn').onclick = toMenu;
$('pauseBtn').onclick = () => { game.pause(); show('pause'); };
$('resumeBtn').onclick = () => { game.resume(); show(null); };

// Two sound buttons (HUD + start screen) share one mute state.
const muteBtns = [$('muteBtn'), $('menuMute')];
const syncMute = () => { for (const b of muteBtns) b.textContent = isMuted() ? '🔇' : '🔊'; };
for (const b of muteBtns) b.onclick = () => { setMuted(!isMuted()); unlockAudio(); syncMute(); };
syncMute();

// ----- share buttons (system sheet / WhatsApp / Facebook / story download)
async function shareFromOver() {
  if (!lastResult) return;
  const result = await shareResult(lastResult, cardBlob);
  if (result === 'downloaded') onBanner(t('savedImg'), t('copiedSub'));
}
$('shareBtn').onclick = shareFromOver;
$('cardPreview').onclick = shareFromOver; // tapping the card shares it too
$('waBtn').onclick = () => lastResult && window.open(whatsappUrl(lastResult), '_blank', 'noopener');
$('fbBtn').onclick = () => lastResult && window.open(facebookUrl(lastResult), '_blank', 'noopener');
$('storyBtn').onclick = async () => {
  if (!lastResult) return;
  try { await downloadCard(lastResult, 'story'); onBanner(t('savedImg'), ''); } catch { /* ignore */ }
};
$('heroChangeBtn').onclick = () => { setMode(mode); renderHeroes(); show('heroSelect'); };

// ----- challenge / instant-play links (?c=&k=&m= or ?play=)
function readLink() {
  const q = new URLSearchParams(location.search);
  const c = parseInt(q.get('c'), 10);
  if (Number.isFinite(c)) {
    const k = parseInt(q.get('k'), 10);
    challenge = {
      score: Math.min(CONFIG.share.maxChallengeScore, Math.max(0, c)),
      k: Number.isFinite(k) ? Math.min(999, Math.max(0, k)) : 0,
      mode: q.get('m') === 'lasso' ? 'lasso' : 'classic',
    };
    quickMode = challenge.mode;
  } else if (q.get('play') === 'classic' || q.get('play') === 'lasso') {
    quickMode = q.get('play');
  }
  // A reload shows the normal menu instead of replaying the link.
  if (challenge || quickMode) history.replaceState(null, '', location.pathname);
  return !!(challenge || quickMode);
}

function renderQuick() {
  $('quickText').innerHTML = challenge
    ? t('challenge', { score: challenge.score, k: challenge.k, mode: t(challenge.mode === 'lasso' ? 'modeLasso' : 'modeClassic') })
    : t('tagline');
}
function startQuickPlay() {
  unlockAudio();
  setMode(quickMode || 'lasso');
  play(selectedHero);
}
$('quickPlay').onclick = startQuickPlay;
$('quickMenu').onclick = () => show('menu');

// keyboard (desktop)
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !$('heroSelect').classList.contains('hidden')) { heroBack(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.mode === 'playing') { game.pause(); show('pause'); } else if (game.mode === 'paused') { game.resume(); show(null); }
  }
  if (e.code === 'Enter') {
    if (!$('heroSelect').classList.contains('hidden')) play(selectedHero);
    else if (!$('menu').classList.contains('hidden')) { renderHeroes(); show('heroSelect'); }
    else if (!$('quick').classList.contains('hidden')) startQuickPlay();
    else if (!$('over').classList.contains('hidden')) play(selectedHero);
  }
});

// auto-pause when app goes to background
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'playing') { game.pause(); show('pause'); }
});

// ----- start/end screen motion: specks drifting up (look only; CSS animates them), in the
// studio's red and white with a little gold
{
  const colors = ['#ff3b3b', '#ffffff', '#ffd34d', '#ff8a8a'];
  const specks = () => Array.from({ length: 22 }, (_, i) => {
    const size = 4 + Math.random() * 7;
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;`
      + `background:${colors[i % colors.length]};--sway:${(Math.random() * 80 - 40).toFixed(0)}px;`
      + `animation-duration:${(7 + Math.random() * 8).toFixed(1)}s;animation-delay:${(-Math.random() * 15).toFixed(1)}s"></i>`;
  }).join('');
  for (const el of document.querySelectorAll('.motes')) el.innerHTML = specks();
}

// ----- language: static text (data-i18n), how-to tables, dynamic lines
function applyLang() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.innerHTML = t(el.dataset.i18n);
  $('lRules').innerHTML = t('lRules').map((li) => `<li>${li}</li>`).join('');
  $('rules').innerHTML = t('kRules').map((li) => `<li>${li}</li>`).join('');
  $('roster').innerHTML = [1, 2, 3].map((tier) => {
    const note = t(`tierNote${tier}`); // what the tier means in each mode
    const rows = Object.entries(CHARACTERS).filter(([, c]) => c.tier === tier).map(([k, c]) => {
      const spr = getSprite(c, 'idle'); // falls back to the walk pose
      const face = spr ? `<img src="${spr.src}" alt="">` : c.emoji;
      const style = spr ? '' : ` style="background:${c.color}"`;
      return `<div class="row"><span class="face"${style}>${face}</span>
      <span class="nm">${t(`char.${k}`)}<small>${t(`trait.${k}`)}</small></span>
      <b>${fmt(c.points)} <small>${t('pts')}</small></b></div>`;
    }).join('');
    return `<div class="tier t${tier}"><div class="tierHead"><span>${t(`tier${tier}`)}</span><em>${note}</em></div>${rows}</div>`;
  }).join('');
  for (const k of Object.keys(lastHud)) delete lastHud[k];
  updateBest();
  renderOver();
  renderQuick();
  renderHeroes();
}

// Re-render sprite-based HTML once art has loaded (batched to one frame).
let artRefresh = 0;
preloadImages(() => {
  cancelAnimationFrame(artRefresh);
  artRefresh = requestAnimationFrame(() => applyLang());
});
const fromLink = readLink(); // parses ?c/?play first so applyLang can use it
setMode(mode);
applyLang();
show(fromLink ? 'quick' : 'menu');

// ----- PWA: install prompt + service worker
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('installBtn').classList.remove('hidden');
});
$('installBtn').onclick = async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('installBtn').classList.add('hidden');
};
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (isIOS && !standalone) $('iosHint').classList.remove('hidden');

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // updateViaCache 'none': the browser always asks the server for a new sw.js (never the HTTP
  // cache), so a deploy is picked up on the next visit; sw.js then reloads the page itself.
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`sw.js?v=${BUILD}`, { updateViaCache: 'none' })
      .then((reg) => reg.update()) // look for a new release on every visit, not just once a day
      .catch(() => {});
  });
  // A new release took over this page: reload once so the new code runs right away.
  // (Skipped on the very first install, when there was no previous version.)
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
}
