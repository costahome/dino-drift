// Track checks: every track builds cleanly; cups get harder one after another; Dragon Castle (the Star Cup finale) stays a hard,
// technical course; and rivals can drive the hazard-packed tracks without dropping off.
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
  const dc = info.find(t => t.name === 'Dragon Castle'), cups = await q(() => __dino.CUPS.map(c => ({ name: c.name, tracks: c.tracks })));
  ok(cups[cups.length - 1].tracks[2] === dc.w, 'Dragon Castle is the very last race (Star Cup finale)');
  // difficulty progression: each cup's average rating is at least the previous cup's; first cup is gentle, last cup tops out
  const rateOf = w => info.find(t => t.w === w).rate, avg = cups.map(c => c.tracks.reduce((a, w) => a + rateOf(w), 0) / 3);
  ok(avg.every((a, i) => i === 0 || a >= avg[i - 1] - 1e-9), `cups get harder in order (avg ratings ${avg.map(a => a.toFixed(1)).join(' → ')})`);
  ok(cups[0].tracks.every(w => rateOf(w) <= 2) && cups[cups.length - 1].tracks.some(w => rateOf(w) === 5), 'the first cup is all easy tracks and the last cup has a hardest-rated track');
  ok(cups.every(c => rateOf(c.tracks[0]) <= rateOf(c.tracks[2])), 'within each cup, the last race is at least as hard as the first');
  ok(await q(() => { const t = []; for (let w = 0; w < __dino.WORLDS.length; w++) if (!__dino.WORLDS[w].store) t.push(w); return t.every(w => __dino.CUPS.some(c => c.tracks.includes(w))) && __dino.CUPS.reduce((n, c) => n + c.tracks.length, 0) === t.length; }), 'every race track is in exactly one cup');
  ok(dc.rate === 5, `Dragon Castle is rated 5 (hardest) — got ${dc.rate}`);
  ok(dc.minHW <= 11 && dc.bridges >= 3 && dc.stomp >= 8 && dc.fbars >= 6, `Dragon Castle is narrow and packed: min half-width ${dc.minHW}, ${dc.bridges} lava bridges, ${dc.stomp} stompers, ${dc.fbars} fire bars`);
  ok(info.filter(t => t.name !== 'Dragon Castle').every(t => t.minHW > dc.minHW && t.minHW >= 11), 'Dragon Castle has the narrowest road; every other track stays drivable (half-width ≥ 11)');
  // rivals can still get round the hazard-packed tracks without dropping off
  for (const name of ['Dragon Castle', 'Starfall Spires', 'Cloud Kingdom', 'Moonlight Meadow']) {
  const t = info.find(x => x.name === name);
  await q(w => { document.querySelector('#sTitle [data-go="mode"]').click(); document.querySelector('[data-mode="single"]').click(); document.querySelector('#racerNext').click(); document.querySelector(`#trk button[data-w="${w}"]`).click(); document.querySelector('#whereNext').click(); document.querySelector('#go').click(); }, t.w);
  await p.waitForFunction(() => __dino.raceState() === 'race', null, { timeout: 15000 });
  const run = await q(async () => { const d = __dino; d.player.isAI = true; let falls = 0; const was = new Map(), t0 = performance.now(), start = d.racers.map(k => k.prog);
    await new Promise(r => { (function f() { for (const k of d.racers) { if (k.rescue && !was.get(k)) falls++; was.set(k, !!k.rescue); } if (performance.now() - t0 > 30000) r(); else requestAnimationFrame(f); })(); });
    return { falls, moved: d.racers.every((k, i) => k.prog > start[i] + 0.5) }; });
  ok(run.moved && run.falls <= 1, `rivals drive ${name} cleanly for 30 s (${run.falls} falls)`);
  await p.keyboard.press('Escape'); await q(() => document.querySelector('#pTitle').click()); await p.waitForTimeout(300);
  }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
