# Dino Drift

A dino and dragon kart racer that runs in the browser: one HTML file, built with Three.js.

### ▶ [Play it now: costahome.github.io/dino-drift](https://costahome.github.io/dino-drift/)

Works on phones (sideways or upright), tablets and desktop. On Android, open it in Chrome and tap **Start** for full screen. On iPhone, use **Share → Add to Home Screen**.

![Dino Drift gameplay](docs/demo.gif)

## Screenshots

| | |
|---|---|
| ![Title screen](docs/title.png) | ![Volcano Valley, with the rear-view mirror up](docs/race-volcano-valley.png) |
| ![Pick your racer](docs/pick-racer.png) | ![Pick a cup](docs/pick-cup.png) |
| ![Magma Mountain](docs/race-magma-mountain.png) | ![Frosty Peaks](docs/race-frosty-peaks.png) |
| ![Cloud Kingdom](docs/race-cloud-kingdom.png) | ![Dragon Castle](docs/race-dragon-castle.png) |
| ![Crystal Caverns, underground](docs/race-crystal-caverns.png) | ![Lava Tubes, underground](docs/race-lava-tubes.png) |
| ![Titan's Back: racing along a sleeping giant](docs/race-titans-back.png) | ![The giant from the side](docs/titan-side.png) |
| ![Mushroom Grove](docs/race-mushroom-grove.png) | ![Thunder Canyon](docs/race-thunder-canyon.png) |
| ![Sunset Savanna](docs/race-sunset-savanna.png) | ![Crossover Creek: driving under the overpass](docs/race-crossover-creek.png) |
| ![The Crossover Creek overpass](docs/crossover-bridge.png) | |

## What's in it

- **21 tracks**, each rated 1–5 stars and grouped into 7 cups, easiest first (Grand Prix with points and trophies). Two are underground, one runs along the back of a giant sleeping dinosaur, and three weave around themselves with overpasses and hedges so you keep seeing the other racers
- **Progression:** you start with 4 racers and the Hatchling Cup. Finishing in the top 3 of a cup opens the next cup (and its tracks in Single Race), and the first five cups each unlock a new racer, and the Fire and Star Cups win 🔥 Flame and ⭐ Gold kart paint (pick it on the racer screen). Kids mode opens everything. Parents can open everything, or reset progress, in Options.
- **9 racers**, each with their own glider: flaps, sails, a mid-air dash, a honk hover or a ground slam
- **Drifting** with mini-turbo boosts, ramps, gliding shortcuts and side roads; any route round the course counts
- **Items**: green and red eggs that work like shells, the Blue Comet, oil slicks, tar buckets, Chili Dash, Mega Roar and more, plus a backup item slot. Hold an egg behind you as a shield
- **Rear-view mirror** that pops up when someone's right behind you or an egg is closing in
- **Minimap**, action-replay inset, track sections with their own colours, and chevron signs on tight bends
- **Touch controls**: a drag stick or tap-the-sides steering, with buttons that grow when you have an item
- **Kids Start**: gas and brakes done for you, Easy, tap steering, and a little push on every jump

## Controls (keyboard)

| Key | Action |
|---|---|
| ← → or A D | Steer |
| ↑ or W | Gas |
| ↓ or S | Brake / reverse |
| Space | Jump; hold to drift or glide |
| X or E | Use item |
| C (hold) | Look behind |
| V | Switch minimap view |
| Esc | Pause |

## Controls (game controller)

Laid out like Mario Kart 8 Deluxe, with PlayStation's ✕-to-confirm. Works with DualSense, DualShock 4, Xbox and Switch Pro controllers (the game shows the right button names for each).

| DualSense | Xbox | Action |
|---|---|---|
| Left stick / d-pad | Left stick / d-pad | Steer |
| ✕ (or right stick ↑) | A | Gas |
| □ (or right stick ↓) | X | Brake / reverse |
| R1 / R2 | RB / RT | Hop; hold to drift or glide |
| L1 / L2 | LB / LT | Use item (hold to drag a shield; stick ↓ to throw backwards) |
| △ (hold) | Y | Look behind |
| Touchpad / Create | View | Switch minimap view |
| Options | Menu | Pause |

In menus: d-pad or stick to move, ✕ to pick, ○ to go back, L1/R1 to flip racers and tracks. Rumble can be turned off in Options.

## Tests

`node tests/menu-fit.test.js` checks that every menu screen fits phones, tablets and laptops without scrolling and its Next/Race button is fully on screen.

`node tests/tracks.test.js` builds every track, checks the cups get harder one after another (and each cup ends on its hardest race), that Dragon Castle stays the hard, narrow Star Cup finale, and that rivals drive the hazard-packed tracks without falling.

`node tests/race-finish.test.js` plays out single races and whole cups: results card, next track, the cup podium, trophies saved, and the HATCHED / NEW CUP / NEW PAINT cards (plus losing a cup gives nothing).

`node tests/race-feel.test.js` checks gentle, overridable landing alignment after shortcut jumps, the spare item moving into the main slot, and slipstream drafting, and that rivals go for shortcuts sometimes on Normal/Hard (and never on Easy).

`node tests/gamepad.test.js` drives the game with a fake DualSense: menus, every racing button, pause, rumble and unplugging.

`node tests/menu-locks.test.js` checks the locked racer/track menus: Shopping Kart stays hidden, unlocked items come first, and arrows, swipes, keys and taps never select something locked. It needs Playwright and Chrome (set `CHROME` to the browser path if it isn't `/usr/bin/google-chrome`).
