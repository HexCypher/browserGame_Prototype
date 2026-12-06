/** Shared data queries. Tile 0 is floor, tile 1 is solid; outside the map is solid. */
export function isWalkable(world, column, row) {
  return column >= 0 && row >= 0 && column < world.columns && row < world.rows &&
    world.tiles[row * world.columns + column] === 0;
}

export function canOccupy(world, x, y, radius) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(radius) || radius <= 0) return false;
  const size = world.tileSize;
  if (x - radius < 0 || y - radius < 0 || x + radius > world.columns * size || y + radius > world.rows * size) return false;
  for (let row = Math.floor((y - radius) / size); row <= Math.floor((y + radius) / size); row++) {
    for (let column = Math.floor((x - radius) / size); column <= Math.floor((x + radius) / size); column++) {
      if (isWalkable(world, column, row)) continue;
      const closestX = Math.max(column * size, Math.min(x, (column + 1) * size));
      const closestY = Math.max(row * size, Math.min(y, (row + 1) * size));
      if ((x - closestX) ** 2 + (y - closestY) ** 2 < radius ** 2) return false;
    }
  }
  return true;
}
