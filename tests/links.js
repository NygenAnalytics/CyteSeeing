// A link can open the game at a project and at a stage of it: index.html?project=blood&stage=bureau (js/world/link.js).
// Every link the teaching guide gives, for a new player; the names a link may use; a project or a stage the game does not
// know; a stage that belongs to the other project; a player with work of their own, which no link may cost them; a page
// with no link in it; Restart game; a phone. And the teaching guide itself: served, its links good, nothing asked of
// other sites, and named in the Pages workflow that copies the site.
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const url = process.argv[2], out = process.argv[3], root = path.resolve(__dirname, '..');
  const b = await chromium.launch(), errs = [], away = [];
  const PROFILE = 'cyteseeing-profile-v1', SAVE = 'cyteseeing-save-v1';
  /* a browser of its own for each player: what it holds before the page loads, and the link */
  const open = async (query, store, opts) => {
    const ctx = await b.newContext(opts || { viewport: { width: 1280, height: 800 } });
    await ctx.route(u => u.hostname !== '127.0.0.1', r => { away.push(r.request().url()); r.abort(); });
    if (store) await ctx.addInitScript(s => { if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); } }, store);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(query + ' PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(query + ' CONSOLE ' + m.text()); });
    await p.goto(url + '?debug' + (query ? '&' + query : '')); await p.waitForTimeout(1200);
    return p;
  };
  const wait = (p, ms) => p.waitForTimeout(ms);
  /* START, and wait for the hall to open */
  const start = async (p, tap) => {
    if (tap) { const r = await p.locator('#screen').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); } else await p.keyboard.press('Space');
    for (let i = 0; i < 80 && !(await p.evaluate(() => __game.scene() === 'corridor' && !__game.going())); i++) await wait(p, 100);
    await wait(p, 700);
  };
  const where = p => p.evaluate(() => { const G = __game, r = G.state.rooms, ks = Object.keys(r);
    return { scene: G.scene(), floor: G.state.floor, project: G.profile.scenario || 'none', tomo: ks.filter(k => r[k].by === 'student').length, own: ks.filter(k => r[k].done && !r[k].by).length, stars: G.totalStars() }; });
  const say = w => w.scene + ' ' + w.project + '/' + w.floor + ' tomo ' + w.tomo + ' own ' + w.own + ' stars ' + w.stars;
  const opened = p => p.evaluate(() => __game.track.log.filter(e => e.name === 'link_opened').map(e => e.props));
  const line = p => p.evaluate(() => __game.link.line());
  const toast = p => p.evaluate(() => __game.toast.now());
  const reload = async (p, query) => { await p.goto(url + '?debug' + (query ? '&' + query : '')); await wait(p, 1200); };

  /* ---------- every link of the guide, for somebody who has never played ---------- */
  const LINKS = [['blood', 'core', 'response', 'make'], ['blood', 'cloud', 'response', 'map'], ['blood', 'bureau', 'response', 'who'], ['blood', 'laundry', 'response', 'runs'], ['blood', 'weigh-house', 'response', 'changes'], ['blood', 'gallery', 'response', 'gallery'],
    ['brain', 'core', 'cortex', 'make'], ['brain', 'cloud', 'cortex', 'map'], ['brain', 'bureau', 'cortex', 'who'], ['brain', 'laundry', 'cortex', 'runs'], ['brain', 'yard', 'cortex', 'order'], ['brain', 'gallery', 'cortex', 'gallery']];
  let good = 0; const bad = [];
  for (const [pr, st, project, stage] of LINKS) {
    const q = 'project=' + pr + '&stage=' + st, p = await open(q), said = await line(p);
    const fits = await p.evaluate(t => __game.tw(t, 'sm') <= 312, said || '');
    await start(p);
    const w = await where(p), ev = await opened(p), t = await toast(p);
    /* what the stages before it should have made, all of it by Tomo */
    const need = await p.evaluate(s => { const G = __game, r = G.route(); let n = 0; r.slice(0, r.indexOf(s)).forEach(id => { n += G.STAGES[id].makes.length; }); return n; }, stage);
    const mentor = await p.evaluate(() => __game.scenes.corridor.dbg.busy());
    const ok = said && fits && w.scene === 'corridor' && w.project === project && w.floor === stage && w.tomo === need && w.own === 0 && w.stars === 0 && ev.length === 1 && ev[0].to_project === project && ev[0].to_stage === stage && ev[0].tomo_steps === need
      && ev[0].switched === false && (need ? /TOMO DID THE STAGES BEFORE THIS ONE/.test(t || '') : !t);
    if (ok) good++; else bad.push(q + ' -> ' + say(w) + ' need ' + need + ' line ' + said + ' toast ' + t + ' ev ' + JSON.stringify(ev));
    if (st === 'bureau' && pr === 'blood') { console.log('the title says:', said, '| START:', say(w), '| the mentor speaks', mentor, '| told:', t); await p.locator('#screen').screenshot({ path: out + '/bureau.png' }); }
    if (st === 'yard') console.log('the brain project\'s fifth stage: ' + said + ' | ' + say(w));
    await p.context().close();
  }
  console.log('links of the guide, for a new player: ' + good + ' of ' + LINKS.length + ' open their stage' + (bad.length ? ' | WRONG ' + bad.join(' ; ') : ''));

  /* ---------- what a link may call things, and what it does with a name it does not know ---------- */
  let p = await open('');
  const res = (s, hand) => p.evaluate(([x, h]) => { const l = __game.link.resolve(x, h); return l ? (l.project || 'none') + '/' + (l.stage || 'none') : 'no link'; }, [s, hand || null]);
  const NAMES = [['?stage=2', 'response/map'], ['?project=brain&stage=5', 'cortex/order'], ['?project=blood&stage=5', 'response/changes'], ['?stage=5', 'response/changes'], ['?stage=Weigh-House', 'response/changes'], ['?stage=THE%20CLOUD', 'response/map'],
    ['?stage=marshalling-yard', 'cortex/order'], ['?stage=yard', 'cortex/order'], ['?stage=core-facility', 'response/make'], ['?stage=review', 'response/gallery'], ['?stage=who&project=cortex', 'cortex/who'], ['?project=BLOOD', 'response/none'], ['?PROJECT=blood', 'no link'],
    ['?project=liver&stage=cloud', 'response/map'], ['?project=liver', 'none/none'], ['?stage=sauna', 'none/none'], ['?project=brain&stage=sauna', 'cortex/none'], ['?project=brain&stage=weigh-house', 'cortex/none'], ['?project=blood&stage=yard', 'response/none'],
    ['?stage=bay', 'none/none'], ['?stage=__proto__&project=constructor', 'none/none'], ['?stage=' + 'x'.repeat(5000), 'none/none'], ['?debug', 'no link'], ['', 'no link']];
  const off = []; for (const [s, want] of NAMES) { const got = await res(s); if (got !== want) off.push(s.slice(0, 40) + ' gave ' + got + ', not ' + want); }
  console.log('names: ' + (NAMES.length - off.length) + ' of ' + NAMES.length + ' read as they should' + (off.length ? ' | WRONG ' + off.join(' ; ') : ''));
  console.log('a stage with no project goes to the project in hand: brain player, ?stage=cloud ->', await res('?stage=cloud', 'cortex'), '| and ?stage=weigh-house, which only blood has ->', await res('?stage=weigh-house', 'cortex'));
  /* no link in the address: the title has a tagline, and START is the start it always was */
  console.log('no link: the title says', await line(p), '|', 'START:', (await (async () => { await start(p); return say(await where(p)); })()), '| link_opened', (await opened(p)).length);
  await p.context().close();

  p = await open('project=liver'); const l1 = await line(p); await start(p);
  console.log('a project the game does not know: the title says', l1, '| START:', say(await where(p)), '| counted', JSON.stringify((await opened(p)).map(e => [e.asked_project, e.to_project])));
  await p.context().close();
  p = await open('project=brain&stage=sauna'); const l2 = await line(p); await start(p);
  console.log('a stage the game does not know:', l2, '| START:', say(await where(p)), '| told:', await toast(p)); await p.context().close();
  p = await open('project=brain&stage=weigh-house'); await start(p);
  console.log('a stage of the other project: START:', say(await where(p)), '| told:', await toast(p), '| counted', JSON.stringify((await opened(p)).map(e => [e.asked_stage, e.to_stage]))); await p.context().close();
  p = await open('project=blood'); const l3 = await line(p); await start(p);
  console.log('a project and no stage, new player:', l3, '| START:', say(await where(p)), '| told:', await toast(p)); await p.context().close();

  /* ---------- a player with work of their own: nothing a link does may cost any of it ---------- */
  const mine = { droplets: { done: true, stars: 3 }, cliff: { done: true, stars: 2 } };
  p = await open('', { [PROFILE]: JSON.stringify({ name: 'ZELDA', scenario: 'response', sound: false, metVera: true }) });
  await p.evaluate(m => { const G = __game; Object.assign(G.state.rooms, m); G.state.met = true; G.state.floor = 'make'; G.save(); }, mine);
  const slot = k => p.evaluate(key => { const s = JSON.parse(localStorage.getItem(key) || 'null'); return s ? JSON.stringify({ droplets: s.rooms.droplets, cliff: s.rooms.cliff, qc: s.rooms.qc, norm: s.rooms.norm, floor: s.floor }) : 'none'; }, k);
  await reload(p, 'project=blood&stage=bureau'); const l4 = await line(p); await start(p);
  let w = await where(p);
  console.log('own work, a link two stages on:', l4, '| START:', say(w), '| told:', await toast(p), '| in the save', await slot(SAVE));
  const before = await slot(SAVE);
  /* the other project, by a link */
  await reload(p, 'project=brain&stage=cloud'); await start(p); w = await where(p);
  const t1 = await toast(p); await p.locator('#screen').screenshot({ path: out + '/other.png' });
  for (let i = 0; i < 70 && await toast(p) === t1; i++) await wait(p, 100);
  const gap = await toast(p);
  console.log('a link to the other project:', say(w), '| told:', t1, '| then, with nothing between ' + (gap !== null) + ':', gap);
  console.log('the blood project in the browser: as it was', await slot(SAVE) === before, '| the brain project has a place of its own', (await slot(SAVE + ':cortex')) !== 'none', '| counted', JSON.stringify((await opened(p)).map(e => ({ switched: e.switched, tomo: e.tomo_steps }))));
  /* and back: where it was left, with every star */
  await reload(p, 'project=blood'); const l5 = await line(p); await start(p); w = await where(p);
  console.log('back by a link:', l5, '| START:', say(w), '| told:', await toast(p), '| own rooms', JSON.stringify(await p.evaluate(() => [__game.state.rooms.droplets, __game.state.rooms.cliff])));
  /* a link to a stage already behind the player: nothing for Tomo to do, nothing changed */
  await reload(p, 'stage=core'); await start(p); w = await where(p);
  console.log('a link back to stage 1:', say(w), '| told:', await toast(p), '| Tomo steps counted', (await opened(p))[0].tomo_steps);
  /* the same link again changes nothing more */
  await reload(p, 'project=blood&stage=bureau'); await start(p); const again = await where(p);
  console.log('the first link once more:', say(again), '| Tomo steps counted', (await opened(p))[0].tomo_steps);
  console.log('the name in any event:', await p.evaluate(() => JSON.stringify(__game.track.log).indexOf('ZELDA') >= 0), '| what link_opened carries:', Object.keys((await opened(p))[0]).sort().join(','));
  /* Restart game, with the link still in the address: the title says so again, and START follows it for the next player */
  await p.click('#btn-reset'); await wait(p, 150); await p.click('#btn-reset'); await wait(p, 900);
  const l6 = await line(p), cleared = await p.evaluate(() => __game.scene() + ' ' + (__game.profile.scenario || 'none'));
  await start(p); w = await where(p);
  console.log('after Restart game:', cleared, '| the title says', l6, '| START:', say(w));
  await p.context().close();

  /* ---------- a phone, held upright: the tap that starts the game turns it and follows the link ---------- */
  p = await open('project=brain&stage=cloud', null, { ...devices['iPhone 13'] });
  const l7 = await line(p); await start(p, true); w = await where(p);
  console.log('phone:', l7, '| a tap on START:', say(w), '| turned', await p.evaluate(() => document.documentElement.classList.contains('turned')), '| told:', await toast(p));
  await p.context().close();

  /* ---------- the teaching guide ---------- */
  const file = path.join(root, 'teach.html'), html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const yml = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  p = await open('');
  const offered = await p.evaluate(() => { const a = document.querySelector('#notebook a[href="teach.html"], a[href="teach.html"]'); return !!a && a.target === '_blank'; });
  const n0 = away.length; console.log('asked of other sites by the game, in every start above:', n0);
  const g = await p.context().newPage(); g.on('pageerror', e => errs.push('guide PAGEERROR ' + e.message)); g.on('console', m => { if (m.type() === 'error') errs.push('guide CONSOLE ' + m.text()); });
  const r = await g.goto(url.replace('index.html', 'teach.html')); await g.waitForTimeout(600);
  const links = await g.evaluate(() => [...document.querySelectorAll('a[href^="index.html"]')].map(a => ({ href: a.getAttribute('href'), text: a.textContent.trim(), row: (a.closest('tr') || { cells: [{ textContent: '' }] }).cells[0].textContent })));
  const names = await g.evaluate(() => [...document.querySelectorAll('code')].map(c => c.textContent));
  let right = 0; const wrong = [];
  for (const a of links) {
    const q = a.href.split('?')[1]; if (!q) continue;
    const got = await p.evaluate(x => { const l = __game.link.resolve('?' + x, null); return l && l.project && l.stage ? { parcel: __game.SCENARIOS[l.project].parcel, place: __game.STAGES[l.stage].name } : null; }, q);
    /* the word on the link is the project it opens, and the row it stands in is the stage */
    if (got && a.text.toUpperCase().indexOf(got.parcel) === 0 && a.row.toUpperCase().replace(/^\d /, '').indexOf(got.place.replace(/^THE /, '')) >= 0) right++; else wrong.push(a.href + ' (' + a.text + ', ' + a.row.slice(0, 20) + ') -> ' + JSON.stringify(got));
  }
  const deep = links.filter(a => a.href.indexOf('?') > 0).length, stages = names.filter(n => /^[a-z-]+$/.test(n) && n !== 'blood' && n !== 'brain');
  const known = []; for (const n of stages) known.push(await p.evaluate(x => { const l = __game.link.resolve('?stage=' + x, null); return !!(l && l.stage); }, n));
  console.log('the title offers the guide:', offered, '| teach.html served', r.status(), '| links to a stage', deep, '| each opens the project and the stage it says', right === deep && deep >= 12, wrong.length ? '| WRONG ' + wrong.join(' ; ') : '');
  console.log('stage names it gives:', stages.join(' '), '| all known', known.length >= 7 && known.every(Boolean), '| its example', names[0], '->', await p.evaluate(x => { const l = __game.link.resolve(x.replace(/&amp;/g, '&'), null); return l ? l.project + '/' + l.stage : 'no link'; }, names[0] || ''));
  console.log('the guide asks of other sites', away.length - n0, away.slice(n0, n0 + 3).join(' '), '| no script', !/<script/i.test(html), '| fits a phone', await (async () => { await g.setViewportSize({ width: 390, height: 800 }); await g.waitForTimeout(200); return g.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth); })(),
    '| in the Pages workflow: watched', /-\s*"teach\.html"/.test(yml), 'copied', /cp -r [^\n]*\bteach\.html\b/.test(yml));
  await g.setViewportSize({ width: 1100, height: 900 }); await g.screenshot({ path: out + '/guide.png', fullPage: true });
  await p.context().close();
  console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
  await b.close();
})();
