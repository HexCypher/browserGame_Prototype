/** Bounded LRU of world-space chunks. Padding preserves pillars and candle glows at seams. */
export function createTerrainCache(paint, makeCanvas, { size = 384, padding = 64, limit = 32 } = {}) {
  const chunks = new Map();
  let source;
  return {
    draw(context, world, bounds) {
      if (source !== world) { chunks.clear(); source = world; }
      const left = Math.max(0, Math.floor(bounds.left / size));
      const top = Math.max(0, Math.floor(bounds.top / size));
      const right = Math.min(Math.ceil(world.columns * world.tileSize / size) - 1, Math.floor(bounds.right / size));
      const bottom = Math.min(Math.ceil(world.rows * world.tileSize / size) - 1, Math.floor(bounds.bottom / size));
      for (let row = top; row <= bottom; row++) for (let col = left; col <= right; col++) {
        const key = `${col},${row}`, x = col * size, y = row * size;
        let tile = chunks.get(key);
        if (!tile) {
          tile = makeCanvas(size + padding * 2, size + padding * 2);
          const c = tile.getContext('2d');
          c.translate(padding - x, padding - y);
          paint(c, world, { x: x - padding, y: y - padding }, { x: x + size + padding, y: y + size + padding }, 0);
          if (chunks.size >= limit) chunks.delete(chunks.keys().next().value);
        } else chunks.delete(key);
        chunks.set(key, tile);
        context.drawImage(tile, padding, padding, size, size, x, y, size, size);
      }
    },
    clear() { chunks.clear(); source = undefined; },
  };
}
