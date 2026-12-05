export const TOUCH_MODES = Object.freeze(['arrows', 'fixed', 'floating']);

/** Radial dead zone, analog speed, and a circular speed limit in every direction. */
export function joystickVector(dx, dy, radius, deadZone = .14) {
  if (![dx, dy, radius, deadZone].every(Number.isFinite) || radius <= 0 || deadZone < 0 || deadZone >= 1) return { x: 0, y: 0 };
  const distance = Math.hypot(dx, dy);
  if (distance <= radius * deadZone) return { x: 0, y: 0 };
  const strength = (Math.min(1, distance / radius) - deadZone) / (1 - deadZone);
  return { x: dx / distance * strength, y: dy / distance * strength };
}

/** One captured pointer owns the stick. The playfield handles floating gestures. */
export function createJoystick({ surface, zone, base, thumb }) {
  let mode = 'fixed', enabled = true, pointerId = null, captureTarget = null;
  let origin = { x: 0, y: 0 }, radius = 44, vector = { x: 0, y: 0 };

  function clear() {
    const id = pointerId, target = captureTarget;
    pointerId = null; captureTarget = null; vector = { x: 0, y: 0 };
    zone.classList.remove('engaged');
    thumb.style.transform = 'translate(-50%, -50%)';
    base.style.left = ''; base.style.top = '';
    if (target && target.hasPointerCapture(id)) target.releasePointerCapture(id);
  }
  function move(event) {
    if (event.pointerId !== pointerId) return;
    event.preventDefault();
    const dx = event.clientX - origin.x, dy = event.clientY - origin.y;
    vector = joystickVector(dx, dy, radius);
    const distance = Math.hypot(dx, dy), scale = distance > radius ? radius / distance : 1;
    thumb.style.transform = `translate(-50%, -50%) translate(${dx * scale}px, ${dy * scale}px)`;
  }
  function start(event) {
    if (!enabled || mode === 'arrows' || pointerId !== null || event.button !== 0) return;
    const expected = mode === 'floating' ? surface : zone;
    if (event.currentTarget !== expected) return;
    event.preventDefault();
    if (mode === 'floating') {
      origin = { x: event.clientX, y: event.clientY };
      const bounds = zone.getBoundingClientRect();
      base.style.left = `${origin.x - bounds.left}px`; base.style.top = `${origin.y - bounds.top}px`;
    } else {
      const bounds = base.getBoundingClientRect();
      origin = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    }
    zone.classList.add('engaged');
    radius = Math.max(1, base.getBoundingClientRect().width * .32);
    pointerId = event.pointerId; captureTarget = expected;
    captureTarget.setPointerCapture(pointerId);
    move(event);
  }
  function end(event) { if (event.pointerId === pointerId) clear(); }
  const listeners = { pointerdown: start, pointermove: move, pointerup: end, pointercancel: end, lostpointercapture: end };
  for (const target of [surface, zone]) for (const [name, listener] of Object.entries(listeners)) target.addEventListener(name, listener);

  return {
    read() { return { ...vector }; },
    clear,
    setMode(value) {
      if (!TOUCH_MODES.includes(value)) throw new TypeError('Unknown touch control mode.');
      clear(); mode = value; zone.dataset.mode = value; zone.hidden = value === 'arrows';
      zone.setAttribute('aria-label', value === 'floating' ? 'Floating joystick: touch and drag on the playfield to move' : 'Stationary joystick: drag the thumb pad to move');
    },
    setEnabled(value) { enabled = !!value; if (!enabled) clear(); },
    dispose() {
      clear();
      for (const target of [surface, zone]) for (const [name, listener] of Object.entries(listeners)) target.removeEventListener(name, listener);
    },
  };
}
