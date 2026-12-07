import { blessings } from './content.js';

export const loadoutCategories = Object.freeze({
  skill: Object.freeze({ name: 'Active skills', limit: 6 }),
  relic: Object.freeze({ name: 'Passive relics', limit: 6 }),
});

export function equippedKeys(player, category) {
  return Object.keys(blessings).filter(key => blessings[key].category === category && (player.ranks[key] ?? 0) > 0);
}

export function hasOpenSlot(player, category) {
  const group = loadoutCategories[category];
  return !!group && equippedKeys(player, category).length < group.limit;
}

/** One item occupies one slot at every rank. Shared by offers, rerolls and selection. */
export function canUpgrade(player, key) {
  const item = blessings[key], rank = player.ranks[key] ?? 0;
  return !!item && rank < item.max && (rank > 0 || hasOpenSlot(player, item.category));
}

/** Presentation receives a detached snapshot, never mutable simulation content. */
export function playerLoadout(player) {
  return Object.entries(loadoutCategories).map(([category, group]) => {
    const items = equippedKeys(player, category).map(key => ({
      key, name: blessings[key].name, icon: blessings[key].icon,
      rank: player.ranks[key], max: blessings[key].max,
    }));
    return { category, ...group, used: items.length, items };
  });
}
