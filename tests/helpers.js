export function openWorld(columns = 16, rows = 16, tileSize = 40) {
  const tiles = Array(columns * rows).fill(0);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    if (row === 0 || column === 0 || row === rows - 1 || column === columns - 1) tiles[row * columns + column] = 1;
  }
  return { columns, rows, tileSize, tiles, seed: 'test', generatorVersion: 1, spawn: { column: 8, row: 8 } };
}

export class FakeTarget {
  listeners = new Map();
  addEventListener(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, new Set());
    this.listeners.get(name).add(listener);
  }
  removeEventListener(name, listener) { this.listeners.get(name)?.delete(listener); }
  emit(name, fields = {}) {
    const event = { target: this, currentTarget: this, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; }, ...fields };
    for (const listener of this.listeners.get(name) ?? []) listener(event);
    return event;
  }
}

export class FakeButton extends FakeTarget {
  captures = new Set();
  classes = new Set();
  constructor(direction) {
    super(); this.dataset = { direction };
    this.classList = { toggle: (name, active) => active ? this.classes.add(name) : this.classes.delete(name) };
  }
  setPointerCapture(id) { this.captures.add(id); }
  hasPointerCapture(id) { return this.captures.has(id); }
  releasePointerCapture(id) { this.captures.delete(id); this.emit('lostpointercapture', { pointerId: id }); }
}
