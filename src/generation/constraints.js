import { isWalkable } from '../world/grid.js';

// Placement rules inspect a candidate before it becomes solid.
export function outsideSafeZone({ spawn, safeRadius }, { column, row }) {
  return Math.max(Math.abs(column - spawn.column), Math.abs(row - spawn.row)) > safeRadius;
}

export function preservesWalkableRatio(world) {
  const floorCount = world.tiles.reduce((sum, tile) => sum + (tile === 0 ? 1 : 0), 0);
  return floorCount / (world.columns * world.rows) >= world.minWalkableRatio;
}

export function allFloorConnected(world) {
  const start = world.spawn.row * world.columns + world.spawn.column;
  if (world.tiles[start] !== 0) return false;
  const visited = new Uint8Array(world.tiles.length);
  const queue = new Int32Array(world.tiles.length);
  let head = 0, tail = 1;
  queue[0] = start; visited[start] = 1;
  while (head < tail) {
    const cell = queue[head++], column = cell % world.columns, row = Math.floor(cell / world.columns);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nextColumn = column + dx, nextRow = row + dy;
      if (!isWalkable(world, nextColumn, nextRow)) continue;
      const next = nextRow * world.columns + nextColumn;
      if (!visited[next]) { visited[next] = 1; queue[tail++] = next; }
    }
  }
  return tail === world.tiles.reduce((sum, tile) => sum + (tile === 0 ? 1 : 0), 0);
}

export const defaultConstraints = Object.freeze({
  placement: Object.freeze([{ name: 'spawn-clearance', test: outsideSafeZone }]),
  world: Object.freeze([
    { name: 'walkable-area', test: preservesWalkableRatio },
    { name: 'connected-floor', test: allFloorConnected },
  ]),
});
