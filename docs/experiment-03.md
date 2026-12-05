# Experiment 03 — Movement-first mobile controls

The player chooses on-screen arrows, a stationary joystick, or a floating joystick from the title or pause screen. The stationary joystick is the default. WASD and arrow keys continue to work in all modes. The saved choice is an additive profile field; existing records and settings are retained.

Both joysticks support analog movement, a radial dead zone, normalized diagonals, pointer capture, and one-finger ownership. The floating stick appears where a playfield touch begins and disappears when it ends. Releasing, cancellation, lost capture, resize, pause, mode changes, and disposal clear movement. HUD/menu controls do not initiate floating gestures.

The active combat skills have been removed from simulation, input bindings, HUD, effects, audio, and upgrade content. Eight passive blessings remain. Weapons, circling thorns, and periodic censer pulses activate automatically. Reliquaries heal and grant souls. Movement and positioning are the player's combat inputs.

The automated suite covers analog/dead-zone math, captured-pointer lifecycles, unrelated touches, control switching, keyboard coexistence, legacy profile restoration, removal of active-skill behavior, and continued automatic weapon/relic attacks. Existing deterministic replay, boss, generation, collision, and three-minute stability checks remain in place. Real-device playtesting and balance tuning remain useful follow-up experiments.

Browser checks exercise stationary movement, floating drag/release, held arrows, keyboard movement, pause-screen mode changes, saved preference restoration, and automatic combat at phone viewport sizes. Layouts are inspected at 390×760, 844×390, and 320×568. Pointer-event tests cover cancellation and second-finger interference; browser viewport checks do not substitute for physical-device testing.
