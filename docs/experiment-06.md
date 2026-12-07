# Experiment 06: Six skills, six passive relics

Version 0.6.0 separates automatic combat effects from passive stat boosts. No new combat buttons or dependencies are introduced.

## Build rules

- Six **Active Skill** slots: Votive bolts, Pilgrim’s ward, Crown of thorns, Hallowed censer, Storm reliquary, and Grave bloom. Bolts and ward start equipped; the Exile also starts with thorns. All skills act automatically.
- Six **Passive Relic** slots chosen from eleven stat boosts. Character starting stat advantages are free; a selected passive type takes one slot regardless of rank.
- Existing item upgrades remain eligible when their category is full. New items from that category are excluded from offers and rerolls and rejected on selection, including stale choices.
- A full, fully upgraded build receives the health restoration fallback. A reroll with no eligible alternative consumes neither an omen nor random state.
- Two six-slot rows appear on the HUD and ascension screen. Pause statistics adds a named inventory with ranks. Gold denotes skills; green denotes passive relics; text labels identify both.

## Passive relics

| Stat | Relic |
| --- | --- |
| Bolt and bone-shard damage | Blood scripture |
| Reload / volley interval | Fevered prayer |
| Bullets per volley | Splintered vow |
| Movement speed | Gravewalker |
| Maximum health | Undying heart |
| Pickup radius | Soul lantern |
| Ward capacity and recharge | Saint’s aegis |
| Armor | Ossuary plate |
| Health regeneration | Living covenant |
| Area size and reach | Sacred geometry |
| Projectile speed | Silver flight |

Health remaining, ward charges, rerolls, level and run totals are current resources or counters, rather than additional passive types. Existing healing and refill effects on upgrades are retained.

## Validation

Loadout tests cover covenant starting slots, six independent slots per category, rank upgrades at capacity, rejection of a seventh passive, eligibility during rerolls, exhausted-build restoration, detached stat snapshots, and deterministic progression through 120 choices. The three-minute combat stress test now equips a legal six-skill/six-relic build. Existing generation, mobile controls, paused-state, combat, persistence, rendering and distribution checks remain in place.
