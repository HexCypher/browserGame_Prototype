import { createRandom } from './random.js';
import { defaultConstraints } from './constraints.js';

export const GENERATOR_VERSION = 1;

export class GenerationError extends Error {
  constructor(message, diagnostics = {}) {
    super(message);
    this.name = 'GenerationError';
    this.diagnostics = diagnostics;
  }
}

function validateConfig(config) {
  const { columns, rows, tileSize, obstacleCount, safeRadius, minWalkableRatio, maxAttempts } = config;
  if (![columns, rows, tileSize, obstacleCount, safeRadius, maxAttempts].every(Number.isSafeInteger) ||
      columns < 8 || rows < 8 || columns > 128 || rows > 128 || tileSize < 8 || tileSize > 256 ||
      obstacleCount < 0 || safeRadius < 0 || safeRadius >= Math.min(columns, rows) / 2 - 1 ||
      maxAttempts < 1 || maxAttempts > 100000 || !Number.isFinite(minWalkableRatio) ||
      minWalkableRatio <= 0 || minWalkableRatio > 1) {
    throw new GenerationError('Invalid map dimensions, density, clearance, or attempt budget.');
  }
  const availableFloor = (columns - 2) * (rows - 2);
  const safeArea = (safeRadius * 2 + 1) ** 2;
  if (obstacleCount > availableFloor - safeArea ||
      (availableFloor - obstacleCount) / (columns * rows) < minWalkableRatio) {
    throw new GenerationError('Requested obstacles conflict with spawn clearance or minimum walkable area.');
  }
}

/** Deterministic rejection sampling. Constraints are named, pure, read-only predicates.
 * Extensions add rules; mandatory baseline constraints always remain in force.
 */
export function generateWorld(seed, config, extensions = {}) {
  validateConfig(config);
  const random = createRandom(seed);
  const placementRules = [...defaultConstraints.placement, ...(extensions.placement ?? [])];
  const worldRules = [...defaultConstraints.world, ...(extensions.world ?? [])];
  const rules = [...placementRules, ...worldRules];
  if (rules.some(rule => !rule || typeof rule.name !== 'string' || !rule.name || typeof rule.test !== 'function') ||
      new Set(rules.map(rule => rule.name)).size !== rules.length) {
    throw new GenerationError('Constraint names must be unique and each rule needs a test function.');
  }
  const { columns, rows, tileSize, safeRadius, minWalkableRatio, obstacleCount, maxAttempts } = config;
  const world = {
    seed, generatorVersion: GENERATOR_VERSION, columns, rows, tileSize,
    safeRadius, minWalkableRatio,
    spawn: { column: Math.floor(columns / 2), row: Math.floor(rows / 2) },
    tiles: Array(columns * rows).fill(0),
  };
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    if (column === 0 || row === 0 || column === columns - 1 || row === rows - 1) world.tiles[row * columns + column] = 1;
  }
  const diagnostics = { attempts: 0, placed: 0, requested: obstacleCount, rejected: Object.create(null) };
  const reject = name => { diagnostics.rejected[name] = (diagnostics.rejected[name] ?? 0) + 1; };
  for (const rule of worldRules) {
    if (!rule.test(world)) throw new GenerationError(`Initial map violates constraint: ${rule.name}.`, diagnostics);
  }
  while (diagnostics.placed < obstacleCount && diagnostics.attempts < maxAttempts) {
    diagnostics.attempts++;
    const candidate = { column: 1 + Math.floor(random() * (columns - 2)), row: 1 + Math.floor(random() * (rows - 2)) };
    const index = candidate.row * columns + candidate.column;
    if (world.tiles[index] !== 0) { reject('occupied'); continue; }
    const placementFailure = placementRules.find(rule => !rule.test(world, candidate));
    if (placementFailure) { reject(placementFailure.name); continue; }
    world.tiles[index] = 1;
    const worldFailure = worldRules.find(rule => !rule.test(world));
    if (worldFailure) { world.tiles[index] = 0; reject(worldFailure.name); continue; }
    diagnostics.placed++;
  }
  if (diagnostics.placed !== obstacleCount) {
    throw new GenerationError(`Placed ${diagnostics.placed}/${obstacleCount} obstacles in ${maxAttempts} attempts; constraints were not relaxed.`, diagnostics);
  }
  // The simulation and renderer share immutable map data, never the generator's working state.
  return {
    world: Object.freeze({ ...world, spawn: Object.freeze(world.spawn), tiles: Object.freeze(world.tiles) }),
    diagnostics,
  };
}
