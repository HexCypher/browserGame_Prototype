export const SESSION_VERSION = 1;
export const SESSION_KEY = 'private-game.session';

export function validateSession(data) {
  return Boolean(data && typeof data.seed === 'string' && data.seed.length > 0 && data.seed.length <= 80 &&
    Number.isSafeInteger(data.generatorVersion) && data.generatorVersion > 0 &&
    data.position && Number.isFinite(data.position.x) && Number.isFinite(data.position.y));
}

export function snapshotSession(state, world) {
  return { seed: world.seed, generatorVersion: world.generatorVersion, position: { x: state.player.x, y: state.player.y } };
}
