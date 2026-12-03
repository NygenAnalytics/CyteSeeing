/* The papers of the core facility: the run report the printer makes when the first three rooms are done, and
   Reviewer 2's decision letter at the end. Each fills the screen as a sheet of paper with the player's own numbers
   on it, and can be taken away as a picture: the sheet is drawn once more at four screen pixels to one, without the
   buttons and with the game's name and address under it, and handed to the phone's share sheet or saved as a file.
   The game sends the picture nowhere: where it goes is the player's doing.
   G.go('papers', { kind: 'report' | 'letter', back: what the hall is told on the way back }). */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;

const SX = 20, SY = 6, SW = 280, SH = 146, BY = 158;
const INK = '#1b2440', FAINT = '#7f8799', RULE = '#cfc7ad', GREEN = '#2e9a68';
const NAMES = { report: 'cyteseeing-run-report.png', letter: 'cyteseeing-decision-letter.png' };
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

let kind, back, sel, shot, sharedAt, decided, due;
/* what goes with a picture that is shared, beside the address */
const SAID = { report: 'My run report from CyteSeeing, a game for learning single-cell analysis.', letter: 'Reviewer 2 has decided. From CyteSeeing, a game for learning single-cell analysis.' };

/* which sheets there are, as the stage has it (hall.js): a run report once the first three rooms are the player's own
   work, a letter once the review is passed */
const has = () => G.kits.make.papers();
/* where the game lives, as it is printed under a picture: the page's own address when it stands on the web by itself (so a
   fork prints its own), or else the one the page names as its home */
function address() {
  let framed = true; try { framed = window.top !== window; } catch (e) {}
  const own = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.host) && !framed;
  const c = document.querySelector('link[rel="canonical"]');
  const url = own ? location.origin + location.pathname.replace(/[^/]*$/, '') : (c && c.href) || G.REPO;
  return { url, short: url.replace(/^https?:\/\//, '').replace(/\/$/, '') };
}
const today = () => { const d = new Date(); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
/* a line of small print that must fit a width: cut at a word, never in one */
function fit(s, w, f) { while (s.length > 4 && G.tw(s, f || 'sm') > w) s = s.slice(0, s.lastIndexOf(' ')); return s; }

/* a rubber stamp: two frames and a word */
function stamp(x, y, w, word, col) {
  R(x, y, w, 17, col); R(x + 1, y + 1, w - 2, 15, C.paper); R(x + 3, y + 3, w - 6, 11, col); R(x + 4, y + 4, w - 8, 9, C.paper);
  T(word, x + w / 2, y + 5, col, { a: 'center', f: 'smb' });
}
function head(col, left, right) {
  R(SX + 2, SY + 2, SW, SH, 'rgba(0,0,0,.45)');
  R(SX, SY, SW, SH, C.paper);
  R(SX, SY, SW, 15, col); R(SX, SY + 15, SW, 1, 'rgba(0,0,0,.25)');
  T(left, SX + 8, SY + 4, C.paper, { f: 'smb' }); T(right, SX + SW - 8, SY + 4, C.paper, { a: 'right', f: 'smb' });
}
const rule = y => { for (let x = SX + 8; x < SX + SW - 8; x += 3) R(x, y, 2, 1, RULE); };
function who(labelA, a, labelB, b) {
  T(labelA, SX + 8, SY + 21, FAINT); T(fit(a, SW - 78), SX + 70, SY + 21, INK);
  T(labelB, SX + 8, SY + 31, FAINT); T(b, SX + 70, SY + 31, INK, { f: 'smb' });
  T(today(), SX + SW - 8, SY + 31, FAINT, { a: 'right' });
  rule(SY + 42);
}

/* the run report: what each of the first three rooms made, in the player's own numbers */
function report() {
  const s = G.state, sc = G.scenario() || {}, r = s.rooms;
  head(C.teal, 'CORE FACILITY', 'RUN REPORT');
  who('PROJECT', (sc.parcel ? sc.parcel + ': ' : '') + (sc.title || ''), 'RUN BY', G.you());
  const load = s.load || {}, calls = s.calls || {}, qc = s.qc || {};
  const rows = [
    ['1-1', 'LOADED', r.droplets, (load.lanes || 1) + (load.lanes > 1 ? ' LANES OF ' : ' LANE OF ') + G.fmt(load.R || 0) + ' CELLS'],
    ['1-2', 'CALLED', r.cliff, G.fmt(calls.called || 0) + ' CELLS IN LANE 1'],
    ['1-3', 'KEPT', r.qc, G.fmt(qc.kept || 0) + ' HEALTHY CELLS'],
  ];
  rows.forEach((row, i) => {
    const y = SY + 48 + i * 13;
    T(row[0], SX + 8, y, C.teal, { f: 'smb' }); T(row[1], SX + 32, y, FAINT); T(row[3], SX + 78, y, INK, { f: 'smb' });
    G.stars(SX + SW - 36, y, row[2].stars);
  });
  rule(SY + 87);
  let x = SX + 8;
  const fact = (label, value) => { T(label, x, SY + 93, FAINT); x += Math.ceil(G.tw(label)) + 5; T(value, x, SY + 93, INK, { f: 'smb' }); x += Math.ceil(G.tw(value, 'smb')) + 14; };
  fact('DOUBLETS', ((load.rate || 0) * 100).toFixed(1) + '%');
  fact('EMPTY DROPLETS LET IN', ((calls.empties || 0) * 100).toFixed(1) + '%');
  T('NOT YET PEER REVIEWED. REVIEWER 2 IS WAITING.', SX + 8, SY + 106, FAINT);
  G.face(SX + 8, SY + SH - 24, G.LOOKS.MIKA);
  T('MIKA', SX + 29, SY + SH - 23, INK, { f: 'smb' }); T('CORE FACILITY', SX + 29, SY + SH - 14, FAINT);
  stamp(SX + SW - 84, SY + SH - 25, 76, 'PASSED QC', GREEN);
}

/* the decision letter: what Reviewer 2 made of it */
function letter() {
  const stars = decided || G.state.rooms.review.stars || 1, v = G.kits.make.verdict(stars), sc = G.scenario() || {};
  head(C.coral, 'DECISION LETTER', 'REVIEWER 2');
  who('MANUSCRIPT', sc.title || '', 'AUTHOR', G.you());
  const col = stars === 1 ? C.orange : GREEN;
  T('DECISION', SX + 8, SY + 48, FAINT); T((stars + 2) + ' OF 5 QUESTIONS ANSWERED', SX + SW - 8, SY + 48, FAINT, { a: 'right' });
  T(v.title, SX + 8, SY + 57, col, { f: 'lg' });
  G.stars(SX + SW - 36, SY + 61, stars);
  const lines = G.wrap('"' + v.line.replace(/^REVIEWER 2: /, '') + '"', SW - 20, 'md');
  lines.slice(0, 3).forEach((l, i) => T(l, SX + 8, SY + 77 + i * 11, INK, { f: 'md' }));
  G.face(SX + 8, SY + SH - 24, G.LOOKS['REVIEWER 2']);
  T('REVIEWER 2', SX + 29, SY + SH - 23, INK, { f: 'smb' }); T('ANONYMOUS, AS ALWAYS', SX + 29, SY + SH - 14, FAINT);
  stamp(SX + SW - 84, SY + SH - 25, 76, v.stamp, col);
}

/* the buttons under the sheet: the picture, the other sheet if there is one, and on with the game */
function buttons() {
  const two = has().length > 1, word = canShare() ? 'SHARE THE PICTURE' : 'SAVE THE PICTURE';
  return two ? [['share', 20, 124, word], ['turn', 150, 62, 'TURN OVER'], ['go', 218, 82, 'CARRY ON']] : [['share', 20, 136, word], ['go', 164, 136, 'CARRY ON']];
}
function sheet() {
  R(0, 0, VW, VH, '#0b1122');
  if (kind === 'letter') letter(); else report();
  if (shot) {
    /* under a picture: whose game this is, and where it is */
    const ad = address().short, long = G.tw(ad, 'md') > SW - 76;
    T('CYTESEEING', SX, BY, C.cyan, { f: 'smb' });
    /* an address too long to stand beside the name takes the line under it */
    if (long) T(fit(ad, SW, 'md'), SX, BY + 8, C.fog, { f: 'md' });
    else { T('A GAME FOR LEARNING SINGLE-CELL ANALYSIS', SX, BY + 12, C.mist); T(ad, SX + SW, BY - 4, C.fog, { a: 'right', f: 'md' }); }
    return;
  }
  const bs = buttons();
  bs.forEach((b, i) => {
    const hit = G.button('pp-' + b[0], b[1], BY, b[2], 16, b[3], { primary: b[0] === 'share', focus: sel === i });
    /* the picture is handed over from the tap or the key itself (see below), not from here */
    if (hit && b[0] === 'go') go(); else if (hit && b[0] === 'turn') turn();
  });
}

/* ---------- the picture ---------- */
let blob = null, file = null;
const canShare = () => { try { return !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { return false; } };
/* the sheet as a picture, 1280 by 720: drawn at four screen pixels to one, and the screen put back as it was at once */
function picture() {
  const k = Math.max(1, Math.round(G.cv.width / VW));
  try {
    shot = true; G.setScale(4); sheet();
    const mine = kind;
    G.cv.toBlob(b => { if (!b || mine !== kind || G.scene() !== 'papers') return; blob = b; try { file = new File([b], NAMES[mine], { type: 'image/png' }); } catch (e) { file = null; } }, 'image/png');
  } catch (e) { /* a browser that will not give the picture up: the sheet is still there to look at */ }
  shot = false; G.setScale(k);
}
function saved(how) {
  sharedAt = G.t; sel = buttons().length - 1;
  if (G.track) G.track('paper_shared', { kind, how });
  if (how !== 'share') G.toast('PICTURE SAVED WITH YOUR DOWNLOADS.', 4);
  G.sfx('star');
}
/* hand the picture over. This runs inside the tap or the key press itself: a phone gives its share sheet to nothing else */
function share() {
  if (!blob || G.t - sharedAt < 0.6) return;
  if (canShare()) {
    const mine = kind;
    navigator.share({ files: [file], title: 'CyteSeeing', text: SAID[mine] + ' ' + address().url })
      .then(() => { if (G.scene() === 'papers') saved('share'); }, e => { if (e && e.name !== 'AbortError') download(); });
    return;
  }
  download();
}
function download() {
  try {
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = NAMES[kind]; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    saved('file');
  } catch (e) { G.toast('THE PICTURE COULD NOT BE SAVED HERE.', 4); }
}
/* a tap, a click, a key and the ACT pad, each heard where it happens */
const onShare = () => buttons()[sel][0] === 'share';
function tap(e) {
  const p = G.pos(e), b = buttons().find(q => q[0] === 'share');
  if (p[0] >= b[1] && p[0] <= b[1] + b[2] && p[1] >= BY && p[1] <= BY + 16) share();
}
function pad(e) { if (e.target.closest && e.target.closest('[data-key="a"]') && onShare()) share(); }
/* the action key on the picture's button is taken here, before the game counts it (G.rawKey, core.js) */
function keyed(e) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.repeat || !onShare() || [' ', 'Enter', 'z', 'e'].indexOf(k) < 0) return false;
  share(); return true;
}

function turn() { const all = has(); kind = all[(all.indexOf(kind) + 1) % all.length]; sel = 0; G.sfx('blip'); show(false); }
function go() { G.sfx('door'); G.go('corridor', back || { from: 'printer' }); }
/* a sheet goes up: its page in the notebook, and its picture, which is made at the start of the next frame */
function show(first) {
  G.book.show({
    floor: 'Core facility · The printer', room: kind === 'letter' ? 'The decision letter' : 'The run report', file: 'js/stages/make/papers.js', fileText: 'edit the sheets', fileTail: ' if you would word them differently.',
    goals: [{ id: 'pp-1', text: 'Chapter 1: a dataset in hand' }, { id: 'pp-2', text: 'Chapter 2: clean it, and face Reviewer 2' }],
    notes: [
      { id: 'pp-keep', open: true, html: 'Your work is kept in this browser, so this is a good place to stop. The game picks up where you left it.' },
      { id: 'pp-pic', open: true, html: 'The picture is made here, on your own screen. The game sends it nowhere: sharing it, or not, is up to you.' },
    ],
    term: null, termNote: 'No code on this sheet. The printer in the corridor prints it again whenever you like.',
  });
  G.book.goal('pp-1', true); G.book.goal('pp-2', has().indexOf('letter') >= 0 ? true : null);
  blob = null; file = null; due = true;
  if (G.track) G.track('paper_shown', { kind, first: !!first });
}

G.scenes.papers = {
  phase: () => kind,
  /* for the tests: the sheets there are, whether the picture is ready and how big it is, the decision on the letter, and where the buttons are */
  dbg: { has, ready: () => !!blob, bytes: () => (blob ? blob.size : 0), decision: () => G.kits.make.verdict(decided || G.state.rooms.review.stars || 1).title, buttons: () => buttons().map(b => ({ id: b[0], at: [b[1] + b[2] / 2, BY + 8], label: b[3] })), sel: () => sel },
  enter(a) {
    a = a || {};
    const all = has();
    kind = all.indexOf(a.kind) >= 0 ? a.kind : all[all.length - 1] || 'report';
    back = a.back || null; sel = 0; shot = false; sharedAt = -9;
    /* the letter just handed over is this visit's decision; the printer's copy is the best one on file */
    decided = a.stars || 0;
    show(a.first);
    G.cv.addEventListener('click', tap); document.addEventListener('click', pad); G.rawKey = keyed;
  },
  leave() { G.cv.removeEventListener('click', tap); document.removeEventListener('click', pad); G.rawKey = null; blob = null; file = null; },
  update() {
    if (due) { due = false; picture(); }
    if (G.hit('b')) { go(); return; }
    const n = buttons().length;
    if (G.hit('left')) { sel = (sel + n - 1) % n; G.sfx('tick'); }
    if (G.hit('right')) { sel = (sel + 1) % n; G.sfx('tick'); }
    /* the press that has just handed the picture over moved the marker on: it is not also a press on CARRY ON */
    if (G.hit('a') && G.t - sharedAt > 0.3) { const b = buttons()[sel][0]; if (b === 'go') go(); else if (b === 'turn') turn(); }
  },
  draw() { sheet(); },
};
})();
