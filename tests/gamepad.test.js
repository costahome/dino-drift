// Regression checks for game controllers (DualSense layout, Mario Kart 8 style), using a fake gamepad.
// Run: node tests/gamepad.test.js [path/to/index.html]   (needs playwright + Chrome; set CHROME if not /usr/bin/google-chrome)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const page = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const FAKE = () => {
  const btn = () => ({ pressed: false, touched: false, value: 0 });
  window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, btn), rumbles: [],
    vibrationActuator: { type: 'dual-rumble', playEffect(t, o) { window.__pad.rumbles.push(o); return Promise.resolve('complete'); } } };
  navigator.getGamepads = () => [window.__pad, null, null, null];
};
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(FAKE);
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'three-stub.js'), 'utf8'), contentType: 'application/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto('file://' + page); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  const q = (f, a) => p.evaluate(f, a);
  const B = { CROSS: 0, CIRCLE: 1, SQUARE: 2, TRIANGLE: 3, L1: 4, R1: 5, L2: 6, R2: 7, OPTIONS: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, PAD: 17 };
  const set = (n, v) => q(([i, v]) => { const b = __pad.buttons[i]; b.pressed = v; b.value = v ? 1 : 0; }, [B[n], v]);
  const tap = async n => { await set(n, true); await p.waitForTimeout(80); await set(n, false); await p.waitForTimeout(120); };
  const axis = (i, v) => q(([i, v]) => { __pad.axes[i] = v; }, [i, v]);
  await q(() => { const e = new Event('gamepadconnected'); Object.defineProperty(e, 'gamepad', { value: __pad }); dispatchEvent(e); });
  await p.waitForTimeout(100);
  ok(await q(() => { const t = document.querySelector('#toast'); return /PlayStation controller ready/.test(t.textContent) && t.checkVisibility() && +getComputedStyle(t).opacity > 0; }), 'DualSense is recognised and announced (message visible on the title screen)');
  ok(/✕/.test(await q(() => document.querySelector('#padHelp').innerText)), 'Options shows PlayStation button glyphs');
  // menus: Options starts, d-pad moves, ✕ picks, ○ goes back
  await tap('OPTIONS'); ok(await q(() => __dino.scr()) === 'mode', 'Options on the title opens the mode screen');
  await tap('CIRCLE'); ok(await q(() => __dino.scr()) === 'title', '○ goes back');
  await tap('OPTIONS'); await p.waitForTimeout(600);
  const guideOn = () => q(() => { const x = document.querySelector('#padX'), bar = document.querySelector('#padbar'), a = document.activeElement;
    return { badge: x.checkVisibility(), bar: bar.checkVisibility() ? bar.textContent : '', focus: a && a.tagName === 'BUTTON' ? (a.id || a.textContent.trim().slice(0, 20)) : '' }; });
  let gd = await guideOn();
  ok(gd.badge && gd.focus && /✕/.test(gd.bar) && /○/.test(gd.bar), `mode screen: a button is already picked, marked with ✕, and the legend shows ✕/○ (focus: ${gd.focus})`);
  await tap('CROSS');
  ok(await q(() => __dino.scr()) === 'racer', '✕ picks a mode straight away (no d-pad needed first)');
  gd = await guideOn(); ok(/change racer/.test(gd.bar), 'racer screen legend says ◀ ▶ change racer');
  const s0 = await q(() => __dino.sel()); await tap('R1'); ok(await q(() => __dino.sel()) !== s0, 'R1 flips to the next racer');
  await tap('L1'); ok(await q(() => __dino.sel()) === s0, 'L1 flips back');
  await tap('CROSS'); ok(await q(() => __dino.scr()) === 'where', '✕ confirms the racer');
  await tap('RIGHT'); await p.waitForTimeout(150);
  ok(await q(() => { const t = document.querySelector('#toast'); return t.checkVisibility() && /trophy|top 3|open/i.test(t.textContent); }), 'd-pad ▶ onto a locked cup explains (visibly) how to unlock it');
  ok(await q(() => document.activeElement && document.activeElement.id === 'whereNext'), '✕ stays on Next while changing cups');
  await tap('CROSS'); ok(await q(() => __dino.scr()) === 'setup', '✕ confirms the track');
  await tap('CROSS'); await p.waitForTimeout(300);
  ok(['count', 'race'].includes(await q(() => __dino.raceState())), '✕ starts the race');
  ok(!(await q(() => document.body.classList.contains('touchui'))), 'touch controls are hidden while using a controller');
  ok(await q(() => { const b = document.querySelector('#padbar'); return b.checkVisibility() && /gas/.test(b.textContent) && /item/.test(b.textContent) && /L1/.test(b.textContent); }), 'countdown shows the racing buttons (✕ gas, L1 item…)');
  await p.waitForFunction(() => __dino.raceState() === 'race', null, { timeout: 15000 });
  await q(() => { __dino.player.item = 'green3'; __dino.player.ammo = 3; }); await p.waitForTimeout(150);
  ok(await q(() => { const it = document.querySelector('#item'); return it.dataset.key === 'L1' && getComputedStyle(it, '::after').content.includes('L1'); }), 'item box shows the L1 button');
  await q(() => { __dino.player.item = 'green'; __dino.player.ammo = 0; __dino.player.holding = true; __dino.player.sticky = true; }); await p.waitForTimeout(150);
  ok(await q(() => /let go of L1 to throw/.test(document.querySelector('#item').dataset.hint)), 'dragging a shield says "let go of L1 to throw"');
  await q(() => { __dino.player.holding = false; __dino.player.sticky = false; });
  ok(await q(() => { const g = document.querySelector('#mapLbl .gp'); return g.checkVisibility() && /△/.test(g.textContent) && !document.querySelector('#mapLbl .kb').checkVisibility(); }), 'map label shows controller buttons instead of keyboard keys');
  await q(() => { __dino.player.item = null; __dino.player.ammo = 0; });
  await p.waitForTimeout(2600); ok(!(await q(() => document.querySelector('#padbar').checkVisibility())), 'the button reminder goes away once the race is under way');
  // driving, Mario Kart 8 layout
  await set('CROSS', true); await axis(0, -0.9); await set('R1', true); await p.waitForTimeout(150);
  let inp = await q(() => __dino.playerInput());
  ok(inp.throttle === 1, '✕ accelerates'); ok(inp.steer > 0.6, 'left stick steers (analog)'); ok(inp.drift, 'R1 hops / drifts');
  await set('R1', false); await set('R2', true); await p.waitForTimeout(100); ok((await q(() => __dino.playerInput())).drift, 'R2 also drifts (MK ZR)');
  await set('R2', false); await set('CROSS', false); await axis(0, 0.05); await set('SQUARE', true); await p.waitForTimeout(100);
  inp = await q(() => __dino.playerInput()); ok(inp.throttle === -1 && Math.abs(inp.steer) < 0.01, '□ brakes / reverses; small stick wobble is ignored (dead zone)');
  await set('SQUARE', false); await set('L1', true); await p.waitForTimeout(100); ok((await q(() => __dino.playerInput())).item, 'L1 uses an item');
  await axis(1, 0.9); await p.waitForTimeout(100); ok((await q(() => __dino.playerInput())).back, 'stick ↓ + item throws backwards');
  await set('L1', false); await axis(1, 0); await set('L2', true); await p.waitForTimeout(100); ok((await q(() => __dino.playerInput())).item, 'L2 also uses an item (MK ZL)');
  await set('L2', false); await axis(3, -0.9); await p.waitForTimeout(100); ok((await q(() => __dino.playerInput())).throttle === 1, 'right stick ↑ accelerates (MK)');
  await axis(3, 0); await set('TRIANGLE', true); await p.waitForTimeout(100); ok(await q(() => __dino.REAR.look), '△ looks back');
  await set('TRIANGLE', false); await p.waitForTimeout(100); ok(!(await q(() => __dino.REAR.look)), 'releasing △ stops looking back');
  await tap('OPTIONS'); ok(await q(() => __dino.paused()), 'Options pauses');
  await tap('CIRCLE'); ok(!(await q(() => __dino.paused())), '○ resumes');
  await tap('OPTIONS'); await tap('DOWN'); await tap('UP'); await tap('CROSS'); ok(!(await q(() => __dino.paused())), 'pause menu: d-pad + ✕ picks Resume');
  // finishing a race: results card must be driveable with ✕ and say so
  await q(() => __dino.showResults()); await p.waitForTimeout(300);
  await tap('CROSS'); ok(await q(() => __dino.raceState()) === 'done', 'presses right as the results appear are ignored (no accidental skip)');
  await p.waitForTimeout(1000);
  gd = await guideOn(); ok(gd.badge && /✕/.test(gd.bar) && gd.focus, `results: the main button is picked and marked ✕ (${gd.focus}); legend: ${gd.bar}`);
  await tap('CROSS'); await p.waitForTimeout(300);
  ok(['count', 'race'].includes(await q(() => __dino.raceState())), '✕ on the results goes on to the next race');
  await p.waitForFunction(() => __dino.raceState() === 'race', null, { timeout: 15000 }); await p.waitForTimeout(2700);
  ok(!(await q(() => document.querySelector('#padbar').checkVisibility())), 'the button legend hides while racing');
  await q(() => __dino.PAD.rumble(0.5, 0.5, 100)); ok(await q(() => __pad.rumbles.length > 0), 'rumble reaches the controller');
  await q(() => { __dino.PAD.setRumble(false); __pad.rumbles = []; __dino.PAD.rumble(1, 1, 100); }); ok(await q(() => __pad.rumbles.length === 0), 'rumble can be switched off');
  await q(() => { const e = new Event('gamepaddisconnected'); Object.defineProperty(e, 'gamepad', { value: __pad }); dispatchEvent(e); });
  ok(await q(() => __dino.paused()), 'unplugging the controller mid-race pauses');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
