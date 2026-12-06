import test from 'node:test';
import assert from 'node:assert/strict';
import { SpatialIndex } from '../src/world/spatial-index.js';
import { createQuality } from '../src/presentation/quality.js';
import { createFramePacer } from '../src/presentation/frame-pacer.js';
import { createTerrainCache } from '../src/presentation/terrain-cache.js';
import { createRenderer } from '../src/presentation/cathedral-renderer.js';
import { createRun } from '../src/simulation/run.js';
import { updateProjectiles, updateEnemies } from '../src/simulation/combat.js';
import { buildFlowField } from '../src/world/navigation.js';
import { openWorld } from './helpers.js';

test('drawing stays at 60 Hz on faster displays and carries actual elapsed time', () => {
  for (const rate of [60,90,120,144,240]) {
    const pacer=createFramePacer();assert.equal(pacer.advance(0),0);
    let frames=0,time=0;
    for(let i=0;i<rate*10;i++) {const delta=pacer.advance(1/rate);if(delta!==null){frames++;time+=delta;}}
    assert.equal(frames,600,`${rate} Hz display`);assert.ok(Math.abs(time-10)<.0001);
  }
  const pacer=createFramePacer();pacer.advance(0);assert.equal(pacer.advance(.5),.5);assert.equal(pacer.advance(0),null);
});

test('spatial candidates contain every overlapping circle across cell edges, including negative coordinates', () => {
  const entities=Array.from({length:200},(_,i)=>({x:Math.sin(i*13)*600,y:Math.cos(i*7)*600,radius:10+i%35}));
  const index=new SpatialIndex(entities);
  for (const a of entities) {
    const candidates=new Set(index.query(a.x,a.y,a.radius+index.maxRadius));
    entities.forEach((b,i)=>{if(Math.hypot(a.x-b.x,a.y-b.y)<=a.radius+b.radius) assert.ok(candidates.has(i));});
  }
  entities[0].x=3000;entities[0].y=-3000;index.update(0);
  assert.ok(index.query(3000,-3000,1).includes(0));
  assert.ok(!index.query(0,600,1).includes(0));
});

test('projectile candidates preserve original hit order and do not hit dead entries', () => {
  const world=openWorld(64,64,48),state=createRun(world),p=state.player;
  state.status='playing';state.pickups=[];
  state.enemies=[0,1,2].map((i)=>({x:p.x+95+i*3,y:p.y,radius:20,hp:100,maxHp:100,dead:i===0}));
  state.bullets=[{x:p.x+100,y:p.y,vx:0,vy:0,radius:4,life:1,damage:10,hostile:false}];
  updateProjectiles(state,world,1/60);
  assert.equal(state.enemies[0].hp,90);assert.equal(state.enemies[1].hp,100);assert.equal(state.bullets.length,0);
});

test('separation updates collision cells before projectile checks and preserves plain run state', () => {
  const world=openWorld(64,64,48),state=createRun(world);state.status='playing';state.flow=buildFlowField(world,state.player);
  const template={type:'ghoul',y:600,radius:14,hp:100,maxHp:100,speed:0,damage:1,flash:0,haloHit:0,shotClock:10,attackClock:10};
  state.enemies=[{...template,x:575.5},{...template,x:571}];
  const index=updateEnemies(state,world,1/60);
  assert.ok(state.enemies[0].x>576,'separation crosses the cell boundary');
  for(let i=0;i<2;i++) assert.ok(index.query(state.enemies[i].x,state.enemies[i].y,0).includes(i));
  assert.deepEqual(structuredClone(state),state);
});

test('quality adapts only after sustained load, recovers slowly and ignores pauses', () => {
  const quality=createQuality();assert.equal(quality.pixelRatioCap,1.5);
  for(let i=0;i<20;i++)quality.observe(1/30,true);
  assert.equal(quality.pixelRatioCap,1.5);
  for(let i=0;i<80;i++)quality.observe(1/30,true);
  assert.equal(quality.pixelRatioCap,1);
  for(let i=0;i<1000;i++)quality.observe(1/60,false);
  assert.equal(quality.pixelRatioCap,1);
  for(let i=0;i<1300;i++)quality.observe(1/60,true);
  assert.equal(quality.pixelRatioCap,1.5);
  const slideshow=createQuality();
  slideshow.observe(2,true);assert.equal(slideshow.pixelRatioCap,1.5,'one isolated stall does not lower quality');
  for(let i=0;i<35;i++)slideshow.observe(.2,true);
  assert.equal(slideshow.pixelRatioCap,1,'sustained five-FPS frames still lower resolution');
});

test('terrain cache reuses chunks, evicts old chunks, and invalidates for a new world', () => {
  let paints=0,draws=0;
  const cache=createTerrainCache(()=>paints++,()=>({getContext:()=>({translate(){}})}),{size:100,padding:10,limit:2});
  const world={columns:10,rows:10,tileSize:100},c={drawImage(){draws++;}};
  const draw=x=>cache.draw(c,world,{left:x,right:x+90,top:0,bottom:90});
  draw(0);draw(0);assert.equal(paints,1);assert.equal(draws,2);
  draw(100);draw(200);draw(0);assert.equal(paints,4);
  cache.draw(c,{...world},{left:0,right:90,top:0,bottom:90});assert.equal(paints,5);
});

test('warm renderer reuses gradients, terrain and minimap without mutating simulation', () => {
  const previous={window:globalThis.window,document:globalThis.document,ResizeObserver:globalThis.ResizeObserver};
  const counts={};
  const makeCanvas=()=>({width:390,height:844,getBoundingClientRect:()=>({width:390,height:844}),getContext(){
    return new Proxy({}, {get(target,key){return target[key]??((..._args)=>{counts[key]=(counts[key]??0)+1;if(key==='createRadialGradient')return {addColorStop(){}};});},set(target,key,value){target[key]=value;return true;}});
  }});
  globalThis.window={devicePixelRatio:3,addEventListener(){},removeEventListener(){}};
  globalThis.document={createElement:makeCanvas};
  globalThis.ResizeObserver=class{observe(){}disconnect(){}};
  try {
    const world=openWorld(64,64,48),state=createRun(world);state.status='playing';
    const before=structuredClone(state),canvas=makeCanvas(),renderer=createRenderer(canvas,makeCanvas());
    renderer.render(state,world);renderer.minimap(state,world);
    const gradients=counts.createRadialGradient,fills=counts.fillRect;
    renderer.render(state,world);renderer.minimap(state,world);
    assert.equal(counts.createRadialGradient,gradients);
    assert.ok(counts.fillRect-fills<60,'warm frame must not repaint terrain or minimap tiles');
    assert.equal(canvas.width,585,'high-DPR canvas starts capped at 1.5x');
    assert.deepEqual(state,before);renderer.dispose();
  } finally {for(const [key,value]of Object.entries(previous)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
