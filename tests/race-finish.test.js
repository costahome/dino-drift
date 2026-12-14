// Regression checks for finishing races and cups: results card, next track, cup podium, trophies, and the unlock ("HATCHED!", new cup, new paint) cards.
// Run: node tests/race-finish.test.js [path/to/index.html]   (needs playwright + Chrome; set CHROME if not /usr/bin/google-chrome)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const page = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'three-stub.js'), 'utf8'), contentType: 'application/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  const q = (f, a) => p.evaluate(f, a);
  const fresh = async prog => { await p.goto('file://' + page); await q(pr => { const names = localStorage.getItem('dinoCupNames'); localStorage.clear(); if (pr) { localStorage.setItem('dinoCups', JSON.stringify(pr)); localStorage.setItem('dinoCupsV', '3'); localStorage.setItem('dinoCupNames', names); /* saved in the current cup order */ } }, prog); await p.reload(); await p.waitForTimeout(400); };
  const click = s => q(s => document.querySelector(s).click(), s);
  const visible = s => q(s => { const e = document.querySelector(s); return !!e && !e.classList.contains('hide') && e.checkVisibility(); }, s);
  const racing = () => p.waitForFunction(() => __dino.raceState() === 'race', null, { timeout: 15000 });
  const finish = (playerPlace) => q(pl => { const d = __dino, others = d.racers.filter(k => k !== d.player), order = others.slice(); order.splice(pl - 1, 0, d.player); d.finishOrder(order); }, playerPlace);
  const results = () => p.waitForFunction(() => { const r = document.querySelector('#results'); return !r.classList.contains('hide') && !r.classList.contains('cool'); }, null, { timeout: 10000 });
  const podium = () => p.waitForFunction(() => !document.querySelector('#podium').classList.contains('hide'), null, { timeout: 10000 });
  const playCup = async (cup, place) => {
    await click('#sTitle [data-go="mode"]'); await click('[data-mode="gp"]'); await click('#racerNext');
    await q(c => document.querySelector(`#trk button[data-c="${c}"]`).click(), cup); await click('#whereNext'); await click('#go');
    for (let r = 0; r < 3; r++) { await racing(); await finish(place); await results(); if (r < 2) { ok(await visible('#next') && await visible('#gpTable'), `cup race ${r + 1}: results show the cup table and "Next race"`); await click('#next'); } }
    await click('#next'); await podium(); };

  console.log('single race');
  await fresh(null);
  await click('#sTitle [data-go="mode"]'); await click('[data-mode="single"]'); await click('#racerNext'); await click('#whereNext'); await click('#go');
  await racing(); const w0 = await q(() => __dino.wIdx()); await finish(1); await results();
  ok(/You win/.test(await q(() => document.querySelector('#rtitle').textContent)), 'winning shows "You win!"');
  ok(await q(() => document.querySelector('#rlist li.me') === document.querySelector('#rlist li')), 'you are at the top of the results list');
  ok(await visible('#nextTrk') && await visible('#again') && !(await visible('#next')), 'single race: "Next track" and "Race again" (no cup buttons)');
  const nx = await q(() => +document.querySelector('#nextTrk').dataset.w);
  ok(nx !== w0 && await q(w => __dino.trackOpen(w), nx), 'the next track is a different, unlocked track');
  await click('#nextTrk'); await racing(); ok(await q(() => __dino.wIdx()) === nx, '"Next track" starts that track');

  console.log('cup won → trophy, hatched racer, new cup');
  await fresh(null); await playCup(0, 1);
  ok(await visible('#podium'), 'the podium appears after the third race');
  ok(await q(() => { const s = JSON.parse(localStorage.getItem('dinoCups') || '{}'); return s[0] && s[0].best === 1; }), 'gold trophy saved for the Hatchling Cup');
  const cards = await q(() => [...document.querySelectorAll('#unlocks .unl')].map(c => c.textContent));
  ok(cards.some(t => /HATCHED!.*Spike/.test(t)), 'podium shows a "HATCHED!" card for Spike');
  ok(cards.some(t => /NEW CUP.*Underground/.test(t)), 'podium shows a "NEW CUP" card for the Underground Cup');
  // the big celebration: one card per unlock, with fanfare
  await p.waitForFunction(() => !document.querySelector('#celebrate').classList.contains('hide'), null, { timeout: 5000 });
  const cel = () => q(() => ({ kind: document.querySelector('#celKind').textContent, name: document.querySelector('#celName').textContent, btn: document.querySelector('#celNext').textContent, n: document.querySelector('#celCount').textContent }));
  let c1 = await cel(); ok(/HATCHED/.test(c1.kind) && /Spike/.test(c1.name) && /1 of 2/.test(c1.n), `celebration card 1: ${c1.kind} ${c1.name} (${c1.n})`);
  await click('#celNext'); ok((await cel()).name === c1.name, 'a press during the reveal is ignored (no accidental skip)');
  await p.waitForTimeout(1400); await click('#celNext'); let c2 = await cel();
  ok(/NEW CUP/.test(c2.kind) && /Underground/.test(c2.name) && /Awesome/.test(c2.btn) && await q(() => document.querySelectorAll('#celTracks span').length === 3), `celebration card 2: ${c2.kind} ${c2.name}, lists its 3 tracks, last button "${c2.btn}"`);
  await p.waitForTimeout(1400); await click('#celNext'); ok(!(await visible('#celebrate')), '"Awesome!" closes the celebration');
  await click('#podBack'); await p.waitForTimeout(300);
  ok(await q(() => __dino.scr()) === 'where', '"Back to menu" goes to the cup screen');
  ok(await q(() => !!document.querySelector('#trk button[data-c="1"] .newb')), 'the Underground Cup has a NEW! badge');
  await q(() => document.querySelector('#trk button[data-c="1"]').click()); await q(() => document.querySelector('#trk button[data-c="0"]').click());
  ok(await q(() => !document.querySelector('#trk button[data-c="1"] .newb')), 'the NEW! badge goes once you have looked at it');
  ok(await q(() => document.querySelector('#trk button[data-c="1"]:not(.lk)') !== null), 'the Underground Cup is now open');
  ok(await q(() => __dino.racerOpen(__dino.DEFS.findIndex(d => d.name === 'Spike'))), 'Spike is now open');
  await q(() => { for (const x of document.querySelectorAll('#sWhere [data-back]')) x.click(); }); await p.waitForTimeout(200);
  ok(await q(() => !!document.querySelector('#rdots i.new')), 'racer screen: Spike’s dot has a NEW! marker');
  await q(() => __dino.choose(__dino.DEFS.findIndex(d => d.name === 'Spike')));
  ok(await q(() => /NEW!/.test(document.querySelector('#cdesc h3').textContent)), 'Spike’s card says NEW! the first time you see it');
  await q(() => __dino.choose(0)); ok(await q(() => !document.querySelector('#rdots i.new')), 'then the NEW! marker is gone');

  console.log('cup lost → no trophy, no unlocks');
  await fresh(null); await playCup(0, 6);
  ok(await q(() => !JSON.parse(localStorage.getItem('dinoCups') || '{}')[0]), 'no trophy saved for finishing 6th');
  ok(await q(() => document.querySelectorAll('#unlocks .unl').length === 0), 'no unlock cards');
  ok(/top 3/.test(await q(() => document.querySelector('#podMsg').textContent)), 'the message says to finish in the top 3');

  console.log('Fire Cup → Flame kart paint');
  await fresh({ 0: { best: 1 }, 1: { best: 1 }, 2: { best: 1 }, 3: { best: 1 }, 4: { best: 1 } });
  await click('#sTitle [data-go="mode"]'); await click('[data-mode="single"]');
  ok(await q(() => document.querySelector('#paints [data-p="flame"]').classList.contains('lk')), 'Flame paint is locked before the Fire Cup');
  await click('#paints [data-p="flame"]'); ok(await q(() => __dino.curPaint().id) === 'std', 'tapping a locked paint does not pick it');
  await q(() => { for (const x of document.querySelectorAll('#sRacer [data-back]')) x.click(); for (const x of document.querySelectorAll('#sMode [data-back]')) x.click(); });
  await playCup(5, 2);
  ok((await q(() => [...document.querySelectorAll('#unlocks .unl')].map(c => c.textContent))).some(t => /NEW PAINT.*Flame/.test(t)), 'podium shows a "NEW PAINT" card for Flame');
  await click('#podBack'); await q(() => { for (const x of document.querySelectorAll('#sWhere [data-back]')) x.click(); }); await p.waitForTimeout(200);
  ok(await q(() => __dino.scr()) === 'racer', 'back on the racer screen');
  ok(await q(() => __dino.curPaint().id) === 'flame', 'the won Flame paint is put straight on your kart');
  ok(await q(() => { const c = document.querySelector('#paints .pcall'); return !!c && c.checkVisibility() && /paint/i.test(c.textContent); }), 'racer screen points at the paint buttons ("New paint! Tap to paint your kart")');
  await click('#paints [data-p="std"]'); ok(await q(() => __dino.curPaint().id) === 'std', 'you can switch back to Classic');
  ok(await q(() => !document.querySelector('#paints .pcall')), 'the pointer goes away once you have used the paint buttons');
  await click('#paints [data-p="flame"]'); ok(await q(() => __dino.curPaint().id) === 'flame', 'Flame paint can be picked again');
  ok(await q(() => __dino.racers[__dino.sel()].m.paint === 'flame'), 'the selected racer’s kart gets the Flame paint');
  await click('#racerNext'); await click('#whereNext'); await click('#go'); await racing();
  ok(await q(() => __dino.player.m.paint === 'flame' && __dino.player.paint === 'flame'), 'your kart keeps the Flame paint in the race');
  ok(await q(() => __dino.racers.filter((k, i) => i !== __dino.sel()).every(k => k.m.paint !== 'flame')), 'other racers keep their own colours');
  ok((await q(() => [...document.querySelectorAll('#paints [data-p="gold"]')].map(b => b.classList.contains('lk'))))[0], 'Gold paint stays locked until the Star Cup');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
