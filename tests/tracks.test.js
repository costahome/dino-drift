// Track checks: every track builds cleanly; Dragon Castle (a late Fire Cup track) stays a hard, technical course that rivals can still drive.
// Run: node tests/tracks.test.js [path/to/index.html]   (needs playwright + Chrome; set CHROME if not /usr/bin/google-chrome)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const page = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'three-stub.js'), 'utf8'), contentType: 'application/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto('file://' + page); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dinoUnlockAll', '1'); }); await p.reload(); await p.waitForTimeout(400);
  const q = (f, a) => p.evaluate(f, a);
  const info = await q(() => { const d = __dino, out = [];
    for (const w of d.trackList()) { d.buildWorld(w); let mn = 99; for (let i = 0; i < d.PX.length; i++) mn = Math.min(mn, d.HWA[i]);
      out.push({ w, name: d.WORLDS[w].name, rate: d.WORLDS[w].rate, minHW: +mn.toFixed(1), bridges: (d.WORLDS[w].bridges || []).length, stomp: d.W.stomp.length, fbars: d.W.fbars.length }); }
    return out; });
  ok(info.length === 21 && errs.length === 0, `all ${info.length} race tracks build without errors`);
  const dc = info.find(t => t.name === 'Dragon Castle'), fireCup = await q(() => __dino.CUPS.findIndex(c => c.name === 'Fire Cup'));
  ok(await q(([w, c]) => __dino.CUPS[c].tracks.includes(w), [dc.w, fireCup]), 'Dragon Castle is in the Fire Cup (one of the last cups)');
  ok(dc.rate === 5, `Dragon Castle is rated 5 (hardest) — got ${dc.rate}`);
  ok(dc.minHW <= 11 && dc.bridges >= 3 && dc.stomp >= 8 && dc.fbars >= 6, `Dragon Castle is narrow and packed: min half-width ${dc.minHW}, ${dc.bridges} lava bridges, ${dc.stomp} stompers, ${dc.fbars} fire bars`);
  ok(info.filter(t => t.name !== 'Dragon Castle').every(t => t.minHW >= 12 || t.bridges), 'other tracks keep their normal road widths');
  // rivals can still get round Dragon Castle without dropping into the lava
  await q(w => { document.querySelector('#sTitle [data-go="mode"]').click(); document.querySelector('[data-mode="single"]').click(); document.querySelector('#racerNext').click(); document.querySelector(`#trk button[data-w="${w}"]`).click(); document.querySelector('#whereNext').click(); document.querySelector('#go').click(); }, dc.w);
  await p.waitForFunction(() => __dino.raceState() === 'race', null, { timeout: 15000 });
  const run = await q(async () => { const d = __dino; d.player.isAI = true; let falls = 0; const was = new Map(), t0 = performance.now(), start = d.racers.map(k => k.prog);
    await new Promise(r => { (function f() { for (const k of d.racers) { if (k.rescue && !was.get(k)) falls++; was.set(k, !!k.rescue); } if (performance.now() - t0 > 45000) r(); else requestAnimationFrame(f); })(); });
    return { falls, moved: d.racers.every((k, i) => k.prog > start[i] + 0.5) }; });
  ok(run.moved && run.falls <= 1, `rivals drive Dragon Castle cleanly for 45 s (${run.falls} falls)`);
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
