# Experiment 04: one-handed defaults and dense-scene performance

Version 0.4.0 defaults new profiles to floating joystick. Missing movement settings in older v1 profiles acquire the same default; an existing saved choice remains intact. All three touch modes and desktop WASD/arrow movement remain available. Manually activated combat skills were removed in 0.3.0 and remain absent: there are no dash/Absolution inputs, cooldowns, buttons, or upgrades. Weapons and passive relics fire automatically.

## Changes

- A transient uniform spatial grid replaces all-pairs separation and all-enemy friendly projectile scans. Squared distances reject distant candidates without square roots. Hit order remains stable, and cells update after separation. Newly introduced soft overlaps can resolve on the next tick.
- Grounded enemies reuse line of sight for pursuit. Navigation and tile collision avoid repeated small array allocations. Distant pickups skip attraction/collection work early.
- A bounded terrain chunk cache retains stonework and static candle art. Ordinary enemy bodies, glow images, the minimap background, and the vignette are cached. Health bars and attack telegraphs remain dynamic. Offscreen projectiles and effects are culled.
- Canvas backing resolution starts capped at 1.5x and falls to 1.25x/1x under sustained missed frames; optional hit particles and damage labels are suppressed while economical. Recovery is deliberately slower. Drawing is capped at 60 Hz on faster displays, and unchanged relic ranks no longer rebuild DOM nodes.
- World size, spawn exclusion, entity caps, weapon damage, and the fixed simulation tick are unchanged. Caches and quality decisions stay entirely in presentation; runtime state remains serializable and replayable.

## Validation (December 6, 2026)

46 automated tests pass, including three-minute survival stress, deterministic replay, offscreen spawning near map edges, legacy ability no-ops, collision candidate coverage, cell movement, hit priority, cache invalidation/eviction, and quality recovery. The distribution smoke test loads every imported module under a nested Pages path.

The same `scripts/benchmark.mjs` fixture was run against baseline commit `131374e` and this version, with 145 enemies, 600 starting projectiles and 1,200 pickups. Each sample advances 30 simulation ticks from a fresh clone; ten warm-up batches precede fifty measured batches. This is a synthetic workload, not a difficulty or phone-FPS test.

| Local measurement | Baseline | 0.4.0 |
| --- | ---: | ---: |
| Median simulation tick | 0.443 ms | 0.141 ms |
| p95 simulation tick | 0.512 ms | 0.171 ms |
| Median browser drawing submission | 2.3 ms | 1.4 ms |
| p95 browser drawing submission | 2.8 ms | 1.9 ms |

The separate browser rendering comparison used the same generated map and fixed dense scene, a panning camera, a 587x800 canvas at DPR 1, and a minimap refresh every sixth frame. Each pass warmed up for 60 frames and measured 240 frames, in baseline/current/current/baseline order. Both repeats agreed at the shown precision. Timing covered synchronous Canvas command submission, not GPU completion or the entire application frame. The temporary comparison harness was local and is not part of the published game.

Browser checks covered a fresh floating-stick profile, retaining a previous stationary preference, pointer drag, WASD movement, centered camera, pause/resume, and portrait 412x915, landscape 915x412, and desktop 1280x800 layouts. No browser console warnings/errors appeared during this smoke test. Landscape overlays scroll vertically.

The reported device is a Pixel 8 Pro running GrapheneOS and Firefox. That physical device/browser combination was not available for these measurements. The changes reduce CPU drawing and simulation work and bound high-DPR pixel cost, but the table does not establish a phone frame rate. Check the title screen for v0.4.0 after refreshing the published page; select Floating joystick once if a previous control preference was saved.
