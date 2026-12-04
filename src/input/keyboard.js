const directionKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
const isEditing = target => Boolean(target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName));

export function createKeyboard(target) {
  const pressed = new Set();
  function onDown(event) {
    if (!directionKeys.has(event.code) || event.ctrlKey || event.metaKey || event.altKey || isEditing(event.target)) return;
    event.preventDefault(); pressed.add(event.code);
  }
  const onUp = event => pressed.delete(event.code);
  const onFocus = event => { if (isEditing(event.target)) pressed.clear(); };
  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('focusin', onFocus);
  return {
    read() {
      return {
        x: Number(pressed.has('KeyD') || pressed.has('ArrowRight')) - Number(pressed.has('KeyA') || pressed.has('ArrowLeft')),
        y: Number(pressed.has('KeyS') || pressed.has('ArrowDown')) - Number(pressed.has('KeyW') || pressed.has('ArrowUp')),
      };
    },
    clear() { pressed.clear(); },
    dispose() {
      pressed.clear();
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      target.removeEventListener('focusin', onFocus);
    },
  };
}
