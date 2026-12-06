import { createKeyboard } from './keyboard.js';
import { createPointerPad } from './pointer.js';
import { createJoystick, TOUCH_MODES } from './joystick.js';

export function createInput({ keyboardTarget, pad, joystick, touchMode = joystick ? 'floating' : 'arrows' }) {
  const arrows = createPointerPad(pad), stick = joystick ? createJoystick(joystick) : null;
  const sources = [createKeyboard(keyboardTarget), arrows, ...(stick ? [stick] : [])];
  let enabled = true, mode;
  function clear() { sources.forEach(source => source.clear()); }
  function enableSources() { arrows.setEnabled(enabled && mode === 'arrows'); stick?.setEnabled(enabled && mode !== 'arrows'); }
  function setTouchMode(value) {
    if (!TOUCH_MODES.includes(value) || (!stick && value !== 'arrows')) throw new TypeError('Unknown or unavailable touch control mode.');
    if (value === mode) return;
    clear(); mode = value; pad.hidden = mode !== 'arrows'; stick?.setMode(mode); enableSources();
  }
  setTouchMode(touchMode);
  return {
    read() {
      if (!enabled) return { x: 0, y: 0 };
      const result = sources.reduce((sum, source) => {
        const value = source.read(); return { x: sum.x + value.x, y: sum.y + value.y };
      }, { x: 0, y: 0 });
      const magnitude = Math.hypot(result.x, result.y);
      return magnitude > 1 ? { x: result.x / magnitude, y: result.y / magnitude } : result;
    },
    clear,
    setTouchMode,
    setEnabled(value) { clear(); enabled = !!value; enableSources(); },
    dispose() { sources.forEach(source => source.dispose()); },
  };
}
