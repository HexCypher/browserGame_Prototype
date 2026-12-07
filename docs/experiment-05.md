# Experiment 05: wards, omens and automatic relics

Version 0.5.0 extends the one-handed survival loop with defensive choices, supplies, new automatic weapons and an inspectable character build. No combat buttons or new keyboard-only abilities are introduced. Floating joystick remains the default, and saved control preferences are retained.

## Rules

- Every covenant starts with one ward charge; each charge blocks one hostile projectile at a 36-unit radius. Recharge takes eight seconds per charge. Three aegis ranks raise capacity to four and reduce recharge to 5.75 seconds. Contact and ground hazards bypass the ward.
- Armor reduces each health hit by two per rank, up to eight. A hit still deals at least one damage. Regeneration adds 0.6 health per second per rank, up to 2.4, capped at maximum health.
- Each run starts with three rerolls. Spending one keeps the ascension screen open and prioritizes blessings absent from the current offer. With fewer available alternatives, eligible previous choices fill the offer. Rerolls cannot spend currency when no alternative remains. Raven’s omens add one, up to nine.
- Twelve supplies are scattered initially; five attempt placement nearby, one of each type. Two more attempt to spawn every fourteen seconds, with an eighteen-supply cap and ninety-second lifetime. Placement is bounded and rejects solid terrain. Pause, ascension and end states freeze all timers.
- Chalices heal 30; ward embers refill the shield; omens add rerolls; lodestones gather all loose souls; cinder seals deal 80 damage and remove hostile bullets within 350 units multiplied by area scale. Collection can trigger multiple sequential ascensions without losing excess XP.
- Storm reliquary starts with two distinct targets at 30 damage per target, firing every 3.5 seconds. Further ranks add one target and 12 damage, to five targets at 66 damage. Walls stop each link. Initial targeting reaches 500 units; jump range starts at 190 and scales with area.
- Grave bloom starts with eight radial shards every five seconds, each dealing 70% bolt damage, with two additional shards per further rank. Shards move at 65% bolt speed and use the existing projectile cap and collisions.
- Silver flight multiplies bolt/shard speed by 1.2 per rank. Sacred geometry multiplies thorn orbit/size, pulse radius and lightning jump range by 1.2 per rank, and also scales the cinder seal radius.

## Player feedback

The HUD shows ward charges and time to the next charge; the player has a segmented blue ward ring. Supplies have distinct cached circular glyphs, minimap marks and collection messages. New weapons have bounded lightning traces and pale bone projectiles. The pause menu includes a supply guide and Statistics, with sticky navigation and responsive stat grids.

Statistics report current health, armor, regeneration, movement, pickup radius, reload/volley interval, attack rate, projectile speed/count, damage, area scale, shield recovery, relic parameters, rerolls, elapsed time, XP souls, kills, blocked bullets, supplies, and actual damage/healing totals. Reload describes automatic bolt cadence, not a magazine system. Values come from the same derived-stat functions used by combat.

## Validation

58 automated tests pass, including the existing spawning, input, persistence, cache and distribution coverage. New tests exercise shield tunneling, depletion and recharge; contact/hazard bypass; armor minimum damage; regeneration caps; frozen timers; reroll currency and seed safety; supply placement, caps, expiry and effects; lightning uniqueness and occlusion; shard counts and speed; matching stat values; and deterministic three-minute runs with every blessing fully upgraded.

Browser checks cover 412x915 portrait, 915x412 landscape and 1280x800 desktop layouts. A normal run collected an omen and a lodestone, rerolled multiple offers, processed several sequential ascensions, and unlocked Grave bloom, Storm reliquary, regeneration, projectile speed and aegis. Pause statistics reflected the upgraded values, including two ward charges, 7.25-second recharge, 0.6 health/second and 792-unit/second bolt speed. Long stats remain reachable by scrolling, and the Resume control stays visible. No console warnings or errors appeared during these checks.

The existing dense simulation benchmark measured about 0.157 ms median / 0.193 ms p95 per tick locally, compared with about 0.146 / 0.178 ms for 0.4.0 in this session. This synthetic CPU measurement includes the new base ward and bookkeeping; it does not measure physical-device FPS or GPU time. New effects and supplies are bounded, and the previous terrain/sprite caches and adaptive graphics remain enabled. Pixel 8 Pro / GrapheneOS / Firefox hardware testing remains external to this environment.
