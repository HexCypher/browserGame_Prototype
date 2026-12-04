import { canOccupy } from '../world/grid.js';

/** Mutable runtime state, separate from generated map data and browser objects. */
export function createState(world, playerConfig, position) {
  const { speed, radius } = playerConfig;
  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(radius) || radius <= 0 || radius >= world.tileSize / 2) {
    throw new TypeError('Player speed must be positive; radius must fit inside a tile.');
  }
  const spawn = { x: (world.spawn.column + 0.5) * world.tileSize, y: (world.spawn.row + 0.5) * world.tileSize };
  const start = position && canOccupy(world, position.x, position.y, radius) ? position : spawn;
  return {
    tick: 0,
    player: { x: start.x, y: start.y, previousX: start.x, previousY: start.y, speed, radius },
  };
}
