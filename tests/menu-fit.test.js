// Regression check: every menu screen must fit the screen with no scrolling, and its main button must be fully visible.
// Run: node tests/menu-fit.test.js [path/to/index.html]   (needs playwright + Chrome; set CHROME if not /usr/bin/google-chrome)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const page = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const SIZES = [[844, 390, 'phone landscape'], [667, 375, 'small phone landscape'], [390, 844, 'phone portrait'], [1024, 768, 'tablet'], [1366, 768, 'laptop']];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [w, h, label] of SIZES) for (const touch of [true, false]) for (const prog of [null, { 0: { best: 1 }, 1: { best: 1 }, 2: { best: 2 } }]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && w < 900 });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'three-stub.js'), 'utf8'), contentType: 'application/javascript' }));
    await p.route('**/fonts.googleapis.com/**', r => r.abort());
    await p.goto('file://' + page); await p.evaluate(pr => { const names = localStorage.getItem('dinoCupNames'); localStorage.clear(); if (pr) { localStorage.setItem('dinoCups', JSON.stringify(pr)); localStorage.setItem('dinoCupsV', '3'); localStorage.setItem('dinoCupNames', names); /* saved in the current cup order */ } }, prog); await p.reload(); await p.waitForTimeout(400);
    if (touch) await p.evaluate(() => __dino.setTouchUI && __dino.setTouchUI(true));
    const tag = `${label} ${w}x${h}${touch ? ' touch' : ''}${prog ? ' 3 trophies' : ''}`;
    const fit = async (scr, btn) => { await p.waitForTimeout(700); /* let the slide-in animation finish */ const r = await p.evaluate(btn => { const m = document.querySelector('#menu'), e = document.querySelector(btn), rc = e.getBoundingClientRect();
      return { over: m.scrollHeight - m.clientHeight, vis: rc.top >= 0 && rc.bottom <= innerHeight + 0.5 && rc.left >= 0 && rc.right <= innerWidth + 0.5 && rc.height > 0 }; }, btn);
      ok(r.over <= 1 && r.vis, `${tag}: ${scr} fits (overflow ${r.over}px, button ${r.vis ? 'visible' : 'OFF SCREEN'})`); };
    const click = s => p.evaluate(s => document.querySelector(s).click(), s);
    await click('#sTitle [data-go="mode"]'); await fit('mode', '.mcard[data-mode="gp"]');
    await click('[data-mode="single"]'); await fit('racer', '#racerNext');
    await click('#racerNext'); await fit('single-race tracks', '#whereNext');
    await click('#whereNext'); await fit('race options', '#go');
    await p.evaluate(() => { for (const x of document.querySelectorAll('#sSetup [data-back]')) x.click(); }); await p.evaluate(() => { for (const x of document.querySelectorAll('#sWhere [data-back]')) x.click(); });
    await p.evaluate(() => { for (const x of document.querySelectorAll('#sRacer [data-back]')) x.click(); });
    await click('[data-mode="gp"]'); await click('#racerNext'); await fit('cups', '#whereNext');
    if (errs.length) ok(false, tag + ' page errors: ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
