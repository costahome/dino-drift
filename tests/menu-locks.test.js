// Regression checks for locked racers / tracks in the menus.
// Run: node tests/menu-locks.test.js [path/to/index.html]   (needs playwright + a Chrome/Chromium)
// Guards: Shopping Kart stays hidden; unlocked things come first; arrows, swipes, wheel and taps never select something locked;
// locked racers sit in a mystery egg; locked tracks are disabled and listed last.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const page = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'three-stub.js'), 'utf8'), contentType: 'application/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  const q = (f, a) => p.evaluate(f, a);
  const fresh = async (prog) => { await p.goto('file://' + page); await q(pr => { const names = localStorage.getItem('dinoCupNames'); localStorage.clear(); if (pr) { localStorage.setItem('dinoCups', JSON.stringify(pr)); localStorage.setItem('dinoCupsV', '3'); localStorage.setItem('dinoCupNames', names); /* saved in the current cup order */ } }, prog); await p.reload(); await p.waitForTimeout(600); };
  const swipe = async dx => { await q(dx => { const cv = document.querySelector('canvas'), y = innerHeight * 0.45, x = innerWidth / 2;
    const ev = (t, X) => cv.dispatchEvent(new PointerEvent(t, { clientX: X, clientY: y, bubbles: true, pointerId: 1 }));
    ev('pointerdown', x); ev('pointermove', x + dx / 2); ev('pointermove', x + dx); ev('pointerup', x + dx); }, dx); await p.waitForTimeout(30); };

  for (const [label, prog] of [['new player', null], ['after Hatchling trophy', { 0: { best: 2, lv: 1 } }], ['after 3 trophies', { 0: { best: 1 }, 1: { best: 3 }, 2: { best: 2 } }]]) {
    console.log(label); await fresh(prog);
    ok(await q(() => getComputedStyle(document.querySelector('[data-mode="store"]')).display === 'none'), 'Shopping Kart mode is hidden');
    await q(() => { document.querySelector('#sTitle [data-go="mode"]').click(); document.querySelector('[data-mode="single"]').click(); });
    const st = await q(() => { const d = __dino, O = d.racerOrder(), nOpen = O.filter(d.racerOpen).length;
      return { O, nOpen, sorted: O.every((r, n) => d.racerOpen(r) === n < nOpen), xs: O.map(i => d.racers[i].x), locks: O.map(i => !!(d.racers[i].m.egg && d.racers[i].m.egg.visible) && !d.racers[i].m.root.children[0].visible === !!(d.racers[i].m.egg && d.racers[i].m.egg.visible)), open: O.map(d.racerOpen) }; });
    ok(st.sorted, `racers sorted unlocked-first (${st.nOpen} of ${st.O.length} unlocked)`);
    ok(st.locks.every((l, n) => l === !st.open[n]), 'locked racers (and only those) sit in a mystery egg with the dino hidden');
    // arrow / key / wheel / swipe never land on a locked racer
    const seen = new Set(); let bad = 0;
    const chk = async () => { const s = await q(() => __dino.sel()); seen.add(s); if (!(await q(s => __dino.racerOpen(s), s))) bad++; };
    for (let n = 0; n < 12; n++) { await q(() => document.querySelector('#nextR').click()); await chk(); }
    ok(await q(() => __dino.sel()) === st.O[st.nOpen - 1], 'Next ▶ stops on the last unlocked racer');
    for (let n = 0; n < 12; n++) { await p.keyboard.press('ArrowLeft'); await chk(); }
    ok(await q(() => __dino.sel()) === st.O[0], '← stops on the first unlocked racer');
    for (let n = 0; n < 12; n++) { await swipe(-260); await chk(); }
    for (let n = 0; n < 3; n++) { await swipe(900); await chk(); }
    ok(bad === 0, 'arrows, keys and swipes never selected a locked racer');
    ok(seen.size === st.nOpen, `every unlocked racer is reachable (${seen.size})`);
    // single race tracks
    await q(() => document.querySelector('#racerNext').click()); await p.waitForTimeout(50);
    const tr = await q(() => { const d = __dino, L = d.trackList(), nO = L.filter(d.trackOpen).length, btn = [...document.querySelectorAll('#trk button')];
      return { nO, n: L.length, sorted: L.every((w, i) => d.trackOpen(w) === i < nO), btnOrder: btn.map(b => +b.dataset.w).join() === L.join(), dis: btn.map(b => b.classList.contains('lk') && !!b.querySelector('.padlock') && /top 3 in the/i.test(b.querySelector('.need')?.textContent || '')), open: L.map(d.trackOpen) }; });
    ok(tr.sorted && tr.btnOrder, `tracks listed unlocked-first (${tr.nO} of ${tr.n})`);
    ok(tr.dis.every((d, i) => d === !tr.open[i]), 'locked track buttons (only) show a padlock and say which cup to finish top 3 in');
    if (tr.nO < tr.n) { const before = await q(() => __dino.wIdx()); await q(() => document.querySelector('#trk button.lk').click());
      ok(await q(() => __dino.wIdx()) === before && await q(() => { const t = document.querySelector('#toast'); return /Finish in the top 3/.test(t.textContent) && t.checkVisibility(); }), 'tapping a locked track keeps your track and explains how to open it'); }
    let tbad = 0; const tseen = new Set();
    for (let n = 0; n < 25; n++) { await swipe(-200); const w = await q(() => __dino.wIdx()); tseen.add(w); if (!(await q(w => __dino.trackOpen(w), w))) tbad++; }
    for (let n = 0; n < 25; n++) { await swipe(200); const w = await q(() => __dino.wIdx()); tseen.add(w); if (!(await q(w => __dino.trackOpen(w), w))) tbad++; }
    ok(tbad === 0, 'swiping never lands on a locked track');
    ok(tseen.size === tr.nO, `every unlocked track is reachable by swiping (${tseen.size})`);
  }
  console.log('hatching');
  await fresh(null); await q(() => { document.querySelector('#sTitle [data-go="mode"]').click(); document.querySelector('[data-mode="single"]').click(); });
  await q(() => document.querySelector('#oUnlock [data-v="1"]').click());
  ok(await q(() => __dino.racers.every(k => !(k.m.egg && k.m.egg.visible) && k.m.root.children[0].visible)), 'switching on "All unlocked" hatches every egg');
  await q(() => document.querySelector('#oUnlock [data-v="0"]').click());
  ok(await q(() => __dino.racers.filter(k => k.m.egg && k.m.egg.visible).length) === 5, 'switching it back puts the 5 locked racers back in eggs');
  console.log('picked cup/track stays in view');
  for (const md of ['gp', 'single']) {
    await p.goto('file://' + page); await q(() => { localStorage.clear(); localStorage.setItem('dinoUnlockAll', '1'); }); await p.reload(); await p.waitForTimeout(500);
    await q(md => { document.querySelector('#sTitle [data-go="mode"]').click(); document.querySelector(`[data-mode="${md}"]`).click(); document.querySelector('#racerNext').click(); }, md);
    await p.waitForTimeout(700);
    const inView = () => q(() => { const st = document.querySelector('#trk'), b = st.querySelector('[aria-pressed="true"]'), sr = st.getBoundingClientRect(), br = b.getBoundingClientRect(); return br.left >= sr.left - 1 && br.right <= sr.right + 1; });
    let bad = [], n = await q(() => document.querySelectorAll('#trk button').length);
    for (let i = 0; i < n - 1; i++) { await swipe(-200); await p.waitForTimeout(650); if (!(await inView())) bad.push(i + 1); }
    for (let i = 0; i < n - 1; i++) { await swipe(200); await p.waitForTimeout(650); if (!(await inView())) bad.push(-(i + 1)); }
    ok(bad.length === 0, `${md === 'gp' ? 'cups' : 'tracks'}: the picked one is always scrolled into view in the strip${bad.length ? ' (off-screen at steps ' + bad.join(',') + ')' : ''}`);
  }
  console.log('kids mode');
  await fresh(null); await q(() => { document.querySelector('#kidStart').click(); document.querySelector('[data-mode="single"]').click(); });
  ok(await q(() => __dino.racers.every((k, i) => __dino.racerOpen(i) && !(k.m.egg && k.m.egg.visible))), 'Kids mode: every racer is open (no eggs)');
  ok(await q(() => __dino.trackList().every(__dino.trackOpen)), 'Kids mode: every track is open');
  await q(() => { for (const s of ['#sRacer', '#sMode']) { const b = document.querySelector(s + ' [data-back]'); if (b) b.click(); } });
  ok(await q(() => __dino.scr()) === 'title', 'back to the title screen');
  ok(await q(() => __dino.racers.filter(k => k.m.egg && k.m.egg.visible).length) === 5, 'leaving Kids mode (back to title) puts the locks back');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
