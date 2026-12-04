import { createKeyboard } from './keyboard.js';
import { createPointerPad } from './pointer.js';

export function createInput({ keyboardTarget, pad }) {
  const sources = [createKeyboard(keyboardTarget), createPointerPad(pad)];
  return {
    read() {
      const result = sources.reduce((sum, source) => {
        const value = source.read(); return { x: sum.x + value.x, y: sum.y + value.y };
      }, { x: 0, y: 0 });
      const magnitude = Math.hypot(result.x, result.y);
      return magnitude > 1 ? { x: result.x / magnitude, y: result.y / magnitude } : result;
    },
    clear() { sources.forEach(source => source.clear()); },
    dispose() { sources.forEach(source => source.dispose()); },
  };
}
