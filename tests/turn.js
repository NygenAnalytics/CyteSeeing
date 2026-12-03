// An upright phone with the game turned on its side (G.turn, js/engine/main.js): the button under the screen lays the
// game along the long side of the phone. Checked on two phones: the screen grows, the thumb pads stand at its ends,
// a tap lands where the finger is (a parcel is read and taken by taps alone), a pad button walks the map, turning the
// phone for real hands over to the ordinary sideways layout and back, and UPRIGHT undoes it.
// And the start of a new player on a phone: the game is the first thing on the page, with the header's buttons under
// it; START lays the game on its side by itself and says so for a few seconds; UPRIGHT puts it back for good. On a
// tablet, a phone held sideways and a desktop, and where the page asks for it, START leaves the game as it stands.
const { chromium, devices } = require('playwright');
(async () => {
  const [,, indexPath, outDir] = process.argv, b = await chromium.launch(), errs = [];
  const run = async (name, dev) => {
    const ctx = await b.newContext({ ...dev }), p = await ctx.newPage(), wait = ms => p.waitForTimeout(ms);
    p.on('pageerror', e => errs.push(name + ' PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(name + ' CONSOLE ' + m.text()); });
    /* a new player who has already heard Vera, so that the bay is quiet */
    await ctx.addInitScript(() => { if (!localStorage.getItem('cyteseeing-profile-v1')) localStorage.setItem('cyteseeing-profile-v1', JSON.stringify({ name: '', scenario: null, sound: false, metVera: true })); });
    await p.goto('file://' + indexPath + '?debug'); await wait(1500);
    const turned = () => p.evaluate(() => document.documentElement.classList.contains('turned'));
    const box = () => p.locator('#screen').boundingBox();
    /* a point of the game's 320 by 180 screen as a point of the page, whichever way the screen lies */
    const tap = async (gx, gy) => { const r = await box(), t = await turned(); const pt = t ? [r.x + r.width - gy * r.width / 180, r.y + gx * r.height / 320] : [r.x + gx * r.width / 320, r.y + gy * r.height / 180]; await p.touchscreen.tap(pt[0], pt[1]); await wait(170); };
    const scene = () => p.evaluate(() => __game.scene()), hall = (f, a) => p.evaluate(([f, a]) => __game.scenes.corridor.dbg[f](a), [f, a]);
    const size = async () => { const r = await box(), t = await turned(); return Math.round(t ? r.height : r.width) + ' x ' + Math.round(t ? r.width : r.height); };
    const vp = p.viewportSize(), up = await size();
    console.log(name, 'window', vp.width + ' x ' + vp.height, '| upright: screen', up, '| button shown', await p.locator('#btn-turn').isVisible());
    await p.screenshot({ path: `${outDir}/${name}_0_upright.png` });
    await p.locator('#btn-turn').tap(); await wait(500);
    const r = await box(), pads = await p.evaluate(() => [...document.querySelectorAll('.side')].map(e => { const q = e.getBoundingClientRect(); return getComputedStyle(e).display === 'none' ? null : [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }));
    console.log(name, 'turned', await turned(), '| screen', await size(), '(' + (r.height / parseFloat(up)).toFixed(2) + ' times as wide) | inside the window', r.x >= 0 && r.y >= 0 && r.x + r.width <= vp.width + 0.5 && r.y + r.height <= vp.height + 0.5,
      '| pads', pads.every(q => q) ? 'at both ends, ' + Math.min(pads[0][2], pads[0][3]) + ' px across' : 'none', '| pads inside the window', pads.every(q => !q || (q[0] >= 0 && q[1] >= 0 && q[0] + q[2] <= vp.width + 0.5 && q[1] + q[3] <= vp.height + 0.5)),
      '| page scrolls', await p.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 1 && getComputedStyle(document.documentElement).overflow !== 'hidden'));
    await p.screenshot({ path: `${outDir}/${name}_1_turned.png` });
    /* taps land where the finger is: start, a parcel read, the right-hand answer taken */
    await tap(160, 90); for (let i = 0; i < 30 && await scene() !== 'corridor'; i++) await wait(150); await wait(1800);
    for (let i = 0; i < 10 && await hall('busy'); i++) { await tap(160, 150); await wait(150); }
    await hall('at', 176); await wait(300); await tap(226 - await hall('cam'), 110);
    for (let i = 0; i < 30 && !(await hall('asking')); i++) await wait(150);
    await p.screenshot({ path: `${outDir}/${name}_2_label.png` });
    console.log(name, 'a tap on the parcel: label up', await hall('asking'), '| hero at', Math.round(await hall('heroX')));
    await tap(236, 77); await wait(900);
    for (let i = 0; i < 30 && await scene() !== 'campus'; i++) { await tap(160, 150); await wait(200); }
    await wait(900); console.log(name, 'a tap on TAKE THIS PROJECT:', await p.evaluate(() => __game.profile.scenario), '| scene', await scene());
    /* a thumb pad: one press of the right arrow walks to the next plot on the map */
    const at0 = await p.evaluate(() => __game.scenes.campus.dbg.at());
    if (pads.every(q => q)) { await p.locator('.side-r [data-key="right"]').tap(); await wait(1200); console.log(name, 'pad, right arrow: on the map from plot', at0, 'to', await p.evaluate(() => __game.scenes.campus.dbg.at())); }
    else console.log(name, 'pad, right arrow: no pads on this phone');
    await p.screenshot({ path: `${outDir}/${name}_3_map.png` });
    /* the phone really turned: the ordinary sideways layout takes over, and hands back when it is upright again */
    await p.setViewportSize({ width: vp.height, height: vp.width }); await wait(500); const land = [await turned(), await size()];
    await p.setViewportSize(vp); await wait(500);
    console.log(name, 'phone turned for real: turned', land[0], 'screen', land[1], '| upright again: turned', await turned(), 'screen', await size());
    await p.locator('#btn-unturn').tap(); await wait(500);
    console.log(name, 'UPRIGHT: turned', await turned(), '| screen', await size(), '| kept in the profile', await p.evaluate(() => __game.profile.turned), '| events', (await p.evaluate(() => __game.track.log.filter(e => e.name === 'screen_turned').map(e => e.props.on))).join(','));
    await ctx.close();
  };
  await run('iphone', devices['iPhone 13']);
  await run('pixel', devices['Pixel 7']);

  /* a new player, with nothing saved */
  const fresh = async (name, dev, init) => {
    const ctx = await b.newContext({ ...dev }), p = await ctx.newPage(), wait = ms => p.waitForTimeout(ms);
    p.on('pageerror', e => errs.push(name + ' PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(name + ' CONSOLE ' + m.text()); });
    if (init) await ctx.addInitScript(init);
    await p.goto('file://' + indexPath + '?debug'); await wait(1500);
    const turned = () => p.evaluate(() => document.documentElement.classList.contains('turned'));
    const start = async () => { const r = await p.locator('#screen').boundingBox(); if (dev.hasTouch) await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); else await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await wait(900); };
    return { p, wait, turned, start, close: () => ctx.close() };
  };
  for (const [name, dev] of [['iphone', devices['iPhone 13']], ['small', devices['iPhone SE']]]) {
    const { p, wait, turned, start, close } = await fresh(name, dev);
    const land = await p.evaluate(() => { const c = document.getElementById('screen').getBoundingClientRect(), t = document.querySelector('.tools'), q = t.getBoundingClientRect();
      return { top: Math.round(c.top), under: q.top >= c.bottom, inHeader: !!t.closest('.bar'), fits: document.documentElement.scrollWidth <= window.innerWidth, chosen: __game.profile.turned === undefined ? 'nothing' : String(__game.profile.turned) }; });
    console.log(name, 'a new player: screen starts', land.top, 'px down the page | header buttons under the game', land.under && !land.inHeader, '| page no wider than the window', land.fits, '| has chosen', land.chosen);
    await p.screenshot({ path: `${outDir}/${name}_4_landing.png` });
    await start();
    const cue = () => p.evaluate(() => { const c = document.getElementById('turn-cue'), q = c.getBoundingClientRect(); return !c.hidden && q.width > 0 && q.left >= 0 && q.right <= window.innerWidth + 0.5 && q.top >= 0 && q.bottom <= window.innerHeight + 0.5; });
    const r = await p.locator('#screen').boundingBox(), vp = p.viewportSize();
    console.log(name, 'START: turned', await turned(), '| screen', Math.round(r.height) + ' x ' + Math.round(r.width), '| inside the window', r.x >= 0 && r.y >= 0 && r.x + r.width <= vp.width + 0.5 && r.y + r.height <= vp.height + 0.5, '| cue up and inside the window', await cue(),
      '| counted', (await p.evaluate(() => __game.track.log.filter(e => e.name === 'screen_turned').map(e => e.props.on + ' by ' + e.props.by))).join(','), '| kept', await p.evaluate(() => __game.profile.turned));
    await p.screenshot({ path: `${outDir}/${name}_5_cue.png` });
    await wait(3400); for (let i = 0; i < 20 && !(await p.evaluate(() => !!__game.narrating)); i++) await wait(150);
    console.log(name, 'four seconds on: cue up', await cue(), '| Vera speaking', await p.evaluate(() => !!__game.narrating));
    await p.screenshot({ path: `${outDir}/${name}_6_vera.png` });
    /* a tap through the middle of the turned screen goes on */
    const r2 = await p.locator('#screen').boundingBox(); await p.touchscreen.tap(r2.x + r2.width / 2, r2.y + r2.height / 2); await wait(600);
    console.log(name, 'a tap: Vera heard out', await p.evaluate(() => __game.track.log.filter(e => e.name === 'arrivals_briefed').length));
    await p.locator('#btn-unturn').tap(); await wait(500);
    console.log(name, 'UPRIGHT: turned', await turned(), '| kept', await p.evaluate(() => __game.profile.turned));
    await p.reload(); await wait(1500); await start();
    console.log(name, 'START after choosing upright: turned', await turned());
    await close();
  }
  /* where START leaves the game as it stands */
  for (const [name, dev, init] of [['tablet', devices['iPad Mini']], ['phone held sideways', devices['iPhone 13 landscape']], ['desktop', { viewport: { width: 1280, height: 800 } }], ['asked to stay upright', devices['iPhone 13'], () => { window.CYTESEEING_UPRIGHT = true; }]]) {
    const { p, turned, start, close } = await fresh(name, dev, init);
    await start();
    console.log(name + ': START turned it', await turned(), '| scene', await p.evaluate(() => __game.scene()), '| has chosen', await p.evaluate(() => __game.profile.turned === undefined ? 'nothing' : String(__game.profile.turned)),
      '| header buttons in the header', await p.evaluate(() => !!document.querySelector('.tools').closest('.bar')));
    await close();
  }
  /* Restart game keeps "never chose" as it is: the next START on a phone still lays the game down */
  { const { p, wait, turned, start, close } = await fresh('restart', devices['iPhone 13'], () => { window.CYTESEEING_UPRIGHT = true; });
    await start(); await p.evaluate(() => { window.CYTESEEING_UPRIGHT = false; __game.restart(); }); await wait(900);
    const before = await p.evaluate(() => __game.profile.turned === undefined); await start();
    console.log('after Restart game: still never chose', before, '| START turned it', await turned()); await close(); }
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); await b.close();
})();
