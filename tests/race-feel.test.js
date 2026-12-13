// Regression checks for driving feel: gentle (overridable) landing alignment, spare item moving into the main slot, slipstream drafting.
// Run: node tests/race-feel.test.js [path/to/index.html]   (needs playwright + Chrome; set CHROME if not /usr/bin/google-chrome)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const page = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'three-stub.js'), 'utf8'), contentType: 'application/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto('file://' + page); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
  const q = (f, a) => p.evaluate(f, a);
  await q(() => { document.querySelector('#sTitle [data-go="mode"]').click(); document.querySelector('[data-mode="single"]').click(); document.querySelector('#racerNext').click(); document.querySelector('#whereNext').click(); document.querySelector('#go').click(); });
  await p.waitForFunction(() => __dino.raceState() === 'race', null, { timeout: 15000 });
  // park every rival far away so they don't interfere
  const park = () => q(() => { for (const k of __dino.racers) if (k !== __dino.player) { k.x = 9999; k.z = 9999; k.speed = 0; } });

  console.log('landing from a shortcut jump');
  const land = async (steerKey) => {
    await park();
    await q(() => { const d = __dino, k = d.player, i = (k.idx + 40) % d.trackLen; });
    return q(async (steerKey) => {
      const d = __dino, k = d.player, N = d.PX.length, i = (k.idx + 60) % N;
      Object.assign(k, { x: d.PX[i], z: d.PZ[i], alt: d.Y[i] + 2.5, vy: -3, h: d.TH[i] + 0.9, vh: d.TH[i] + 0.9, speed: 30, launched: true, onGround: false, airT: 0.6, shortT: { lx: d.PX[i], lz: d.PZ[i], yaw: d.TH[i], len: 30 }, minDL: undefined, fuel: 0, gliding: false, drifting: false, landAssist: 0 });
      d.keys.ArrowUp = true; if (steerKey) d.keys[steerKey] = true;
      const off = () => { const j = d.nearestIdx(k.x, k.z)[0]; let a = d.TH[j] - k.h; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
      await new Promise(r => { const t0 = performance.now(); (function w() { if (k.onGround || performance.now() - t0 > 2000) r(); else requestAnimationFrame(w); })(); });
      const atLand = off(); await new Promise(r => setTimeout(r, 900)); const later = off();
      d.keys.ArrowUp = false; if (steerKey) d.keys[steerKey] = false; return { atLand, later };
    }, steerKey);
  };
  let r = await land(null);
  ok(r.atLand > 0.25, `no snap on touchdown (still ${r.atLand.toFixed(2)} rad off the road direction)`);
  ok(r.later < r.atLand - 0.25, `hands off: gently turned toward the road (${r.atLand.toFixed(2)} → ${r.later.toFixed(2)} rad)`);
  r = await land('ArrowLeft');   // steering further away from the road direction
  ok(r.later > r.atLand - 0.05, `steering away overrides the nudge (${r.atLand.toFixed(2)} → ${r.later.toFixed(2)} rad)`);

  console.log('spare item');
  { const r6 = await q(async () => { const d = __dino, k = d.player, wait = ms => new Promise(r => setTimeout(r, ms)); let fired = 0;
      for (const o of d.racers) if (o !== k) { o.x = 9999; o.z = 9999; }
      Object.assign(k, { item: 'green3', ammo: 3, next: 'green3', nroll: 0, roll: 0, holding: false });
      for (let n = 0; n < 7; n++) { const before = (k.item ? k.ammo : 0) + (k.next ? 3 : 0); d.keys.KeyE = true; await wait(60); d.keys.KeyE = false; await wait(140); const after = (k.item ? k.ammo : 0) + (k.next ? 3 : 0); if (after < before) fired += before - after; }
      return { fired, item: k.item }; });
    ok(r6.fired === 6 && r6.item === null, `3 eggs + a spare 3 eggs = 6 throws (got ${r6.fired})`); }
  for (const [first, how] of [['green3', 'orbiting shells'], ['green', 'dragged shield']]) {
    const out = await q(async ([first, how]) => {
      const d = __dino, k = d.player, wait = ms => new Promise(r => setTimeout(r, ms));
      Object.assign(k, { item: first, ammo: /3$/.test(first) ? 3 : 0, next: null, nroll: 0.25, npend: 'fizz', roll: 0, holding: false }); window.__lastFly = null;
      if (how === 'dragged shield') { d.keys.KeyE = true; await wait(150); }
      await wait(400); const spareShown = !document.querySelector('#item2').classList.contains('hide') && k.next === 'fizz';
      if (how === 'dragged shield') { d.keys.KeyE = false; await wait(200); }
      else for (let n = 0; n < 3; n++) { d.keys.KeyE = true; await wait(60); d.keys.KeyE = false; await wait(120); }
      await wait(150);
      return { spareShown, item: k.item, next: k.next, fly: window.__lastFly, hud: document.querySelector('#item').textContent };
    }, [first, how]);
    ok(out.spareShown, `${how}: a second item box shows the spare`);
    ok(out.item === 'fizz' && out.next === null, `${how}: when the first item is used up, the spare becomes the main item (now ${out.item})`);
    ok(out.fly === 'fizz' && /fizz/i.test(out.hud), `${how}: the spare visibly flies into the main box and the box shows it`);
  }

  console.log('drafting');
  const draft = (withLeader) => q(async (withLeader) => {
    const d = __dino, k = d.player, o = d.racers.find(x => x !== k), N = d.PX.length;
    for (const x of d.racers) if (x !== k) { x.x = 9999; x.z = 9999; x.speed = 0; }
    const i = (k.idx + 30) % N; Object.assign(k, { x: d.PX[i], z: d.PZ[i], alt: d.Y[i], h: d.TH[i], vh: d.TH[i], speed: 34, boost: 0, draft: 0, onGround: true, launched: false, item: null, next: null });
    d.keys.ArrowUp = true; let got = false; const t0 = performance.now();
    await new Promise(r => { (function w() {
      if (withLeader) { o.x = k.x + Math.sin(k.h) * 7; o.z = k.z + Math.cos(k.h) * 7; o.alt = k.alt; o.h = k.h; o.speed = 34; o.finished = false; }
      if (k.boost > 0 && k.bcol === 0xbfe9ff) got = true;
      if (got || performance.now() - t0 > 2500) r(); else requestAnimationFrame(w); })(); });
    d.keys.ArrowUp = false; return { got, t: (performance.now() - t0) / 1000 };
  }, withLeader);
  let dr = await draft(true); ok(dr.got, `tucking in behind a racer gives a slipstream boost (after ${dr.t.toFixed(1)}s)`);
  dr = await draft(false); ok(!dr.got, 'no slipstream boost with nobody ahead');

  console.log('rivals and shortcuts');
  const cutRun = (lvl, prob) => q(async ([lvl, prob]) => {
    const d = __dino, N = d.PX.length, r = d.W.ramps.find(x => x.kind === 'short'); if (!r) return { none: true };
    d.setLevel(lvl); const orig = d.AI_CUT[lvl]; if (prob !== null) d.AI_CUT[lvl] = prob;
    const ais = d.racers.filter(k => k !== d.player);
    ais.forEach((k, n) => { const i = (r.i - 70 - n * 6 + N) % N; Object.assign(k, { x: d.PX[i], z: d.PZ[i], alt: d.Y[i], gh: d.Y[i], h: d.TH[i], vh: d.TH[i], idx: i, pidx: i, speed: 32, vy: 0, onGround: true, launched: false, cutPlan: null, cutSeen: null, route: null, spin: 0, tar: 0, finished: false }); });
    d.player.x = 9999; d.player.z = 9999;
    const took = new Set(), fell = new Set(), t0 = performance.now();
    await new Promise(res => { (function f() { for (const k of ais) { if (k.launched && k.shortT) took.add(k.def.name); if (took.has(k.def.name) && k.rescue) fell.add(k.def.name); }
      if (performance.now() - t0 > 7000) res(); else requestAnimationFrame(f); })(); });
    d.AI_CUT[lvl] = orig; return { took: took.size, fell: [...fell], of: ais.length };
  }, [lvl, prob]);
  let c = await cutRun(2, 1); ok(c.took >= c.of - 1 && c.fell.length === 0, `Hard, always-cut: rivals line up and clear the shortcut (${c.took}/${c.of} took it, ${c.fell.length} fell)`);
  const pr = await q(() => __dino.AI_CUT.slice()); ok(pr[0] === 0 && pr[1] > 0.15 && pr[1] < 0.6 && pr[2] > pr[1] && pr[2] < 0.8, `odds of a rival going for a shortcut: Easy ${pr[0]}, Normal ${pr[1]}, Hard ${pr[2]} (sometimes, more on Hard)`);
  const pace = await q(() => __dino.AI_PACE.slice()); ok(pace[0] < pace[1] && pace[1] >= 1 && pace[2] > pace[1], `rival pace: Easy ${pace[0]}, Normal ${pace[1]}, Hard ${pace[2]} (Normal at full pace)`);
  c = await cutRun(0, null); ok(c.took === 0, `Easy: rivals never go for shortcuts (${c.took})`);
  await q(() => __dino.setLevel(1));
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
