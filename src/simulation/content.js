export const characters = Object.freeze({
  penitent: { name: 'The Penitent', title: 'Oath of iron', description: 'A steadfast pilgrim. Heavy bolts and enduring vitality.', color: '#dfba75', hp: 120, speed: 215, damage: 23, interval: .47, magnet: 105 },
  oracle: { name: 'The Oracle', title: 'Oath of embers', description: 'A forbidden seer. Twin sparks, a fragile vessel.', color: '#adbbeb', hp: 85, speed: 220, damage: 14, interval: .44, magnet: 120, multishot: 2 },
  exile: { name: 'The Exile', title: 'Oath of thorns', description: 'A restless hunter. Swift steps and a living thorn halo.', color: '#94c6b4', hp: 100, speed: 245, damage: 18, interval: .45, magnet: 100, halo: 1 },
});

export const blessings = Object.freeze({
  might: { name: 'Blood scripture', icon: '✦', kind: 'WEAPON', description: 'Bolts deal 30% more damage.', max: 5 },
  haste: { name: 'Fevered prayer', icon: '»', kind: 'WEAPON', description: 'Recover 16% sooner between volleys.', max: 5 },
  fork: { name: 'Splintered vow', icon: '⋔', kind: 'WEAPON', description: 'Fire one additional bolt in each volley.', max: 3 },
  halo: { name: 'Crown of thorns', icon: '♜', kind: 'RELIC', description: 'A circling thorn tears through nearby enemies. More ranks add thorns.', max: 4 },
  censer: { name: 'Hallowed censer', icon: '♧', kind: 'RELIC', description: 'Release a damaging pulse every 4 seconds. More ranks strengthen it.', max: 4 },
  stride: { name: 'Gravewalker', icon: '↟', kind: 'SURVIVAL', description: 'Move 10% faster. Dash recovers 12% sooner.', max: 4 },
  vigor: { name: 'Undying heart', icon: '♥', kind: 'SURVIVAL', description: 'Gain 25 maximum vitality and restore 40 vitality.', max: 4 },
  magnet: { name: 'Soul lantern', icon: '◈', kind: 'SURVIVAL', description: 'Gather souls from 65 units farther away. Restore 15 vitality.', max: 4 },
  absolution: { name: 'Saintless mercy', icon: '☼', kind: 'RITE', description: 'Absolution hits harder, reaches farther, and recovers 15% sooner.', max: 4 },
});

export const enemyTypes = Object.freeze({
  ghoul: { hp: 34, speed: 74, radius: 14, damage: 13, souls: 2 },
  wraith: { hp: 26, speed: 118, radius: 12, damage: 10, souls: 2 },
  acolyte: { hp: 64, speed: 64, radius: 17, damage: 14, souls: 4 },
  gargoyle: { hp: 105, speed: 83, radius: 19, damage: 19, souls: 5 },
  boss: { hp: 2400, speed: 58, radius: 32, damage: 24, souls: 40 },
});
