import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorld } from './helpers.js';
import { createRun, stepRun } from '../src/simulation/run.js';
import { spawnEnemy } from '../src/simulation/spawning.js';
import { castNova, hurtPlayer, hitEnemy, updateWeapons, updateEnemies, updateProjectiles } from '../src/simulation/combat.js';
import { offerBlessings, chooseBlessing } from '../src/simulation/upgrades.js';
import { blessings } from '../src/simulation/content.js';
import { buildFlowField, pursue, lineClear } from '../src/world/navigation.js';
import { canOccupy } from '../src/world/grid.js';
import { generateCathedral } from '../src/generation/cathedral.js';
import { config } from '../src/config.js';

function scenario() {
  const world = openWorld(64,64,48); world.spawn = {column:32,row:32};
  const state = createRun(world);state.status='playing';state.pickups=[];state.spawnClock=1000;
  state.flow=buildFlowField(world,state.player);return {world,state,p:state.player};
}
function enemyAt(state,world,type,dx,dy=0) {
  const enemy=spawnEnemy(state,world,undefined,type);assert.ok(enemy);
  enemy.x=state.player.x+dx;enemy.y=state.player.y+dy;return enemy;
}

test('cathedral seeds preserve connected aisles and reachable reliquaries', () => {
  for(let i=0;i<12;i++) {
    const {world}=generateCathedral(`cathedral-${i}`,config.world);
    const p={x:(world.spawn.column+.5)*world.tileSize,y:(world.spawn.row+.5)*world.tileSize};
    const flow=buildFlowField(world,p);
    assert.equal(world.shrines.length,4);assert.ok(Object.isFrozen(world.shrines));
    for(const shrine of world.shrines) {assert.ok(canOccupy(world,shrine.x,shrine.y,20));assert.ok(flow[Math.floor(shrine.y/world.tileSize)*world.columns+Math.floor(shrine.x/world.tileSize)]>0);}
    for(let index=0;index<world.tiles.length;index++) if(!world.tiles[index]) assert.ok(flow[index]>=0);
    assert.deepEqual(generateCathedral(`cathedral-${i}`,config.world).world,world);
  }
});

test('spawn candidates remain outside desktop/mobile views and inside the map, including corners', () => {
  const {state,world,p}=scenario();let count=0;
  for(const [x,y] of [[1560,1560],[90,90],[2950,90],[90,2950],[2950,2950]]) {
    p.x=x;p.y=y;
    for(const [width,height] of [[1280,800],[520,1014],[1850,1150]]) {
      const rect={left:x-width/2,right:x+width/2,top:y-height/2,bottom:y+height/2};
      for(let i=0;i<100;i++) {
        state.enemies=[];const enemy=spawnEnemy(state,world,rect,'ghoul');assert.ok(enemy);
        assert.ok(enemy.x+enemy.radius<rect.left||enemy.x-enemy.radius>rect.right||enemy.y+enemy.radius<rect.top||enemy.y-enemy.radius>rect.bottom);
        assert.ok(canOccupy(world,enemy.x,enemy.y,enemy.radius));count++;
      }
    }
  }
  assert.equal(count,1500);
  const small=openWorld();const run=createRun(small);assert.equal(spawnEnemy(run,small,{left:-10000,right:10000,top:-10000,bottom:10000}),null);
});

test('dash moves quickly, gives immunity, obeys walls and cannot bypass its cooldown', () => {
  const {state,world,p}=scenario();const start=p.x;
  stepRun(state,world,{x:1,y:0,dash:true},1/60);assert.ok(p.x-start>10);assert.ok(p.dashCooldown>2);
  assert.equal(hurtPlayer(state,50),false);const cooldown=p.dashCooldown;
  stepRun(state,world,{x:1,y:0,dash:true},1/60);assert.ok(p.dashCooldown<cooldown);
  const col=Math.floor(p.x/world.tileSize)+2;world.tiles[Math.floor(p.y/world.tileSize)*world.columns+col]=1;
  for(let i=0;i<100;i++) stepRun(state,world,{x:1,y:0},1/60);
  assert.ok(p.x+p.radius<=col*world.tileSize+.001);assert.ok(canOccupy(world,p.x,p.y,p.radius));
});

test('Absolution clears nearby hostile shots, deals damage, and waits for recovery', () => {
  const {state,world,p}=scenario();const enemy=enemyAt(state,world,'gargoyle',100);
  state.bullets=[{x:p.x,y:p.y,hostile:true},{x:p.x+600,y:p.y,hostile:true},{x:p.x,y:p.y,hostile:false}];
  assert.equal(castNova(state),true);assert.equal(state.bullets.length,2);assert.equal(enemy.hp,15);assert.equal(p.novaCooldown,15);
  assert.equal(castNova(state),false);assert.equal(enemy.hp,15);assert.equal(hurtPlayer(state,10),false);
});

test('auto-fire finds visible targets; projectiles damage once and walls stop them', () => {
  const {state,world,p}=scenario();const enemy=enemyAt(state,world,'ghoul',100);
  updateWeapons(state,world,1/60);assert.equal(state.bullets.length,1);
  for(let i=0;i<10;i++) updateProjectiles(state,world,1/60);
  assert.equal(enemy.hp,11);assert.equal(state.bullets.length,0);
  assert.ok(state.events.some(e=>e.type==='hit'&&e.damage===23));
  state.bullets.push({x:p.x,y:p.y,vx:660,vy:0,life:1,hostile:false,radius:4,damage:23});
  world.tiles[Math.floor(p.y/48)*world.columns+Math.floor(p.x/48)+1]=1;
  for(let i=0;i<10;i++) updateProjectiles(state,world,1/60);
  assert.equal(enemy.hp,11);assert.equal(state.bullets.length,0);
});

test('acolytes fire fans; gargoyles telegraph then charge; boss enrages and warns before hazards', () => {
  const {state,world,p}=scenario();const caster=enemyAt(state,world,'acolyte',250);caster.shotClock=0;
  updateEnemies(state,world,1/60);assert.equal(state.bullets.length,5);assert.ok(state.bullets.every(b=>b.hostile));
  state.enemies=[];const gargoyle=enemyAt(state,world,'gargoyle',200);gargoyle.attackClock=0;
  updateEnemies(state,world,1/60);assert.ok(gargoyle.telegraph>0);assert.equal(gargoyle.chargeTime,0);
  for(let i=0;i<49;i++) updateEnemies(state,world,1/60);
  assert.ok(gargoyle.chargeTime>0);
  state.enemies=[];state.bullets=[];const boss=enemyAt(state,world,'boss',300);boss.shotClock=0;boss.attackClock=0;
  updateEnemies(state,world,1/60);assert.equal(state.bullets.length,23);assert.equal(state.hazards.length,1);
  const hp=p.hp;updateProjectiles(state,world,.1);assert.equal(p.hp,hp);
  state.bullets=[];for(let i=0;i<11;i++) updateProjectiles(state,world,.1);assert.equal(p.hp,hp-24);
  boss.hp=boss.maxHp*.4;boss.shotClock=0;boss.attackClock=0;state.hazards=[];
  updateEnemies(state,world,1/60);assert.equal(state.bullets.length,29);assert.equal(state.hazards.length,3);
});

test('level choices pause the world, reject unoffered choices, and never exceed blessing caps', () => {
  const {state,world,p}=scenario();state.pickups=[{x:p.x,y:p.y,value:9,type:'soul',phase:0}];
  stepRun(state,world,{},1/60);assert.equal(state.status,'upgrade');assert.equal(p.level,2);assert.equal(new Set(state.choices).size,3);
  const snapshot=structuredClone(state);stepRun(state,world,{x:1},1/60);assert.deepEqual(state,snapshot);
  assert.equal(chooseBlessing(state,'invalid'),false);
  const chosen=state.choices[0];assert.equal(chooseBlessing(state,chosen),true);assert.equal(p.ranks[chosen],1);assert.equal(chooseBlessing(state,chosen),false);
  for(const [key,definition] of Object.entries(blessings)) p.ranks[key]=definition.max;
  assert.deepEqual(offerBlessings(state),['restore']);
  state.status='upgrade';state.choices=['restore'];p.hp=1;chooseBlessing(state,'restore');assert.equal(p.hp,p.maxHp);
});

test('reliquaries heal and refill Absolution exactly once', () => {
  const {state,world,p}=scenario();p.hp=1;p.novaCooldown=10;state.shrines=[{id:0,x:p.x,y:p.y,used:false}];
  stepRun(state,world,{},1/60);assert.equal(state.shrines[0].used,true);assert.equal(p.novaCooldown,0);assert.equal(state.souls,12);assert.equal(p.hp,59);
  chooseBlessing(state,state.choices[0]);state.status='playing';state.player.xp=0;const hp=p.hp;
  stepRun(state,world,{},1/60);assert.equal(state.souls,12);assert.equal(p.hp,hp);
});

test('death and victory stop simulation and new runs reset all transient state', () => {
  const {state,world,p}=scenario();assert.equal(hurtPlayer(state,1000),true);assert.equal(state.status,'dead');assert.equal(p.hp,0);
  const snapshot=structuredClone(state);stepRun(state,world,{x:1,dash:true},1/60);assert.deepEqual(state,snapshot);
  const fresh=createRun(world,'exile');assert.equal(fresh.status,'ready');assert.equal(fresh.player.halo,1);fresh.status='playing';
  const boss=enemyAt(fresh,world,'boss',100);hitEnemy(fresh,boss,10000);assert.equal(fresh.status,'won');assert.equal(fresh.bossDefeated,true);
  assert.equal(hurtPlayer(fresh,1000),false);assert.equal(fresh.kills,1);hitEnemy(fresh,boss,10000);assert.equal(fresh.kills,1);
});

test('flow navigation takes enemies around a wall through an open gap', () => {
  const world=openWorld();for(let row=1;row<12;row++) world.tiles[row*world.columns+7]=1;
  const target={x:420,y:220},enemy={x:180,y:220,radius:14,speed:100},flow=buildFlowField(world,target);
  assert.equal(lineClear(world,enemy,target,enemy.radius),false);
  for(let i=0;i<1200;i++) {pursue(world,flow,enemy,target,1/60);assert.ok(canOccupy(world,enemy.x,enemy.y,enemy.radius));}
  assert.ok(Math.hypot(enemy.x-target.x,enemy.y-target.y)<5);
});

test('identical worlds, intents, and viewport constraints replay deterministically', () => {
  const {world}=scenario();const a=createRun(world,'oracle'),b=createRun(world,'oracle');a.status=b.status='playing';
  for(let i=0;i<2400;i++) {
    const intent={x:Math.cos(i/150),y:Math.sin(i/150),dash:i%160===0,nova:i%950===0};
    for(const state of [a,b]) {if(state.status==='upgrade') chooseBlessing(state,state.choices[0]);stepRun(state,world,intent,1/60);state.events=[];}
  }
  assert.deepEqual(a,b);
});

test('a three-minute stress run reaches the boss with bounded live entities and finite state', () => {
  const world=generateCathedral('stress-vigil',config.world).world,state=createRun(world,'exile');state.status='playing';state.player.hp=state.player.maxHp=100000;
  for(let i=0;i<10810;i++) {
    if(state.status==='upgrade') chooseBlessing(state,state.choices[0]);
    stepRun(state,world,{x:Math.cos(i/280),y:Math.sin(i/280),dash:i%180===0,nova:i%910===0},1/60);state.events=[];
    assert.ok(state.enemies.length<=146);assert.ok(state.bullets.length<=650);assert.ok(state.pickups.length<=1400);
    assert.ok(Number.isFinite(state.player.x)&&Number.isFinite(state.player.y));assert.ok(canOccupy(world,state.player.x,state.player.y,state.player.radius));
  }
  assert.equal(state.bossSpawned,true);assert.ok(state.time>=150);assert.ok(state.kills>20);assert.ok(state.player.level>1);
});
