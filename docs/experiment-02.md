# Experiment 02 — The Black Bell

Historical notes for release 0.2.0. [Experiment 03](experiment-03.md) replaces the active combat skills with movement-only play and adds selectable mobile controls.

This experiment asks whether the centered-camera movement foundation can support a readable gothic survival run with automatic combat, meaningful movement, short upgrade decisions, and an ending.

## Implemented

- A seeded 64×64 cathedral with open processional aisles, stone obstacles, candlelight, and four healing reliquaries.
- Three covenants; four common enemy types; a two-phase boss arriving at 150 active seconds.
- Auto-fire bolts, invulnerable dash, bullet-clearing Absolution, nine repeatable blessings, orbiting thorns, and periodic area pulses.
- Souls, health drops, a minimap, danger telegraphs, combat effects, optional synthesized sound, pause and results screens.
- Keyboard and pointer/touch controls, reduced effects, and local preferences/records.

## Validation

The automated suite contains 34 checks, including deterministic replay, 1,500 offscreen spawn samples across viewport shapes and map corners, cathedral connectivity across multiple seeds, ability cooldowns, walls, enemy patterns, boss phases, upgrade caps, death/victory, input cleanup, and persistence. A three-minute stress run reaches the boss while checking finite coordinates, valid player geometry, and entity caps. Extra health in that test isolates stability from balance.

Browser checks exercise starting, covenant selection, movement, soul collection, two ascensions, keyboard and button abilities, native Space selection on upgrade cards, pause/resume, sound toggling, and reduced effects. Layouts are inspected at 1280×800, 390×760, and 844×390. No browser warnings or errors were observed during those checks. Phone viewport testing does not replace testing real mobile hardware.

## Deliberate limits

Balance is experimental. The map is a single connected field of ruins, not a campaign or authored dungeon. There is no meta-progression, mid-run restore, equipment inventory, networking, or external asset pipeline. Enemy separation is quadratic but capped; navigation is shared rather than computed separately per enemy. The prototype uses Canvas 2D and DOM overlays and can evolve each subsystem independently.
