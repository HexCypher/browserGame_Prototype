# VESPER · The Black Bell

A dark high fantasy survival bullet hell, built with HTML, CSS, and native JavaScript modules. The second experiment turns the movement foundation into a complete short run through a ruined cathedral. No packages, engine, asset downloads, bundler, or installation step. All art is drawn with Canvas and CSS; optional audio is synthesized locally.

**[Play in your browser](https://hexcypher.github.io/browserGame_Prototype/)**

## The vigil

Choose a covenant, gather lost souls, and survive until the Black Bell awakens at **02:30**. Defeat the Bellkeeper to win. Your weapon fires automatically at nearby visible enemies. You stay at the center of the screen while the world moves around you; enemies spawn beyond the current view, including on phones and near map edges.

| Covenant | Starting advantage |
| --- | --- |
| The Penitent | Higher vitality and stronger single bolts |
| The Oracle | Twin bolts and wider soul gathering, with less vitality |
| The Exile | Faster movement and a starting Crown of thorns skill |

Souls attract when you approach them. Ascending pauses the world and offers up to three blessings, split into **Active Skills** and **Passive Relics**. You have **six slots in each category**. Active skills fire automatically; passive relics boost your stats. Four gold reliquaries, marked on the minimap, each restore health and grant souls once per run.

All covenants start with **Votive bolts** and **Pilgrim’s ward**, occupying two skill slots. The Exile also starts with **Crown of thorns**, using a third. Other skills are **Hallowed censer**, **Storm reliquary**, and **Grave bloom**. The starting bolts and ward have one base rank and improve through passive relics; the other skills have four ranks. The current catalog contains six skills in total, with the same slot policy ready for future additions.

Choose up to six of eleven passive relics: bolt/shard damage, reload speed, bullet count, movement, maximum health, pickup radius, ward capacity/recharge, armor, regeneration, area size, and projectile speed. Covenant starting stat advantages do not occupy relic slots. An item's higher ranks always use its existing slot. Once a category is full, level-up offers and rerolls only include upgrades to items already equipped in that category. When your equipped build is fully upgraded and no new item can fit, **Last mercy** restores health. The HUD, level-up screen, and **Pause → Statistics** show both categories and their slot counts.

Ghouls pursue, wraiths drift through ruins, acolytes fire fans, and gargoyles telegraph a charge. The Bellkeeper releases rotating rings, aimed volleys, and delayed ground attacks, becoming more dangerous below half health. Bright rose projectiles are hostile; pale gold projectiles are yours. Pillars block movement and projectiles; flying enemies can cross them.

## Wards, supplies and rerolls

Every covenant begins with one **ward charge**. It intercepts a hostile bullet before it reaches you, then replenishes one charge every 8 seconds. The blue ring and HUD show charge capacity and recharge progress. **Saint’s aegis** increases capacity and shortens recharge. Contact and ground attacks still require dodging; **Ossuary plate** reduces health damage and **Living covenant** regenerates health.

Start each vigil with **3 blessing rerolls**. Tap Reroll during ascension to spend one and draw different eligible choices. Rerolling keeps the world paused. Raven’s omens replenish rerolls, up to 9. No charge is spent when every remaining blessing is already shown.

Twelve supplies are scattered at the start, including five near the starting area. Two more attempt to spawn near the player every 14 seconds. They last 90 seconds, with at most 18 present. Supply icons also appear on the minimap.

| Supply | Effect |
| --- | --- |
| Crimson chalice | Restore 30 health |
| Ward ember | Refill all ward charges |
| Raven’s omen | Add one blessing reroll |
| Soul lodestone | Gather every loose soul on the map |
| Cinder seal | Deal 80 damage nearby and erase hostile bullets in a 350-unit radius, scaled by area reach |

**Storm reliquary** chains lightning through visible enemies every 3.5 seconds. **Grave bloom** fires radial bone shards every 5 seconds. Both work automatically. Higher ranks improve them; armor, regeneration, projectile speed, and area reach add more ways to shape a run.

Open **Pause → Statistics** for your equipped build, current health, movement, pickup radius, volley/reload time, projectile speed/count, damage, armor, regeneration, area scaling, ward recharge, skill effects, and run totals. These values include current upgrades. The pause menu also contains a supply guide.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys, in every mode | Choose arrows, stationary joystick, or floating joystick |
| Choose blessing | 1 / 2 / 3, or click | Tap a card |
| Pause / resume | Escape or P | Pause and Return buttons |
| Reroll blessings | Click Reroll | Tap Reroll |
| View current stats | Pause → Statistics | Pause → Statistics |

Choose **Touch movement** on the title or pause screen. The preference is saved on this device. Floating joystick is the default for new profiles and older profiles without a movement setting. A previously saved choice is retained; select Floating joystick once to switch it.

- **On-screen arrows:** hold directional buttons; multiple touches combine for diagonals.
- **Stationary joystick:** drag the fixed pad at the lower left. Small drags move slowly; larger drags reach normal movement speed.
- **Floating joystick:** touch and drag anywhere on the playfield. The stick appears at that starting point and disappears on release. Menu and HUD controls remain independently tappable.

Joysticks have a dead zone to prevent drift and a circular speed limit so diagonals are not faster. One finger owns the joystick until released; another touch cannot steal it. Releasing, cancelling a touch, resizing/rotating, pausing, or changing modes clears movement. There are no manually activated combat skills or ability buttons; Space, Shift, and E have no combat binding. Weapons need no aiming or fire button.

Leaving the window or switching tabs pauses the run. Resume explicitly. Sound defaults off; use the sound toggle for the ambient drone and combat cues. Reduced effects removes damage flashes, hit particles, floating damage numbers, and drifting dust; the system motion preference supplies its initial default. These options are also available before starting.

## Run locally

Use Node 22 or newer; CI uses Node 24. Commands work on Windows, macOS, and Linux:

```sh
npm run dev
```

Open `http://127.0.0.1:4173/`. On PowerShell installations that restrict script execution, use `npm.cmd run dev`. No `npm install` is needed. Serve modules over HTTP; opening `index.html` with `file://` is unsupported.

For a phone on your local network, run `npm run dev -- --host 0.0.0.0` and visit `http://<your-computer-LAN-address>:4173/`. The normal command binds only to loopback. Modern desktop and mobile browsers need ES modules, Canvas 2D, Pointer Events, and ResizeObserver. Audio and fullscreen degrade gracefully when unsupported. Responsive layouts are checked at desktop, phone portrait, and phone landscape sizes; this is not a claim of exhaustive physical-device testing.

## Records and seeds

The cathedral seed, covenant, touch-control choice, sound/effect preferences, completed vigils, victories, longest survival, and highest kill count are saved on this device using a validated versioned profile. Existing records and preferences are retained when adding the new touch-control field. Records update only after death or victory; restarting or abandoning a run does not count as completing it. Active runs are **not** restored after reload. Storage failure leaves play available for the current page session. The previous movement experiment's save key is left untouched.

Open **Cathedral seed** on the title screen to change the map. The same seed and generation configuration reproduce the same map. Combat is also deterministic given the same seed, covenant, fixed ticks, input, upgrade decisions, and world-space spawn exclusion rectangles; changing viewport size changes spawn opportunities.

## Development

| Location | Responsibility |
| --- | --- |
| `src/app.js` | Composition, lifecycle, overlays, UI, and saving records |
| `src/config.js` | Map and timing configuration |
| `src/simulation/` | Run state, combat, spawning, blessings, content, deterministic random state |
| `src/presentation/` | Cached Canvas art, adaptive resolution, effects, minimap, camera, and synthesized audio |
| `src/input/` | Keyboard, directional buttons, and stationary/floating analog joysticks |
| `src/persistence/` | Injected storage and validated profile envelopes |
| `src/generation/` | Bounded seeded generation with named constraints |
| `src/world/` | Collision, line of sight, and shared navigation field |
| `src/core/` | Fixed-step timing |
| `tests/` | Node's built-in test runner |
| `scripts/` | Cross-platform dev server, syntax checks, and static packaging |

See [architecture and extension contracts](docs/architecture.md), [the original survival experiment](docs/experiment-02.md), [the mobile-control experiment](docs/experiment-03.md), and [wards, supplies and relics](docs/experiment-05.md), and [six skills and six passive relics](docs/experiment-06.md). The original small movement, camera, generic store, and session modules remain available for isolated experiments; Vesper uses the run/profile adapters.

```sh
npm run check
npm run build
npm run preview
```

`check` parses every JavaScript module and runs the headless tests. The suite covers generation, collision, input cleanup, camera centering, offscreen spawning, combat, navigation, deterministic replay, rerolls, shields, armor, regeneration, periodic supplies, stat accuracy, death/victory, persistence, and three-minute runs with ordinary and fully upgraded loadouts. It also builds the site and fetches every imported module through a nested Pages-style URL. The stress test uses extra health to reach later systems; it is a stability check, not a difficulty assessment.

`build` copies only `index.html`, `src/`, and `styles/` into ignored `dist/`, with `.nojekyll`. There is no transpilation or minification. All imports and assets use relative paths. The dev server has no hot reload; refresh after editing.

## Performance

Terrain, ordinary enemy art, glows and the minimap background are cached. Nearby-enemy queries replace all-enemy collision scans; offscreen effects are culled. Drawing is limited to 60 frames per second and canvas resolution adapts under sustained load, without changing simulation speed, enemy counts, damage, or attack warnings. Reduced effects remains available for a lighter presentation.

`npm run benchmark` measures a repeatable dense simulation scene (145 enemies, 600 starting projectiles, 1,200 pickups). It reports median and p95 tick time after warm-up; it does not measure GPU cost or physical-phone FPS. To compare another checkout with the same fixture, run `node scripts/benchmark.mjs /path/to/other/checkout`. See [performance experiment and validation](docs/experiment-04.md).

## Deployment

[Check and deploy](.github/workflows/pages.yml) runs tests on Windows, macOS, and Linux for pushes and pull requests. A successful push to the default branch (`main`) builds and publishes GitHub Pages. Feature branches and PRs run checks without publishing. Manual dispatch deploys only from the default branch. No personal access tokens or repository secrets are required.

Repository: [HexCypher/browserGame_Prototype](https://github.com/HexCypher/browserGame_Prototype). Pages publishing is configured to use GitHub Actions. For another repository, select **Settings → Pages → Build and deployment → GitHub Actions** and restrict its deployment environment to the default branch.
