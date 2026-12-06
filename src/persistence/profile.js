export const PROFILE_KEY = 'vesper.profile';
export const PROFILE_VERSION = 1;
export function createProfile() {
  return { seed: 'the-black-bell', character: 'penitent', runs: 0, wins: 0, bestTime: 0, bestKills: 0, sound: false, reducedEffects: false, touchControls: 'floating' };
}
// Additive v1 field: old records remain valid and acquire the default on load.
export function restoreProfile(value) { return { ...createProfile(), ...(validateProfile(value) ? value : {}) }; }
export function validateProfile(value) {
  return !!value && typeof value.seed === 'string' && value.seed.length > 0 && value.seed.length <= 80 &&
    ['penitent', 'oracle', 'exile'].includes(value.character) && typeof value.sound === 'boolean' && typeof value.reducedEffects === 'boolean' &&
    (value.touchControls === undefined || ['arrows', 'fixed', 'floating'].includes(value.touchControls)) &&
    ['runs', 'wins', 'bestKills'].every(key => Number.isSafeInteger(value[key]) && value[key] >= 0) && Number.isFinite(value.bestTime) && value.bestTime >= 0;
}
export function recordRun(profile, state) {
  if (!['dead', 'won'].includes(state.status)) return profile;
  return { ...profile, runs: profile.runs + 1, wins: profile.wins + Number(state.status === 'won'),
    bestTime: Math.max(profile.bestTime, state.time), bestKills: Math.max(profile.bestKills, state.kills) };
}
