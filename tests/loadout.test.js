import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorld } from './helpers.js';
import { createRun } from '../src/simulation/run.js';
import { blessings, skills, relics } from '../src/simulation/content.js';
import { hasOpenSlot, canUpgrade, playerLoadout } from '../src/simulation/loadout.js';
import { offerBlessings, chooseBlessing, canReroll, rerollBlessings } from '../src/simulation/upgrades.js';
import { playerStats } from '../src/simulation/stats.js';

const statKeys = ['might','haste','fork','stride','vigor','magnet','aegis','armor','regeneration','reach','velocity'];
const sixRelics = ['might','haste','fork','stride','vigor','magnet'];
const run = character => createRun(openWorld(64,64,48), character);
function choose(state, key) {
  state.status='upgrade'; state.choices=[key]; assert.equal(chooseBlessing(state,key),true);
}
function maximize(state, key) {
  while((state.player.ranks[key]??0)<blessings[key].max)choose(state,key);
}

test('stat boosts are passive relics and combat effects have a distinct skill category',()=>{
  assert.deepEqual(Object.keys(relics).sort(),statKeys.sort());
  assert.deepEqual(Object.keys(skills),['bolt','ward','halo','censer','storm','bloom']);
  for(const key of statKeys)assert.equal(blessings[key].category,'relic');
  for(const key of Object.keys(skills))assert.equal(blessings[key].category,'skill');
  assert.equal(Object.keys(blessings).length,Object.keys(skills).length+Object.keys(relics).length);
});

test('starting bolts, ward and covenant thorns occupy skill slots without consuming relic slots',()=>{
  for(const covenant of ['penitent','oracle','exile']) {
    const state=run(covenant),[active,passive]=playerLoadout(state.player);
    assert.equal(active.used,covenant==='exile'?3:2);assert.equal(passive.used,0);
    assert.equal(active.limit,6);assert.equal(passive.limit,6);
    assert.equal(state.player.ranks.bolt,1);assert.equal(state.player.ranks.ward,1);
    assert.equal(canUpgrade(state.player,'bolt'),false);assert.equal(canUpgrade(state.player,'ward'),false);
    if(covenant==='exile') {
      choose(state,'halo');assert.equal(state.player.halo,2);assert.equal(state.player.ranks.halo,2);
      assert.equal(playerLoadout(state.player)[0].used,3);
    }
  }
});

test('six passive types block a seventh even in a stale offered choice, while allowing ranks and skills',()=>{
  const state=run();for(const key of sixRelics)choose(state,key);
  assert.equal(hasOpenSlot(state.player,'relic'),false);
  state.status='upgrade';state.choices=['armor'];const before=structuredClone(state);
  assert.equal(chooseBlessing(state,'armor'),false);assert.deepEqual(state,before);
  choose(state,'might');assert.equal(state.player.ranks.might,2);
  choose(state,'storm');assert.equal(state.player.storm,1);
  assert.equal(playerLoadout(state.player)[1].used,6);
  for(let i=0;i<50;i++)for(const key of offerBlessings(state)) {
    assert.ok(canUpgrade(state.player,key));
    assert.ok(blessings[key].category==='skill'||sixRelics.includes(key));
  }
});

test('six active skills retain their slots through rank upgrades and leave six independent relic slots',()=>{
  const state=run('exile');for(const key of ['censer','storm','bloom'])choose(state,key);
  assert.equal(playerLoadout(state.player)[0].used,6);assert.equal(hasOpenSlot(state.player,'skill'),false);
  for(const key of ['halo','censer','storm','bloom'])maximize(state,key);
  assert.equal(playerLoadout(state.player)[0].used,6);assert.ok(hasOpenSlot(state.player,'relic'));
  for(const key of sixRelics)choose(state,key);
  assert.deepEqual(playerLoadout(state.player).map(group=>group.used),[6,6]);
  assert.equal(hasOpenSlot(state.player,'unknown'),false);
});

test('rerolls obey both slot limits and preserve currency and randomness when only equipped choices remain',()=>{
  const state=run();
  for(const key of ['halo','censer','storm','bloom',...sixRelics])maximize(state,key);
  state.player.ranks.might--;state.player.ranks.haste--;state.status='upgrade';state.choices=['might'];
  assert.ok(rerollBlessings(state));assert.deepEqual(new Set(state.choices),new Set(['haste','might']));
  const before=structuredClone(state);assert.equal(canReroll(state),false);assert.equal(rerollBlessings(state),false);assert.deepEqual(state,before);
  choose(state,'might');choose(state,'haste');state.status='upgrade';state.choices=offerBlessings(state);
  assert.deepEqual(state.choices,['restore']);assert.equal(canReroll(state),false);
  state.player.hp=1;assert.ok(chooseBlessing(state,'restore'));assert.equal(state.player.hp,state.player.maxHp);
  assert.deepEqual(playerLoadout(state.player).map(group=>group.used),[6,6]);
});

test('passive relics change the displayed stats and snapshots cannot mutate equipped ranks',()=>{
  const state=run(),before=playerStats(state);
  for(const key of ['armor','regeneration','reach','velocity','aegis','vigor'])choose(state,key);
  const after=playerStats(state);
  assert.equal(after.armor,before.armor+2);assert.equal(after.regeneration,before.regeneration+.6);
  assert.equal(after.areaScale,before.areaScale*1.2);assert.equal(after.boltSpeed,before.boltSpeed*1.2);
  assert.equal(after.shieldMax,before.shieldMax+1);assert.equal(after.shieldRecharge,before.shieldRecharge-.75);
  assert.equal(after.maxHp,before.maxHp+25);assert.equal(after.loadout[1].used,6);
  after.loadout[0].items[0].rank=99;after.loadout[1].items.length=0;
  assert.equal(state.player.ranks.bolt,1);assert.equal(playerLoadout(state.player)[1].used,6);
});

test('seeded progression and rerolls never overflow slots, duplicate offers or strand an ascension',()=>{
  const a=run('exile'),b=run('exile');
  for(let i=0;i<120;i++)for(const state of [a,b]) {
    state.status='upgrade';state.choices=offerBlessings(state);
    if(i%3===0)rerollBlessings(state);
    assert.ok(state.choices.length>0&&state.choices.length<=3);
    assert.equal(new Set(state.choices).size,state.choices.length);
    assert.ok(chooseBlessing(state,state.choices[0]));
    assert.ok(playerLoadout(state.player).every(group=>group.used<=group.limit));
    for(const[key,rank]of Object.entries(state.player.ranks))assert.ok(rank<=blessings[key].max);
  }
  assert.deepEqual(a,b);assert.deepEqual(offerBlessings(a),['restore']);
  assert.deepEqual(run('exile').player.ranks,{bolt:1,ward:1,halo:1});
});
