import { generateWorld } from './generate-world.js';

export function generateCathedral(seed, configuration) {
  const result = generateWorld(seed, configuration, {
    placement: [{ name: 'processional-aisles', test: (world, cell) =>
      Math.abs(cell.column - world.spawn.column) > 2 && Math.abs(cell.row - world.spawn.row) > 2 }],
  });
  const world = result.world, size = world.tileSize;
  const center = { x: (world.spawn.column + .5) * size, y: (world.spawn.row + .5) * size };
  const offset = Math.floor(Math.min(world.columns, world.rows) / 4) * size;
  const shrines = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([x, y], id) =>
    Object.freeze({ id, x: center.x + x * offset, y: center.y + y * offset }));
  return { ...result, world: Object.freeze({ ...world, theme: 'cathedral', shrines: Object.freeze(shrines) }) };
}
