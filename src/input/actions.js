/** Edge-triggered abilities; physical keys and buttons produce the same intent. */
export function createActions(target, buttons = {}, enabled = () => true) {
  const pending = { dash: false, nova: false };
  const bindings = { Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyE: 'nova' };
  function keydown(event) {
    if (!enabled() || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target?.isContentEditable || /INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target?.tagName)) return;
    const action = bindings[event.code];
    if (action) { event.preventDefault(); pending[action] = true; }
  }
  target.addEventListener('keydown', keydown);
  const listeners = Object.entries(buttons).map(([action, button]) => {
    const listener = () => { pending[action] = true; };
    button.addEventListener('click', listener); return [button, listener];
  });
  function clear() { pending.dash = false; pending.nova = false; }
  return { read() { const value = { ...pending }; clear(); return value; }, clear,
    dispose() { target.removeEventListener('keydown', keydown); for (const [button, listener] of listeners) button.removeEventListener('click', listener); clear(); } };
}
