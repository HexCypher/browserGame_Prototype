# Architecture

The application composes small, independent modules. There is no framework, global service locator, networking, ECS, or plugin loader. `app.js` is the only composition root allowed to wire systems together; architecture tests enforce lower-level import boundaries.

```mermaid
flowchart LR
  Profile[Validated profile] --> Seed[Seed and covenant]
  Seed --> Generation[Generator and constraints]
  Generation --> World[Immutable world]
  Input[Keyboard, arrows or joystick] --> Intent[Movement intent]
  World --> Simulation[Fixed-step run]
  Intent --> Simulation
  Exclusion[World-space exclusion rectangle] --> Simulation
  Simulation --> State[State and transient events]
  State --> Presentation[Canvas, camera, effects and audio]
  Presentation --> Exclusion
  State --> Results[Completed-run summary]
  Results --> Store[Injected versioned store]
  Store --> Profile
```

## Simulation

`createRun(world, covenant)` creates plain runtime data with status `ready`. The composition root sets `playing` when the user begins. `stepRun(state, world, intent, dt, context)` advances one tick only while playing. Status can become `upgrade`, `dead`, or `won`; the composition root also uses `paused`. Frozen states do not consume simulation time, recharge wards, regenerate health, expire supplies or advance their spawn timer. Rerolls are explicit upgrade-state actions: they change choices, consume one run-local omen and advance seeded randomness, without stepping the world. Eligible unseen choices are preferred, with old eligible choices filling any remaining slots. No-op rerolls preserve both currency and randomness. `chooseBlessing` validates against the currently offered choices before returning to play.

The simulation reads no browser APIs, wall clock, storage, or ambient random source. Movement intent is `{ x, y }`. Magnitudes below one preserve analog movement speed; higher magnitudes are capped. Axis-separated collision substeps are inherited from the foundation. Active skills are automatic combat effects, with timers advancing only in simulation time; passive relics change stats. Neither category adds manual combat inputs.

`content.js` holds covenant, enemy, skill, and passive relic definitions. The immutable `skills` and `relics` catalogs combine into `blessings`, with a stable `category` used by the loadout policy. `loadout.js` owns the independent six-slot limits and shared `canUpgrade` predicate: an owned item may gain ranks up to its cap; a new item also needs room in its category. Offers, reroll availability, and final selection all enforce that predicate. `restore` is allowed only when no eligible item remains. Starting bolts, ward and covenant thorns have ranks from run creation and count as equipped skills. Slot occupancy derives from positive ranks, so there is no second inventory to drift out of sync.

Combat owns weapons, damage, projectile patterns, and boss attacks. Spawning owns bounded candidate sampling and enemy construction. `pickups.js` owns supply placement, expiration, collection and periodic replenishment. `stats.js` owns shared derived combat values, healing accounting and ward/health recovery. `playerStats` exposes a detached snapshot, including `playerLoadout`, for the pause UI. `loadout-panel.js` formats supplied snapshots for the HUD, ascension screen and pause menu; presentation never imports simulation. Run orchestration owns progression, pickups, reliquaries, navigation invalidation, and encounter timing. Explicit calls between these modules make update order visible. Completed records and preferences remain separate from run-local loadouts, so no persistence migration is needed.

`state.randomSeed` is the combat PRNG state. Reproducing a run requires its seed, covenant, input stream, time steps, upgrade decisions, and spawn exclusion rectangles. World generation has its own independent PRNG. Presentation randomness does not affect simulation outcomes.

Events are transient data (`shot`, `hit`, `kill`, `hurt`, `soul`, `level`, `shrine`, `boss`, and others). The composition root drains the array after simulation ticks and passes it to presentation/audio. Effects cannot change combat. Live enemy count is limited to 145 plus a boss; projectiles to 650; pickups to 1,400; ordinary tick events to 160. Presentation separately caps particles, rings, labels, and eight lightning traces. Run metrics count actual health lost/restored, capped damage dealt, blocked bullets and collected supplies. These reset with a new run and are not added to the persistent profile.

## Camera and spawning

`createFixedStep` accumulates elapsed seconds at 60 Hz. Catch-up is capped at 100 ms per animation frame, deliberately discarding excess wall time. Status changes reset accumulated time and input, preventing movement held before a menu from leaking back into play.

The renderer uses the same interpolated position for the player and camera, keeping the player centered even at map boundaries. It draws visible tiles and actors, starts with backing resolution capped at 1.5× DPR and steps down to 1.25× or 1× under sustained frame pressure, and owns resize handling. It calculates a world-space rectangle enclosing the visible area. `app.js` passes that rectangle as `context.spawnExclusion`; simulation never imports screen or camera APIs. Zoom limits prevent unusually wide screens from revealing the whole map and eliminating spawn space.

Enemies sample outside one side of that rectangle with additional clearance. Candidates outside the world or intersecting terrain are rejected, never clamped back into view. Sampling ends after 80 attempts; an impossible spawn is skipped and tried again later. The boss can cross terrain and uses a smaller placement clearance than its combat radius. On the next tick a changed viewport supplies a new exclusion rectangle.

## Navigation and projectiles

The shared world layer provides circle/tile collision, sampled line of sight, and a cardinal breadth-first distance field. The field rebuilds when the player changes tile. Grounded enemies travel directly when they have clearance, otherwise follow descending distances through the map. Wraiths and the boss fly through pillars. A transient spatial grid limits separation and friendly projectile collision queries to nearby enemies. Cells are updated as separation moves enemies, and original array order decides competing projectile hits. The grid is discarded each tick and is never saved in run state. Soft separation may resolve newly introduced overlaps on the following tick. Grounded enemies reuse the same line-of-sight result for navigation and attacks.

Auto-fire chooses the nearest living enemy within range and line of sight. Chain lightning selects distinct targets with line of sight from each previous target and a bounded target count. Radial bone shards reuse the projectile pipeline and cap. Area and projectile-speed upgrades feed shared derived combat values; rendering scales thorn artwork to the matching geometry. Projectiles stop on solid tiles. Acolytes emit aimed fans; gargoyles lock a direction before charging. The boss combines rings, fans, and timed ground circles; circles deal damage only after the warning delay. A rechargeable 36-unit ward intercepts hostile projectiles using swept segment/circle proximity and spends one charge per intercepted bullet. It does not block contact or ground hazards. Armor reduces health damage by a flat amount, with a minimum of one; damage immunity then prevents a stack of overlapping enemies from consuming all health in one tick. Killing the boss switches to victory and clears hostile hazards.

## Supplies

The immutable supply definitions live beside blessings in `content.js`. Initial placement scatters twelve supplies, with the first five near the player. Every fourteen seconds of playing time, two more placement attempts occur within 180–550 units of the player. Each has a 64-candidate budget, requires circle/tile clearance, avoids immediate collection and other supplies, and skips impossible placements. Generated cathedrals already guarantee connected floor tiles. The eighteen-supply cap and ninety-second lifetime bound the population; overall pickup trimming retains supplies while removing older ordinary pickups.

Collection is deterministic and happens after combat. A lodestone marks all loose souls taken and awards their XP exactly once; overflow is handled by subsequent normal ascensions. A cinder seal damages nearby enemies and filters only hostile bullets in range. A winning hit stops further gameplay progression. Supply glyph/color metadata is injected into the renderer by the composition root, preserving module boundaries.

## Input, UI, and audio

Movement input combines the keyboard with exactly one selected touch source. Arrows support simultaneous touches for diagonals. The joystick adapter supports a fixed base and a floating base anchored at the initial playfield touch. `joystickVector` applies a radial dead zone and remaps the remaining displacement to analog speed capped at one. DOM elements and pointer events are adapters around that pure calculation.

One captured pointer owns the stick; unrelated fingers cannot move or release it. Release, pointer cancellation, lost capture, disable, mode change, and disposal clear both the intent and visual displacement. The composition root also clears input on resize/orientation changes and pause. Floating gestures begin on the playfield canvas, so HUD and menu controls never start a stick. Pointer capture keeps tracking outside the initial control area. Keyboard input ignores editable fields and modifier shortcuts, and stays available in every touch mode. Adapters expose `read`, `clear`, and `dispose`; the controller additionally owns `setTouchMode` and `setEnabled`.

The composition root owns DOM controls, focus, status overlays, record finalization, and the animation loop. Losing window focus or hiding the document pauses active play. Overlays make the gameplay controls inert, place focus on a useful action, and keep Tab navigation within the visible panel. The HUD is throttled rather than rebuilt every frame. Pause statistics are built from a snapshot when selected; no game data changes while inspecting them. Pause controls remain sticky while the user scrolls long statistics. Reroll buttons display remaining omens, disable when unavailable, announce replacement choices and return focus to the first choice.

`cathedral-renderer.js` owns procedural art and visual effects. Static terrain uses a 32-entry LRU of padded 384-world-pixel chunks (about 32 MiB of RGBA pixels at capacity). World identity invalidates it. Minimap terrain, enemy bodies, glows, and the resize-dependent vignette are cached separately. Dynamic health bars, attack warnings, player art and the boss remain live; offscreen visuals are culled. Static terrain candles no longer animate their flame shape. `quality.js` lowers pixel cost after 1.5 seconds of sustained missed frames, suppresses optional hit particles/labels while economical, and waits ten smooth seconds before each recovery step. Simulation rules and spawn geometry are independent of resolution. The animation loop paints up to 60 times per second even on faster displays; simulation retains its fixed 60 Hz clock. Relic DOM nodes rebuild only when ranks change. `audio.js` creates a small Web Audio graph only after a user gesture enables sound. Oscillators synthesize the drone, bell, and effects. Audio failure/unsupported APIs do not belong to simulation. The original `canvas-renderer.js` remains a minimal movement-study renderer.

## Persistence

`createStore` takes a storage adapter, key, schema version, and validator. It never resolves browser globals and reports unavailable, incompatible, invalid, empty, loaded, or saved results without throwing storage failures into gameplay.

Profile v1 uses the separate `vesper.profile` key. It stores seed, covenant, preferences, and completed-run records. The additive `touchControls` field accepts `arrows`, `fixed`, or `floating`. Older v1 profiles without it remain valid; `restoreProfile` merges them with the floating-stick default while retaining records and settings. `app.js` guards record finalization so a death or victory is saved once; abandoned runs are not counted. The game deliberately starts at its title screen on reload. The previous session schema and save key remain intact for the movement foundation, but Vesper does not consume them. Future incompatible profile schemas need explicit migrations or a clean fallback.

## Constraint-driven generation

`generateWorld(seed, configuration, extensions)` returns `{ world, diagnostics }` or a bounded `GenerationError`. Mandatory rules protect spawn clearance, minimum walkable area, and cardinal connectivity. Solid borders remain intact. Constraints are not weakened to force success. Output map, tile array, and spawn are frozen.

`generateCathedral` adds the named `processional-aisles` placement rule, preserving a central cross of open floor. It adds four immutable reliquary sites on those aisles. Per-run `used` flags are copied into simulation state; generation data never changes during combat.

Extensions add pure named predicates:

```js
const extensions = {
  placement: [{ name: 'open-center-row', test: (world, cell) => cell.row !== world.spawn.row }],
  world: [],
};
```

World predicates must accept the empty interior and intermediate accepted maps. A failed tentative placement is rolled back. Diagnostics count rejected constraints and attempts. Cardinal connectivity ensures tile-center routes for grounded actors with radius less than half a tile. Larger actors or different terrain will require corresponding traversal constraints. Increment the core generator version if its algorithm changes the seed mapping; cathedral configuration and extension rules are also part of reproducibility.

## Next experiments

Add balance parameters and content through explicit definitions, then extend the owning system. Useful next steps include enemy formation constraints, more authored room structures, and richer weapon interactions. Add headless acceptance tests for deterministic behavior and browser checks for control/layout changes. Keep speculative networking, inventory frameworks, and asset pipelines out until an experiment needs them.
