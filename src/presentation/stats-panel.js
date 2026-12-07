const number=value=>Number(value.toFixed(1)).toLocaleString();
const seconds=value=>`${Number(value.toFixed(2))} s`;
const units=value=>`${number(value)} units`;

/** Only formats an explicit snapshot; no simulation objects or formulas are owned here. */
export function renderStats(container,stats) {
  const s=stats;
  const groups=[
    ['Vitality & protection',[
      ['Health',`${number(s.hp)} / ${s.maxHp}`],['Armor',`${s.armor} less / hit`],['Health regeneration',`${number(s.regeneration)} / s`],
      ['Ward charges',`${s.shield} / ${s.shieldMax}`],['Ward recharge',seconds(s.shieldRecharge)],['Next charge',s.shieldRemaining?seconds(s.shieldRemaining):'Full'],
    ]],
    ['Movement & weapons',[
      ['Movement speed',`${number(s.speed)} units / s`],['Pickup radius',units(s.magnet)],['Bolt damage',number(s.boltDamage)],
      ['Reload / volley',seconds(s.volleyInterval)],['Volleys per second',number(1/s.volleyInterval)],['Bullet speed',`${number(s.boltSpeed)} units / s`],
      ['Bullets per volley',s.boltCount],['Area / reach',`${Math.round(s.areaScale*100)}%`],['Blessing rerolls',s.rerolls],
    ]],
    ['Active skill effects',[
      ['Orbiting thorns',s.thornCount||'Locked'],['Thorn orbit radius',s.thornCount?units(s.thornRadius):'—'],
      ['Holy pulse',s.pulseUnlocked?`${number(s.pulseDamage)} damage / 4 s`:'Locked'],['Pulse radius',s.pulseUnlocked?units(s.pulseRadius):'—'],
      ['Chain lightning',s.stormTargets?`${s.stormTargets} targets · ${number(s.stormDamage)} damage`:'Locked'],['Lightning jump range',s.stormTargets?units(s.stormRange):'—'],
      ['Radial bone shards',s.bloomCount?`${s.bloomCount} shards / ${seconds(s.bloomInterval)}`:'Locked'],['Bone shard damage',s.bloomCount?number(s.bloomDamage):'—'],
    ]],
    ['This vigil',[
      ['Ascension',s.level],['Time survived',`${Math.floor(s.time/60)}:${String(Math.floor(s.time%60)).padStart(2,'0')}`],['Enemies slain',s.kills],
      ['Souls gathered',s.souls],['Bullets blocked',s.blocked],['Supplies collected',s.supplies],
      ['Damage dealt',number(s.damageDealt)],['Health damage taken',number(s.damageTaken)],['Health restored',number(s.healing)],
    ]],
  ];
  const sections=groups.map(([title,rows])=>{
    const section=document.createElement('section');section.className='stats-section';
    const heading=document.createElement('h3');heading.textContent=title;
    const list=document.createElement('dl');list.className='stats-grid';
    for(const [label,value]of rows){const cell=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent=label;detail.textContent=value;cell.append(term,detail);list.append(cell);}
    section.append(heading,list);return section;
  });
  container.replaceChildren(...sections);
}
