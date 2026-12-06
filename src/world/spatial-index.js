/** Transient broad phase. Entries are array indices, so callers keep stable hit order. */
export class SpatialIndex {
  constructor(entities, cellSize = 96) {
    this.entities = entities;
    this.cellSize = cellSize;
    this.cells = new Map();
    this.keys = [];
    this.maxRadius = 0;
    for (let i = 0; i < entities.length; i++) {
      if (entities[i].dead) continue;
      this.maxRadius = Math.max(this.maxRadius, entities[i].radius);
      this.update(i);
    }
  }
  update(index) {
    const entity = this.entities[index];
    const key = `${Math.floor(entity.x / this.cellSize)},${Math.floor(entity.y / this.cellSize)}`;
    const previous = this.keys[index];
    if (key === previous) return;
    if (previous !== undefined) this.cells.get(previous).delete(index);
    let cell = this.cells.get(key);
    if (!cell) this.cells.set(key, cell = new Set());
    cell.add(index);
    this.keys[index] = key;
  }
  query(x, y, radius, output = []) {
    output.length = 0;
    const size = this.cellSize;
    for (let row = Math.floor((y - radius) / size); row <= Math.floor((y + radius) / size); row++) {
      for (let col = Math.floor((x - radius) / size); col <= Math.floor((x + radius) / size); col++) {
        const cell = this.cells.get(`${col},${row}`);
        if (cell) for (const index of cell) output.push(index);
      }
    }
    return output;
  }
}
