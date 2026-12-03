// The two sheets the stage 1 printer makes, and the picture each can be taken away as.
// By keyboard and mouse: the first three rooms are played, Mika says the report is printing, and it comes up once. The
// picture is saved as a 1280 by 720 PNG, the printer keeps a copy, work that Tomo did earns no report, and Reviewer 2's
// decision comes as a letter. On a phone: the picture goes to the share sheet from the tap itself, upright and on its side.
const open = require('./lib.js'), { chromium, devices } = require('playwright'), fs = require('fs');
const size = file => { const b = fs.readFileSync(file); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20) + ' ' + (b.slice(1, 4).toString() === 'PNG' ? 'png' : 'not png'); };
(async () => {
  const [,, indexPath, outDir] = process.argv;
  const h = await open(indexPath, outDir), { key, wait, shot, ph, at, door, talk, until, settle, p } = h;
  const ev = name => p.evaluate(n => __game.track.log.filter(e => e.name === n).map(e => e.props), name);
  const sc = fn => p.evaluate(f => __game.scenes.papers.dbg[f](), fn);
  const up = async () => { for (let i = 0; i < 60 && !(await h.scene() === 'papers' && await sc('ready')); i++) await wait(100); await wait(300); };
  const hall = async () => { for (let i = 0; i < 60 && await h.scene() !== 'corridor'; i++) await wait(100); await wait(500); };
  const click = async id => { const r = await p.locator('#screen').boundingBox(), bt = (await sc('buttons')).find(q => q.id === id); await p.mouse.click(r.x + bt.at[0] * r.width / 320, r.y + bt.at[1] * r.height / 180); };
  const saves = async (how, act) => { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), act()]); const f = outDir + '/' + how + '-' + dl.suggestedFilename(); await dl.saveAs(f); await wait(300); return dl.suggestedFilename() + ' ' + size(f); };

  /* the first three rooms, as tests/stage1.js plays them */
  await key('Space'); await wait(3600); await settle('mika');
  await door(292, 'droplets'); await until('droplets', 'config'); await key('Space'); await wait(7600); await talk('droplets fail');
  await key('Space'); await wait(300); await key('ArrowRight'); await key('ArrowDown'); await key('Space'); await wait(7600); await talk('droplets pass'); await key('Space'); await wait(1400);
  console.log('after one room: sheets', JSON.stringify(await p.evaluate(() => __game.kits.make.papers())), '| chapters counted', (await ev('chapter_finished')).length);
  await door(496, 'cliff'); await until('cliff', 'cut'); await key('Space'); await wait(600); await talk('cliff cutres'); await key('Space'); await wait(500); await talk('cliff test brief');
  await key('Space'); await wait(5200); await talk('cliff pass'); await key('Space'); await wait(1400);
  const width = await p.evaluate(() => __game.cv.width);
  await door(820, 'qc'); await until('qc', 'set'); await key('Space'); await wait(500); await talk('qc fail');
  await key('Space'); await wait(300); await key('ArrowDown', 2); await key('ArrowRight'); await key('Space'); await wait(500); await talk('qc pass'); await key('Space'); await wait(1400);

  /* back in the corridor: one box from Mika, with the player's own number in it, and then the sheet */
  const kept = await p.evaluate(() => __game.fmt(__game.state.qc.kept)), line = await h.said();
  console.log('back from the gate: scene', await h.scene(), '| Mika speaks', await h.talking(), '| on the intercom', /on the intercom/.test(line), '| says how many were kept', line.indexOf(kept) >= 0, '| in one box', await p.evaluate(() => __game.pages(__game.kits.make.LINES.report[0]()).length === 1));
  await shot('p_mika');
  for (let i = 0; i < 20 && await h.scene() !== 'papers' && await p.evaluate(() => __game.going() !== 'papers'); i++) { await key('Space'); await wait(150); }
  await up(); await shot('p_report');
  console.log('the sheet: scene', await h.scene(), '| which', await ph('papers'), '| buttons', (await sc('buttons')).map(q => q.label).join(', '), '| kept in the save', JSON.stringify(await p.evaluate(() => __game.state.papers)),
    '| notebook', await p.locator('#nb-room').textContent(), '| screen as it was', await p.evaluate(w => __game.cv.width === w, width));
  console.log('counted: chapter_finished', JSON.stringify(await ev('chapter_finished')).replace(/"(project|rooms_done|stars|touch|game_version)":[^,}]+,?/g, ''), '| paper_shown', (await ev('paper_shown')).map(e => e.kind + (e.first ? ' first' : '')).join(', '));
  /* the picture, by mouse and then by keyboard */
  console.log('SAVE THE PICTURE by mouse:', await saves('mouse', () => click('share')), '| marker now on', (await sc('buttons'))[await sc('sel')].label);
  /* a second press within half a second of the first is taken for a slip, so this one waits */
  await wait(800); await key('ArrowLeft'); console.log('and by keyboard:', await saves('key', () => p.keyboard.press('Space')), '| still on the sheet', await h.scene() === 'papers');
  console.log('counted: paper_shared', (await ev('paper_shared')).map(e => e.kind + ' ' + e.how).join(', '));
  await wait(300); await key('Space'); await hall();
  console.log('CARRY ON: scene', await h.scene(), '| at the gate', Math.abs(await h.dbg('heroX') - 820) < 3, '| Mika has more to say', await h.dbg('busy'));
  /* the gate a second time: no second report */
  await door(820, 'qc'); await wait(400); await key('Escape'); await hall();
  console.log('the gate again: scene', await h.scene(), '| busy', await h.dbg('busy'), '| chapters counted', (await ev('chapter_finished')).length);

  /* the printer keeps a copy, and is still a printer */
  await at(1504); await key('Space'); await wait(300);
  console.log('the printer: asks', await h.dbg('asking')); await shot('p_printer');
  await key('Space'); await up();
  console.log('READ IT, the answer the marker starts on: scene', await h.scene(), '| which', await ph('papers'), '| buttons', (await sc('buttons')).length);
  await key('Escape'); await hall();
  console.log('Esc: scene', await h.scene(), '| at the printer', Math.abs(await h.dbg('heroX') - 1504) < 3);
  await key('Space'); await wait(300); await key('ArrowRight'); await key('Space'); await wait(400);
  console.log('POKE THE PRINTER:', (await h.said()).slice(0, 8), '| speaking', await h.talking()); await settle();
  console.log('the printer counts as found:', await p.evaluate(() => !!__game.state.eggs.printer));

  /* a room that Tomo ran: no report, and nothing in the tray */
  await p.evaluate(() => { const s = __game.state; s.papers = null; s.rooms.cliff = { done: true, stars: 0, by: 'student' }; __game.go('corridor', { from: 'qc' }); }); await wait(1500);
  console.log('Tomo ran the Cliff: busy', await h.dbg('busy'), '| sheets', JSON.stringify(await p.evaluate(() => __game.kits.make.papers())));
  await at(1504); await key('Space'); await wait(300); console.log('and the printer: asks', await h.dbg('asking'), '| speaks', await h.talking()); await settle();
  await p.evaluate(() => { const s = __game.state; s.papers = { report: true }; s.rooms.cliff = { done: true, stars: 3 }; __game.hall.summon(['soup', 'doublet']); __game.save(); });

  /* Reviewer 2: four of five, and the decision comes as a letter */
  await door(1776, 'review'); await until('review', 'ask'); await wait(500);
  const ans = [0, 2, 1, 1, 0];
  const answer = async wrong => { for (let i = 0; i < 5 && await ph('review') !== 'verdict'; i++) { await wait(450); await key('ArrowDown', wrong(i) ? (ans[i] + 1) % 3 : ans[i]); await key('Space'); await wait(300); for (let k = 0; k < 10 && await ph('review') === 'reply'; k++) { await key('Space'); await wait(150); } } };
  await answer(i => i === 2); await wait(600); await key('Space', 2); await up(); await shot('p_letter');
  console.log('the letter: scene', await h.scene(), '| which', await ph('papers'), '| decision', await sc('decision'), '| buttons', (await sc('buttons')).map(q => q.label).join(', '), '| notebook', await p.locator('#nb-room').textContent());
  console.log('its picture:', await saves('letter', () => click('share')));
  await wait(300); await key('ArrowLeft'); await key('Space'); await up();
  console.log('TURN OVER by keyboard:', await ph('papers'), '| picture ready', await sc('ready'), '| notebook', await p.locator('#nb-room').textContent());
  await click('turn'); await up(); console.log('and by mouse:', await ph('papers'));
  await click('go'); await hall();
  console.log('CARRY ON: scene', await h.scene(), '| at the reviewer', Math.abs(await h.dbg('heroX') - 1776) < 3, '| review', JSON.stringify(await p.evaluate(() => __game.state.rooms.review)));
  await settle();
  /* a worse go at the review: the letter says what was decided this time, and the printer keeps the best */
  await door(1776, 'review'); await until('review', 'ask'); await wait(500);
  await answer(i => i === 1 || i === 3); await wait(600); await key('Space', 2); await up();
  console.log('a worse review: decision', await sc('decision'), '| on file', JSON.stringify(await p.evaluate(() => __game.state.rooms.review.stars)));
  await key('Escape'); await hall(); await settle();
  await at(1504); await key('Space'); await wait(300); await key('Space'); await up();
  console.log('the printer has: which', await ph('papers'), '| decision', await sc('decision'), '| sheets', JSON.stringify(await sc('has')));
  await key('Escape'); await hall(); await settle();
  /* rejected: no letter */
  await door(1776, 'review'); await until('review', 'ask'); await wait(500);
  await answer(() => true); await wait(600);
  for (let i = 0; i < 6 && await h.talking(); i++) { await key('Space'); await wait(150); }
  await key('Escape'); await hall();
  console.log('rejected: scene', await h.scene(), '| letters shown', (await ev('paper_shown')).filter(e => e.kind === 'letter' && e.first).length, '| review still', JSON.stringify(await p.evaluate(() => __game.state.rooms.review.stars)));
  console.log('the name in any event:', await p.evaluate(() => JSON.stringify(__game.track.log).indexOf(__game.you()) >= 0));
  const errs = h.errs.slice(); await h.b.close();

  /* ---------- a phone: the share sheet, from the tap itself ---------- */
  const b = await chromium.launch();
  const phone = async (name, turned) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(sc => {
      window.CYTESEEING_UPRIGHT = true;
      if (!localStorage.getItem('cyteseeing-profile-v1')) localStorage.setItem('cyteseeing-profile-v1', JSON.stringify({ name: 'ARI', scenario: sc, sound: false, metVera: true }));
      /* a phone's share sheet, written down in place of being shown */
      window.__shared = []; window.__fails = null;
      navigator.canShare = d => !!(d && d.files && d.files.length);
      navigator.share = d => { window.__shared.push({ files: d.files.map(f => f.name + ' ' + f.type + ' ' + (f.size > 10000 ? 'over 10 kB' : 'small')), text: d.text, inTap: !!(navigator.userActivation && navigator.userActivation.isActive) });
        return window.__fails ? Promise.reject(Object.assign(new Error('no'), { name: window.__fails })) : Promise.resolve(); };
    }, process.env.SCEN || 'response');
    const q = await ctx.newPage();
    q.on('pageerror', e => errs.push(name + ' PAGEERROR ' + e.message)); q.on('console', m => { if (m.type() === 'error') errs.push(name + ' CONSOLE ' + m.text()); });
    await q.goto('file://' + indexPath + '?debug'); await q.waitForTimeout(1500);
    const w = ms => q.waitForTimeout(ms);
    /* a tap at a place on the game's screen, upright or on its side */
    const tap = async at => { const r = await q.locator('#screen').boundingBox(); if (turned) await q.touchscreen.tap(r.x + r.width - at[1] * r.width / 180, r.y + at[0] * r.height / 320); else await q.touchscreen.tap(r.x + at[0] * r.width / 320, r.y + at[1] * r.height / 180); await w(250); };
    const btn = async id => (await q.evaluate(() => __game.scenes.papers.dbg.buttons())).find(x => x.id === id);
    const shared = () => q.evaluate(() => __shared.length), counted = () => q.evaluate(() => __game.track.log.filter(e => e.name === 'paper_shared').map(e => e.props.how).join(','));
    await q.touchscreen.tap(195, 200); await w(3600);
    await q.evaluate(() => {
      const G = __game, s = G.state; ['droplets', 'cliff', 'qc'].forEach(k => { s.rooms[k] = { done: true, stars: 2 }; });
      s.load = { R: 4500, lanes: 2, singlets: 8100, doublets: 330, rate: 0.036 }; s.calls = { called: 4380, recall: 0.97, empties: 0.012, doublets: 160 }; s.qc = { kept: 3912, junkIn: 12, lost: 30 };
      s.met = true; s.papers = { report: true }; G.save();
    });
    if (turned) { await q.evaluate(() => __game.turn(true)); await w(600); }
    await q.evaluate(() => __game.go('papers', { kind: 'report', back: { from: 'qc' } }));
    for (let i = 0; i < 60 && !(await q.evaluate(() => __game.scene() === 'papers' && __game.scenes.papers.dbg.ready())); i++) await w(100); await w(400);
    await q.screenshot({ path: outDir + '/p_' + name + '.png' });
    console.log(name + ': the button says', (await btn('share')).label);
    await tap((await btn('share')).at); await w(300);
    const s = (await q.evaluate(() => __shared))[0] || {};
    console.log(name + ': a tap on it: handed to the share sheet', await shared(), '| file', (s.files || []).join(';'), '| from the tap itself', s.inTap, '| with the address', /docs\.nygen\.io\/CyteSeeing/.test(s.text || ''), '| counted', await counted());
    if (turned) { await q.close(); await ctx.close(); return; }
    /* the ACT pad, with the marker on the button */
    await w(700); await q.evaluate(() => __game.press('left')); await w(200);
    await q.locator('[data-key="a"]:visible').first().tap(); await w(400);
    console.log(name + ': the ACT pad: handed over', await shared(), '| still on the sheet', await q.evaluate(() => __game.scene()) === 'papers');
    /* the player backs out of the share sheet: nothing is counted and nothing is saved in its place */
    await w(700); await q.evaluate(() => { window.__fails = 'AbortError'; __game.press('left'); }); await w(200);
    let fell = 0; q.on('download', () => { fell++; });
    await tap((await btn('share')).at); await w(500);
    console.log(name + ': backed out: asked', await shared(), '| counted', await counted(), '| saved as a file instead', fell);
    /* a share sheet that fails: the picture is saved as a file */
    await q.evaluate(() => { window.__fails = 'NotAllowedError'; }); await w(300);
    await tap((await btn('share')).at); await w(900);
    console.log(name + ': share sheet fails: saved as a file instead', fell, '| counted', await counted());
    await w(700); await tap((await btn('go')).at); for (let i = 0; i < 40 && await q.evaluate(() => __game.scene()) !== 'corridor'; i++) await w(150);
    console.log(name + ': a tap on CARRY ON: scene', await q.evaluate(() => __game.scene()));
    await ctx.close();
  };
  await phone('phone', false);
  await phone('sideways', true);
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
})();
