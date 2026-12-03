/* Boot: load the pixel fonts, size the screen to a whole-number scale, wire the page buttons, start. */
(function () {
'use strict';
const cv = G.cv, stage = document.getElementById('stage');

/* On an upright phone the screen is a strip near the top of the page, a fifth of the screen. G.turn(true) lays the
   game along the long side of the phone instead, at nearly three times the size, with a thumb pad at each end: the
   player turns the phone, and the page does not have to. It lasts while the phone stays upright; held sideways, the
   page lays itself out that way, as it always did. The choice is kept in the profile: true, false, or not there at
   all for a player who has never chosen. START turns the game for that player (G.turnAtStart), because most of those
   who met the game upright left within seconds; the Upright button puts it back, and that is a choice too. */
let turned = false;
const root = document.documentElement;
function fit() {
  const mq = q => window.matchMedia(q).matches;
  const touch = mq('(hover: none), (pointer: coarse)');
  const turn = !!(G.profile && G.profile.turned) && touch && window.innerHeight > window.innerWidth && !document.fullscreenElement;
  if (turn !== turned) { turned = G.turned = turn; root.classList.toggle('turned', turn); }
  const sideways = mq('(pointer: coarse) and (orientation: landscape) and (max-height: 520px)');
  const full = document.fullscreenElement === stage;
  const lay = stage.parentElement.clientWidth, one = sideways || mq('(max-width: 900px)');
  /* the room the screen may take: everything in full screen, the full height on a phone held
     sideways, the full width on a phone held upright, and beside the notebook on a desktop */
  const fs = getComputedStyle(cv.parentElement), edge = 2 * (parseFloat(fs.paddingLeft) + parseFloat(fs.borderLeftWidth));
  let w, h;
  /* turned: the stage is as wide as the window is tall. Room is kept for a pad at each end, unless that costs the screen too much */
  const long = window.innerHeight - 12, PADS = 2 * (48 + 8);
  if (turned) {
    root.style.setProperty('--turn-w', window.innerHeight + 'px'); root.style.setProperty('--turn-h', window.innerWidth + 'px');
    h = window.innerWidth - 12 - edge; w = long - edge - PADS;
    if (w < h * G.VW / G.VH * 0.75) w = long - edge;
  }
  else if (full) { w = window.innerWidth - 16 - edge; h = window.innerHeight - 16 - edge; }
  else if (sideways) { w = lay - edge; h = window.innerHeight - 6 - edge; }
  else { w = (one ? lay : lay - 18 - 320) - edge; h = touch ? 1e6 : window.innerHeight - 120; }
  /* one game pixel covers a whole number of screen pixels, whatever the display's pixel ratio */
  const dpr = window.devicePixelRatio || 1, room = Math.min(w, h * G.VW / G.VH);
  const exact = room * dpr / G.VW, k = Math.floor(exact);
  let css = k * G.VW / dpr;
  if (k >= 1 && k / exact >= 0.8) { G.setScale(k); cv.style.imageRendering = ''; }
  else {
    /* a whole number would waste a fifth of the space or more: fill it instead, drawn one step
       larger and scaled down, which costs a little sharpness */
    css = Math.max(120, Math.floor(room)); G.setScale(Math.ceil(css * dpr / G.VW)); cv.style.imageRendering = 'auto';
  }
  cv.style.width = css + 'px';
  /* thumb pads only when there is room beside the screen */
  if (turned) {
    const spare = Math.floor((long - (css + edge)) / 2 - 8);
    stage.classList.toggle('no-side', spare < 44); root.style.setProperty('--side', Math.max(44, Math.min(64, spare)) + 'px');
  } else stage.classList.toggle('no-side', sideways && (lay - (css + edge)) / 2 < 76);
}
const cue = document.getElementById('turn-cue');
let cueT = 0;
const uncue = () => { clearTimeout(cueT); cue.hidden = true; };
/* by: 'player' for the two buttons, 'start' when START did it */
G.turn = function (on, by) {
  G.profile.turned = !!on; G.save();
  if (G.track) G.track('screen_turned', { on: !!on, by: by || 'player' });
  uncue();
  fit(); window.scrollTo(0, 0); cv.focus({ preventScroll: true });
};
/* Called as the game starts. Only a phone, only upright, and only for a player who has never chosen. A page that
   wants the game left upright says window.CYTESEEING_UPRIGHT = true before the scripts (the touch tests do). The cue
   stands upright on the page for a few seconds, for the player who has not turned the phone yet. */
G.turnAtStart = function () {
  const phone = window.matchMedia('(hover: none), (pointer: coarse)').matches && window.innerHeight > window.innerWidth && window.innerWidth <= 520;
  if (!phone || document.fullscreenElement || window.CYTESEEING_UPRIGHT || G.profile.turned !== undefined) return false;
  G.turn(true, 'start');
  if (!turned) return false;
  cue.hidden = false; cueT = setTimeout(uncue, 3200);
  return true;
};
document.getElementById('btn-turn').addEventListener('click', () => G.turn(true));
document.getElementById('btn-unturn').addEventListener('click', () => G.turn(false));
window.addEventListener('resize', () => { fit(); if (!turned) uncue(); });

/* On an upright phone the buttons of the header go under the game, so that the game is the first thing on the screen.
   They are the same buttons, moved: on anything wider they stand in the header, as they always did. */
const tools = document.querySelector('.tools'), bar = document.querySelector('.bar');
const narrow = window.matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 520px)');
function shelve() {
  if (narrow.matches) { if (tools.parentElement !== stage.parentElement) stage.insertAdjacentElement('afterend', tools); }
  else if (tools.parentElement !== bar) bar.appendChild(tools);
}
if (narrow.addEventListener) narrow.addEventListener('change', shelve); else if (narrow.addListener) narrow.addListener(shelve);
shelve();
document.addEventListener('fullscreenchange', fit);
fit();

/* full screen, where the browser allows it (F toggles it too) */
const fullBtn = document.getElementById('btn-full');
G.toggleFull = function () {
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* some app views refuse; the game is fine without it */ }
};
if (document.fullscreenEnabled && stage.requestFullscreen) { fullBtn.hidden = false; fullBtn.addEventListener('click', G.toggleFull); }

/* copy the methods section; fall back to selecting it where the clipboard is refused */
const copyBtn = document.getElementById('btn-copy');
copyBtn.addEventListener('click', () => {
  const el = document.getElementById('nb-meth');
  const done = () => { copyBtn.textContent = 'Copied'; setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800); };
  const select = () => { const r = document.createRange(); r.selectNodeContents(el); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); copyBtn.textContent = 'Selected'; setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800); };
  try { navigator.clipboard.writeText(el.textContent).then(done, select); } catch (e) { select(); }
});

document.getElementById('btn-sound').addEventListener('click', () => G.toggleSound());
const reset = document.getElementById('btn-reset');
let armed = 0;
reset.addEventListener('click', () => {
  /* two clicks, because this wipes the save */
  if (Date.now() - armed < 4000) {
    armed = 0; reset.textContent = 'Restart game';
    G.restart();
  } else { armed = Date.now(); reset.textContent = 'Click again to wipe'; setTimeout(() => { if (armed) { armed = 0; reset.textContent = 'Restart game'; } }, 4000); }
});

function boot() {
  G.loadSave();
  document.getElementById('link-repo').href = G.REPO;
  document.querySelector('.logo').textContent = G.NAME.toUpperCase();
  const b = document.getElementById('btn-sound');
  b.textContent = G.state.sound ? 'Sound on' : 'Sound off';
  b.setAttribute('aria-pressed', G.state.sound ? 'true' : 'false');
  fit();
  G.start('title');
  if (/[?&]debug\b/.test(location.search)) window.__game = G;
}

const faces = (window.GAME_FONTS || []).map(f => {
  try { const face = new FontFace(f.family, f.src, { weight: f.weight }); document.fonts.add(face); return face.load(); }
  catch (e) { return Promise.resolve(); }
});
let started = false;
const go = () => { if (!started) { started = true; boot(); } };
Promise.all(faces).then(go, go);
setTimeout(go, 2500);
})();
