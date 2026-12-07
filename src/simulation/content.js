export const characters = Object.freeze({
  penitent: { name: 'The Penitent', title: 'Oath of iron', description: 'A steadfast pilgrim. Heavy bolts and enduring vitality.', color: '#dfba75', hp: 120, speed: 215, damage: 23, interval: .47, magnet: 105 },
  oracle: { name: 'The Oracle', title: 'Oath of embers', description: 'A forbidden seer. Twin sparks, a fragile vessel.', color: '#adbbeb', hp: 85, speed: 220, damage: 14, interval: .44, magnet: 120, multishot: 2 },
  exile: { name: 'The Exile', title: 'Oath of thorns', description: 'A restless hunter. Swift steps and a living thorn halo.', color: '#94c6b4', hp: 100, speed: 245, damage: 18, interval: .45, magnet: 100, halo: 1 },
});

export const blessings = Object.freeze({
  might: { name: 'Blood scripture', icon: '✦', kind: 'WEAPON', description: 'Bolts and bone shards deal 30% more damage.', max: 5 },
  haste: { name: 'Fevered prayer', icon: '»', kind: 'WEAPON', description: 'Recover 16% sooner between volleys.', max: 5 },
  fork: { name: 'Splintered vow', icon: '⋔', kind: 'WEAPON', description: 'Fire one additional bolt in each volley.', max: 3 },
  halo: { name: 'Crown of thorns', icon: '♜', kind: 'RELIC', description: 'A circling thorn tears through nearby enemies. More ranks add thorns.', max: 4 },
  censer: { name: 'Hallowed censer', icon: '♧', kind: 'RELIC', description: 'Release a damaging pulse every 4 seconds. More ranks strengthen it.', max: 4 },
  stride: { name: 'Gravewalker', icon: '↟', kind: 'SURVIVAL', description: 'Move 10% faster.', max: 4 },
  vigor: { name: 'Undying heart', icon: '♥', kind: 'SURVIVAL', description: 'Gain 25 maximum vitality and restore 40 vitality.', max: 4 },
  magnet: { name: 'Soul lantern', icon: '◈', kind: 'SURVIVAL', description: 'Gather souls from 65 units farther away. Restore 15 vitality.', max: 4 },
  aegis: { name: 'Saint’s aegis', icon: '◇', kind: 'WARD', description: 'Block one more bullet before your ward empties. Recharge each charge 0.75 seconds sooner. Refill the ward.', max: 3 },
  armor: { name: 'Ossuary plate', icon: '⬡', kind: 'SURVIVAL', description: 'Take 2 less damage from every health hit. Hits always deal at least 1 damage.', max: 4 },
  regeneration: { name: 'Living covenant', icon: '❧', kind: 'SURVIVAL', description: 'Regenerate 0.6 vitality each second, even while fighting.', max: 4 },
  reach: { name: 'Sacred geometry', icon: '◎', kind: 'RELIC', description: 'Increase thorn orbit and size, pulse radius, and lightning jump range by 20%.', max: 4 },
  velocity: { name: 'Silver flight', icon: '➶', kind: 'WEAPON', description: 'Bolts and bone shards travel 20% faster.', max: 4 },
  storm: { name: 'Storm reliquary', icon: 'ϟ', kind: 'RELIC', description: 'Unlock lightning hitting 2 enemies every 3.5 seconds. Further ranks add a target and 12 damage.', max: 4 },
  bloom: { name: 'Grave bloom', icon: '✺', kind: 'RELIC', description: 'Unlock a burst of 8 bone shards every 5 seconds, at 70% bolt damage. Further ranks add 2 shards.', max: 4 },
});

export const supplies = Object.freeze({
  chalice: { name:'Crimson chalice', icon:'♥', color:'#e39d9d', description:'Restore 30 vitality.' },
  ward: { name:'Ward ember', icon:'◇', color:'#99c9ee', description:'Refill every shield charge.' },
  omen: { name:'Raven’s omen', icon:'↻', color:'#c6a6e5', description:'Gain one blessing reroll (up to 9).' },
  lodestone: { name:'Soul lodestone', icon:'◈', color:'#a4d8c5', description:'Gather every loose soul in the cathedral.' },
  cinder: { name:'Cinder seal', icon:'✺', color:'#e9ba79', description:'Burn nearby enemies and erase nearby hostile bullets.' },
});

export const enemyTypes = Object.freeze({
  ghoul: { hp: 34, speed: 74, radius: 14, damage: 13, souls: 2 },
  wraith: { hp: 26, speed: 118, radius: 12, damage: 10, souls: 2 },
  acolyte: { hp: 64, speed: 64, radius: 17, damage: 14, souls: 4 },
  gargoyle: { hp: 105, speed: 83, radius: 19, damage: 19, souls: 5 },
  boss: { hp: 2400, speed: 58, radius: 32, damage: 24, souls: 40 },
});
