// Experiment values belong here; systems receive configuration explicitly.
export const config = Object.freeze({
  fixedDelta: 1 / 60,
  maxFrameDelta: 0.1,
  player: Object.freeze({ speed: 180, radius: 10 }),
  world: Object.freeze({
    columns: 48,
    rows: 40,
    tileSize: 40,
    obstacleCount: 170,
    safeRadius: 3,
    minWalkableRatio: 0.75,
    maxAttempts: 4000,
  }),
  defaultSeed: 'first-light',
});
