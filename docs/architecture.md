# Architecture

The application is an explicit composition of small modules. There is no global service locator, event bus, ECS, plugin loader, or framework. Add those only when an actual experiment needs them.

```mermaid
flowchart LR
  Seed[Seed + configuration] --> Generation[Generator + constraints]
  Generation --> World[Immutable world]
  Input[Keyboard / pointer] --> Intent[Movement intent]
  Intent --> Simulation[Fixed-step simulation]
  World --> Simulation
  Simulation --> State[Runtime state]
  State --> Presentation[Canvas + camera]
  World --> Presentation
  State --> Snapshot[Session snapshot]
  Snapshot --> Persistence[Versioned storage adapter]
  Persistence --> Restore[Validated seed + position]
  Restore --> Seed
```

`app.js` wires the flow, restores a session, owns pause/focus behavior, and decides when to save. Lower-level systems cannot import the composition root. The tests enforce module boundaries.

## Contracts

### Simulation

`createState(world, playerConfig, position?)` creates mutable runtime state. `stepSimulation(state, world, intent, dt)` advances exactly one tick. It reads no time, viewport, DOM, storage, or random source. Replay is the same initial world/state plus the same sequence of intents and time steps.

Movement intent is `{ x, y }`, with each input adapter reducing physical controls to that data. Magnitude is capped at one so diagonal movement is not faster. Solid tiles and map bounds use circle-vs-tile collision. Axis-separated substeps prevent tunneling and allow wall sliding. A future system can run immediately after movement in `stepSimulation`; keep rendering and side effects outside it.

### Time and presentation

`createFixedStep` accumulates elapsed seconds and invokes the simulation at 60 Hz. Catch-up is capped at 100 ms per frame; excess wall time is intentionally discarded. Pause resets accumulated time. `requestAnimationFrame` belongs to the composition root.

Presentation interpolates previous/current player positions using the remaining accumulator fraction. It uses the same interpolated position for the camera and marker, keeping the marker exactly centered. Camera offsets never enter world state, including at map boundaries. Rendering only visits visible tiles and caps the canvas backing scale at 2× device pixel ratio.

### Input and lifecycle

Keyboard input ignores editable fields and modifier shortcuts. Pointer input uses pointer capture, supports simultaneous directions, and clears on pointer cancellation or lost capture. Focus/visibility loss clears all intent and pauses; resume is explicit. Adapters expose `read`, `clear`, and `dispose`. Future gamepad input should implement the same methods and join the input controller's sources.

### Persistence

The generic store receives a storage adapter, key, version, and validation function. It accepts the synchronous `getItem` / `setItem` interface rather than referring to `localStorage` directly. Its results distinguish empty, invalid, incompatible, unavailable, loaded, and saved states.

Session schema v1 stores seed, generator version, and finite world coordinates. Browser APIs are resolved only in `app.js`. Restoration revalidates geometry before accepting position; an invalid position uses spawn. Changing the generator version keeps the seed but drops the old position. Unsupported session schema versions start a fresh session. Add an explicit migration when a real older schema needs preservation; do not silently reinterpret it.

### Constraint-driven generation

`generateWorld(seed, worldConfig, extensions?)` produces `{ world, diagnostics }` or throws `GenerationError`. There is no camera, renderer, input, or storage dependency. Each call owns its PRNG. The output map, tile array, and spawn are frozen.

The current algorithm places single solid tiles with deterministic rejection sampling. Mandatory rules keep a clear spawn zone, enforce a minimum walkable ratio, and keep every floor tile reachable by cardinal movement. Border tiles remain solid. Attempt budgets are finite and constraints are never weakened to force success.

Extensions supply named, read-only predicates:

```js
const extensions = {
  placement: [{
    name: 'keep-center-row-open',
    test: (world, candidate) => candidate.row !== world.spawn.row,
  }],
  world: [], // Run after tentative placement; false rolls that candidate back.
};
const result = generateWorld('experiment-02', config.world, extensions);
```

World predicates must accept the initial empty interior and every intermediate accepted map. Final-only constraints (such as a minimum feature count) belong in a later validation phase if an experiment introduces them. Rules must be pure and deterministic. `diagnostics` counts attempts, accepted placements, and rejection reasons, making failed seeds reproducible. Keep failed configuration/seed pairs in tests when changing an algorithm. Increment `GENERATOR_VERSION` when an algorithm change alters the seed-to-map mapping.

Connectivity here means cardinal reachability of floor tiles. The player radius is required to be less than half a tile, so that topology also gives physically passable tile-center routes for the current collision model. More complex terrain or differently sized entities will need corresponding traversal constraints.

## Incremental experiments

1. Write down one behavior and one observable acceptance check.
2. Change its owning system and explicit configuration. Keep DOM and side effects at the edges.
3. Add a headless test when the behavior is deterministic; manually check browser controls and layout when they change.
4. Try known and new seeds, narrow/landscape viewports, and interrupted input.
5. Commit the experiment independently. PR checks run without publishing; only the default branch deploys.

Workers, asset pipelines, audio, networking, and combat are intentionally absent. Move expensive generation to a Worker only if measured map sizes warrant it; the data-only interface already permits that change.
