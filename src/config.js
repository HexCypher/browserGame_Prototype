// Experiment values belong here; systems receive configuration explicitly.
export const config = Object.freeze({
  fixedDelta: 1 / 60,
  maxFrameDelta: 0.1,
  player: Object.freeze({ speed: 220, radius: 12 }),
  world: Object.freeze({
    columns: 64,
    rows: 64,
    tileSize: 48,
    obstacleCount: 190,
    safeRadius: 5,
    minWalkableRatio: 0.8,
    maxAttempts: 4000,
  }),
  defaultSeed: 'the-black-bell',
});
