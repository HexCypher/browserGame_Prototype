import { isWalkable, canOccupy } from './grid.js';

const CARDINAL = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const NEIGHBORS = [[0, 0], ...CARDINAL];

/** Shared cardinal flow field; one flood fill when the player's tile changes. */
export function buildFlowField(world, position) {
  const column = Math.floor(position.x / world.tileSize), row = Math.floor(position.y / world.tileSize);
  const distances = new Int16Array(world.tiles.length).fill(-1);
  const queue = new Int32Array(world.tiles.length);
  if (!isWalkable(world, column, row)) return distances;
  const start = row * world.columns + column;
  let head = 0, tail = 1; queue[0] = start; distances[start] = 0;
  while (head < tail) {
    const index = queue[head++], x = index % world.columns, y = Math.floor(index / world.columns);
    for (const [dx, dy] of CARDINAL) {
      const nx = x + dx, ny = y + dy, next = ny * world.columns + nx;
      if (isWalkable(world, nx, ny) && distances[next] < 0) { distances[next] = distances[index] + 1; queue[tail++] = next; }
    }
  }
  return distances;
}

export function lineClear(world, a, b, radius = 3) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (world.tileSize * .35));
  for (let i = 1; i <= steps; i++) {
    if (!canOccupy(world, a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps, radius)) return false;
  }
  return true;
}

export function pursue(world, flow, entity, target, dt, speed = entity.speed, sight = lineClear(world, entity, target, entity.radius)) {
  let destination = target;
  if (!sight) {
    const column = Math.floor(entity.x / world.tileSize), row = Math.floor(entity.y / world.tileSize);
    let best = Infinity;
    for (const [dx, dy] of NEIGHBORS) {
      const x = column + dx, y = row + dy;
      if (!isWalkable(world, x, y)) continue;
      const distance = flow[y * world.columns + x];
      if (distance >= 0 && distance < best) { best = distance; destination = { x: (x + .5) * world.tileSize, y: (y + .5) * world.tileSize }; }
    }
  }
  const dx = destination.x - entity.x, dy = destination.y - entity.y, length = Math.hypot(dx, dy);
  if (length < .1) return;
  const travel = Math.min(length, speed * dt);
  const x = dx / length * travel, y = dy / length * travel;
  if (canOccupy(world, entity.x + x, entity.y, entity.radius)) entity.x += x;
  if (canOccupy(world, entity.x, entity.y + y, entity.radius)) entity.y += y;
}
