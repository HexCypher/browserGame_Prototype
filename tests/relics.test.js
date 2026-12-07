import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorld } from './helpers.js';
import { createRun,stepRun } from '../src/simulation/run.js';
import { updateProjectiles,updateWeapons,hurtPlayer,hitEnemy } from '../src/simulation/combat.js';
import { playerStats,combatStats,updateRecovery } from '../src/simulation/stats.js';
import { chooseBlessing,offerBlessings,canReroll,rerollBlessings } from '../src/simulation/upgrades.js';
import { blessings,supplies,enemyTypes } from '../src/simulation/content.js';
import { spawnSupply,updatePickups } from '../src/simulation/pickups.js';
import { canOccupy } from '../src/world/grid.js';
import { generateCathedral } from '../src/generation/cathedral.js';
import { config } from '../src/config.js';

function scenario(){const world=openWorld(64,64,48);world.spawn={column:32,row:32};const state=createRun(world);state.status='playing';state.spawnClock=state.supplyClock=1000;state.pickups=[];state.player.shotClock=1000;return{world,state,p:state.player};}
function shot(p,extra={}){return{x:p.x,y:p.y,vx:0,vy:0,radius:5,hostile:true,damage:10,life:2,...extra};}
function enemy(p,dx,hp=1000){return{...enemyTypes.ghoul,type:'ghoul',x:p.x+dx,y:p.y,hp,maxHp:hp,haloHit:0,dead:false};}
function give(state,key){state.status='upgrade';state.choices=[key];assert.equal(chooseBlessing(state,key),true);}
function supplyAt(state,type){state.pickups.push({x:state.player.x,y:state.player.y,supply:true,type,value:0,phase:0,life:90});}

test('ward catches fast crossing projectiles, consumes one charge per bullet and leaves health intact',()=>{
  const{state,world,p}=scenario();state.bullets=[shot(p,{x:p.x-100,vx:2000})];
  updateProjectiles(state,world,.1);assert.equal(p.shield,0);assert.equal(p.hp,p.maxHp);assert.equal(state.metrics.blocked,1);assert.equal(state.bullets.length,0);
  p.armor=2;state.bullets=[shot(p)];updateProjectiles(state,world,1/60);
  assert.equal(p.hp,p.maxHp-8);assert.equal(state.metrics.damageTaken,8);assert.equal(state.metrics.blocked,1);
});

test('armor respects minimum damage; wards do not block contact or ground hazards',()=>{
  const{state,world,p}=scenario();p.armor=8;hurtPlayer(state,3);assert.equal(p.hp,p.maxHp-1);assert.equal(p.shield,1);
  p.invincible=0;state.hazards=[{x:p.x,y:p.y,radius:90,delay:.01,life:1,fired:false}];updateProjectiles(state,world,.1);
  assert.equal(p.hp,p.maxHp-17);assert.equal(p.shield,1);assert.equal(state.metrics.damageTaken,17);
});

test('ward recovery and regeneration respect caps and freeze during pause, upgrade and end states',()=>{
  const{state,world,p}=scenario();give(state,'aegis');give(state,'regeneration');p.shield=0;p.hp=p.maxHp-1;
  updateRecovery(state,p.shieldRecharge);assert.equal(p.shield,1);assert.equal(p.hp,p.maxHp);assert.equal(state.metrics.healing,1);
  updateRecovery(state,p.shieldRecharge*4);assert.equal(p.shield,2);assert.equal(p.shieldClock,0);
  for(const status of ['paused','upgrade','dead','won']){state.status=status;const before=structuredClone(state);stepRun(state,world,{},.1);assert.deepEqual(state,before);}
});

test('rerolls spend one omen, prefer three unseen choices and preserve a paused world',()=>{
  const{state}=scenario();state.status='upgrade';state.choices=offerBlessings(state);const previous=[...state.choices],snapshot=structuredClone(state);
  assert.ok(canReroll(state));assert.ok(rerollBlessings(state));assert.equal(state.player.rerolls,2);assert.equal(state.status,'upgrade');
  assert.equal(state.time,snapshot.time);assert.deepEqual(state.enemies,snapshot.enemies);assert.ok(state.choices.every(key=>!previous.includes(key)));
  const replay=structuredClone(snapshot);rerollBlessings(replay);assert.deepEqual(replay,state);
  assert.equal(chooseBlessing(state,previous[0]),false);assert.equal(chooseBlessing(state,state.choices[0]),true);
  assert.equal(rerollBlessings(state),false);
});

test('rerolls never consume currency or random state when exhausted or no alternatives remain',()=>{
  const{state,p}=scenario();state.status='upgrade';state.choices=['might','haste','fork'];p.rerolls=0;
  let before=structuredClone(state);assert.equal(rerollBlessings(state),false);assert.deepEqual(state,before);
  p.rerolls=3;for(const[key,definition]of Object.entries(blessings))p.ranks[key]=definition.max;
  p.ranks.might=4;state.choices=['might'];before=structuredClone(state);assert.equal(rerollBlessings(state),false);assert.deepEqual(state,before);
  p.ranks.haste=4;assert.ok(rerollBlessings(state));assert.deepEqual(new Set(state.choices),new Set(['might','haste']));
  p.ranks.might=p.ranks.haste=5;state.choices=offerBlessings(state);assert.deepEqual(state.choices,['restore']);assert.equal(canReroll(state),false);
});

test('supplies scatter on walkable ground, respawn periodically, expire and remain capped',()=>{
  const world=generateCathedral('supply-placement',config.world).world,state=createRun(world);state.status='playing';state.player.magnet=0;
  const initial=state.pickups.filter(p=>p.supply);assert.equal(initial.length,12);assert.equal(new Set(initial.map(p=>p.type)).size,Object.keys(supplies).length);
  for(const p of initial)assert.ok(canOccupy(world,p.x,p.y,12));
  for(let i=0;i<141;i++)updatePickups(state,world,.1);assert.equal(state.pickups.filter(p=>p.supply).length,14);
  for(let i=0;i<50;i++)spawnSupply(state,world,'omen');assert.equal(state.pickups.filter(p=>p.supply).length,18);
  assert.equal(spawnSupply(state,world,'omen'),null);
  state.supplyClock=1000;updatePickups(state,world,91);assert.equal(state.pickups.filter(p=>p.supply).length,0);
  const blocked={...world,tiles:Array(world.tiles.length).fill(1)};assert.equal(spawnSupply(state,blocked,'ward'),null);
});

test('chalice, ward ember and omen have distinct effects and cannot exceed caps',()=>{
  const{state,world,p}=scenario();p.hp=p.maxHp-10;p.shield=0;p.shieldClock=3;p.rerolls=9;
  for(const type of ['chalice','ward','omen'])supplyAt(state,type);
  updatePickups(state,world,1/60);assert.equal(p.hp,p.maxHp);assert.equal(state.metrics.healing,10);assert.equal(p.shield,1);assert.equal(p.shieldClock,0);assert.equal(p.rerolls,9);
  assert.equal(state.metrics.supplies,3);assert.equal(state.pickups.length,0);
  p.rerolls=0;supplyAt(state,'omen');updatePickups(state,world,1/60);assert.equal(p.rerolls,1);
});

test('lodestone gathers each soul once without consuming other supply types',()=>{
  const{state,world,p}=scenario();state.pickups=[{x:p.x+900,y:p.y,value:7,type:'soul'},{x:p.x+1000,y:p.y,value:4,type:'soul'},{x:p.x+900,y:p.y,type:'health'}];supplyAt(state,'lodestone');
  updatePickups(state,world,1/60);assert.equal(p.xp,11);assert.equal(state.souls,11);assert.equal(state.pickups.length,1);assert.equal(state.pickups[0].type,'health');
  updatePickups(state,world,1/60);assert.equal(state.souls,11);
});

test('cinder seal burns within its radius and removes only nearby hostile bullets',()=>{
  const{state,world,p}=scenario();const near=enemy(p,100,34),far=enemy(p,450,34);state.enemies=[near,far];
  state.bullets=[shot(p,{x:p.x+300}),shot(p,{x:p.x+400}),shot(p,{hostile:false})];supplyAt(state,'cinder');updatePickups(state,world,1/60);
  assert.equal(near.dead,true);assert.equal(far.hp,34);assert.equal(state.metrics.damageDealt,34);assert.equal(state.bullets.length,2);assert.ok(state.bullets.some(b=>!b.hostile));
});

test('chain lightning hits distinct visible enemies automatically and walls stop chaining',()=>{
  const{state,world,p}=scenario();p.storm=2;state.enemies=[enemy(p,100),enemy(p,220),enemy(p,340)];
  updateWeapons(state,world,1/60);assert.deepEqual(state.enemies.map(e=>e.hp),[958,958,958]);assert.equal(state.events.find(e=>e.type==='lightning').points.length,4);
  updateWeapons(state,world,.1);assert.equal(state.metrics.damageDealt,126);
  world.tiles[Math.floor(p.y/48)*world.columns+Math.floor(p.x/48)+3]=1;p.stormClock=0;updateWeapons(state,world,1/60);
  assert.deepEqual(state.enemies.map(e=>e.hp),[916,958,958]);
});

test('bone shards, projectile speed and area upgrades agree with the stat snapshot',()=>{
  const{state,world,p}=scenario();for(const key of ['bloom','bloom','velocity','reach','censer','halo'])give(state,key);
  p.censerClock=1000;updateWeapons(state,world,1/60);const stats=playerStats(state),combat=combatStats(p);
  assert.equal(state.bullets.length,10);assert.equal(stats.bloomCount,10);assert.equal(stats.boltSpeed,792);assert.equal(stats.areaScale,1.2);
  for(const bullet of state.bullets){assert.equal(bullet.kind,'bone');assert.ok(Math.abs(Math.hypot(bullet.vx,bullet.vy)-stats.boltSpeed*.65)<1e-8);assert.equal(bullet.damage,stats.bloomDamage);}
  assert.equal(stats.pulseRadius,198);assert.equal(combat.thornRadius,99.6);assert.equal(stats.armor,0);
  const before=structuredClone(state);playerStats(state);assert.deepEqual(state,before);
});

test('a full legal skill and relic build runs for three minutes with bounded effects and deterministic state',()=>{
  const world=generateCathedral('relic-stress',config.world).world;
  const run=()=>{const state=createRun(world,'exile');for(const key of ['halo','censer','storm','bloom','might','haste','fork','reach','velocity','aegis'])while((state.player.ranks[key]??0)<blessings[key].max)give(state,key);
    state.player.hp=state.player.maxHp=1e6;state.player.xpNext=1e9;state.status='playing';
    for(let i=0;i<10800;i++){
      stepRun(state,world,{x:Math.cos(i/200),y:Math.sin(i/200)},1/60);state.events=[];
      assert.ok(state.enemies.length<=146&&state.bullets.length<=650&&state.pickups.length<=1400);
      assert.ok(state.pickups.filter(p=>p.supply).length<=18);assert.ok(Number.isFinite(state.metrics.damageDealt));
    }
    return state;
  };
  const a=run(),b=run();assert.deepEqual(a,b);assert.ok(a.metrics.damageDealt>0);assert.ok(a.bossSpawned);
});
