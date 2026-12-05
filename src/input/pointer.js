const vectors = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Pointer Events cover mouse, pen and simultaneous touches with one adapter. */
export function createPointerPad(element) {
  const active = new Map();
  let enabled = true;
  const buttons = [...element.querySelectorAll('[data-direction]')];
  function refresh() {
    for (const button of buttons) button.classList.toggle('pressed', [...active.values()].includes(button));
  }
  function onDown(event) {
    if (!enabled || event.button !== 0) return;
    const button = event.currentTarget;
    if (!vectors[button.dataset.direction]) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    active.set(event.pointerId, button); refresh();
  }
  function onEnd(event) { active.delete(event.pointerId); refresh(); }
  for (const button of buttons) {
    button.addEventListener('pointerdown', onDown);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, onEnd);
  }
  function clear() {
    for (const [id, button] of active) if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    active.clear(); refresh();
  }
  return {
    read() {
      let x = 0, y = 0;
      for (const button of new Set(active.values())) { const vector = vectors[button.dataset.direction]; x += vector[0]; y += vector[1]; }
      return { x, y };
    },
    clear,
    setEnabled(value) { enabled = !!value; if (!enabled) clear(); },
    dispose() {
      clear();
      for (const button of buttons) {
        button.removeEventListener('pointerdown', onDown);
        for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.removeEventListener(name, onEnd);
      }
    },
  };
}
