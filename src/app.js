import { config } from './config.js';
import { createFixedStep } from './core/fixed-step.js';
import { generateWorld, GENERATOR_VERSION } from './generation/generate-world.js';
import { createState } from './simulation/state.js';
import { stepSimulation } from './simulation/step.js';
import { createRenderer } from './presentation/canvas-renderer.js';
import { createInput } from './input/controller.js';
import { createStore } from './persistence/store.js';
import { SESSION_KEY, SESSION_VERSION, validateSession, snapshotSession } from './persistence/session.js';

// The composition root is the only layer allowed to wire all systems together.
const get = id => document.getElementById(id);
const canvas = get('world'), notice = get('notice');
let browserStorage;
try { browserStorage = window.localStorage; } catch { /* Storage may be disabled. */ }
const store = createStore({ storage: browserStorage, key: SESSION_KEY, version: SESSION_VERSION, validate: validateSession });
const saved = store.load();
let world, state, paused = false, ready = false, renderer, frameId;
let previousTime = null, saveElapsed = 0, uiElapsed = 0;
const input = createInput({ keyboardTarget: document, pad: get('direction-pad') });
const clock = createFixedStep({
  fixedDelta: config.fixedDelta,
  maxFrameDelta: config.maxFrameDelta,
  step: dt => stepSimulation(state, world, input.read(), dt),
});

function announce(message, error = false) { notice.textContent = message; notice.classList.toggle('error', error); }
function save() {
  if (!ready) return;
  const result = store.save(snapshotSession(state, world));
  get('storage-status').textContent = result.status === 'saved' ? 'Session saved' : 'Session storage unavailable';
  if (result.status !== 'saved') announce('Local storage is unavailable. This session will last until the page closes.');
  saveElapsed = 0;
}
function setPaused(value) {
  if (!ready) return;
  paused = value; input.clear(); clock.reset(); previousTime = null;
  state.player.previousX = state.player.x; state.player.previousY = state.player.y;
  get('pause').textContent = paused ? 'Resume' : 'Pause';
  get('pause').setAttribute('aria-pressed', String(paused));
  get('run-status').textContent = paused ? 'Paused' : 'Exploring';
  get('pause-overlay').hidden = !paused;
  get('direction-pad').inert = paused;
  if (paused) save();
}
function loadWorld(seed, position) {
  // Build a candidate first. An invalid experiment never replaces the running world.
  const result = generateWorld(seed, config.world);
  const nextState = createState(result.world, config.player, position);
  world = result.world; state = nextState; ready = true;
  get('seed').value = seed;
  const floor = world.tiles.filter(tile => tile === 0).length;
  get('walkable').textContent = `${Math.round(floor / world.tiles.length * 100)}%`;
  get('connected').textContent = '100%';
  get('map-size').textContent = `${world.columns} × ${world.rows}`;
  get('pause').disabled = false;
  setPaused(false);
  announce(`Same seed, same world. ${result.diagnostics.placed} obstacles; all floor reachable.`);
  save();
}

get('seed-form').addEventListener('submit', event => {
  event.preventDefault();
  const seed = get('seed').value.trim();
  if (!seed) { announce('Enter a world seed.', true); return; }
  try { loadWorld(seed); canvas.focus({ preventScroll: true }); }
  catch (error) { announce(error.message, true); }
});
get('pause').addEventListener('click', () => setPaused(!paused));
get('resume').addEventListener('click', () => { setPaused(false); canvas.focus({ preventScroll: true }); });
document.addEventListener('keydown', event => {
  if (event.code === 'Escape' && !event.repeat) { event.preventDefault(); setPaused(!paused); }
});
canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));
window.addEventListener('blur', () => setPaused(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
window.addEventListener('pagehide', () => { save(); input.clear(); });

function frame(timestamp) {
  const elapsed = previousTime === null ? 0 : Math.max(0, (timestamp - previousTime) / 1000);
  previousTime = timestamp;
  let alpha = 1;
  if (ready && !paused) {
    alpha = clock.advance(elapsed);
    saveElapsed += Math.min(elapsed, config.maxFrameDelta);
    if (saveElapsed >= 5) save();
  }
  if (ready) {
    renderer.render(state, world, alpha);
    uiElapsed += elapsed;
    if (uiElapsed >= 0.1) {
      get('position').textContent = `${Math.round(state.player.x)} / ${Math.round(state.player.y)}`;
      uiElapsed = 0;
    }
  }
  frameId = requestAnimationFrame(frame);
}

try {
  renderer = createRenderer(canvas);
  const session = saved.value;
  loadWorld(session?.seed ?? config.defaultSeed, session?.generatorVersion === GENERATOR_VERSION ? session.position : undefined);
  if (saved.status === 'invalid' || saved.status === 'incompatible') announce('The old session could not be restored. A fresh world is ready.');
  frameId = requestAnimationFrame(frame);
} catch (error) {
  announce(`Could not start: ${error.message}`, true);
  get('run-status').textContent = 'Unavailable';
  get('seed-form').querySelector('button').disabled = true;
  input.dispose(); renderer?.dispose(); cancelAnimationFrame(frameId);
}
