import { performance } from 'node:perf_hooks';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

// Same dense scene and input stream for any checkout. No rendering or device-FPS claim.
const root = process.argv[2] ? path.resolve(process.argv[2]) : fileURLToPath(new URL('../', import.meta.url));
const moduleAt = file => import(pathToFileURL(path.join(root, 'src', file)).href);
const [{ createRun, stepRun }, { enemyTypes }, { buildFlowField }] = await Promise.all([
  moduleAt('simulation/run.js'), moduleAt('simulation/content.js'), moduleAt('world/navigation.js'),
]);
const world = { seed:'dense-benchmark', columns:64, rows:64, tileSize:48, spawn:{column:32,row:32}, tiles:Array(4096).fill(0) };
for(let i=0;i<64;i++) { world.tiles[i]=world.tiles[4032+i]=world.tiles[i*64]=world.tiles[i*64+63]=1; }
const initial = createRun(world, 'exile'), p = initial.player;
initial.status='playing';initial.time=170;initial.bossSpawned=true;initial.spawnClock=1000;
p.hp=p.maxHp=1e9;p.xpNext=1e9;p.damage=1;p.shotClock=1000;p.halo=0;
initial.flow=buildFlowField(world,p);initial.flowCell=32*64+32;
initial.enemies=Array.from({length:145},(_,i)=>{
  const type=['ghoul','wraith','acolyte','gargoyle'][i%4], template=enemyTypes[type], angle=i*2.399963, radius=90+(i%19)*24;
  return {...template,id:i+1,type,x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius,hp:1e6,maxHp:1e6,phase:angle,flash:0,haloHit:0,shotClock:1000,attackClock:1000,telegraph:0,chargeTime:0,dead:false};
});
initial.bullets=Array.from({length:600},(_,i)=>{
  const angle=i*2.399963,radius=70+(i%23)*20;
  return {x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius,vx:Math.cos(angle+.8)*160,vy:Math.sin(angle+.8)*160,hostile:i%3!==0,radius:5,damage:1,life:7};
});
initial.pickups=Array.from({length:1200},(_,i)=>({x:p.x+Math.cos(i*2.399963)*(200+i%900),y:p.y+Math.sin(i*2.399963)*(200+i%900),value:1,type:'soul',phase:i}));
const samples=[];
for(let batch=0;batch<60;batch++) {
  const state=structuredClone(initial), started=performance.now();
  for(let tick=0;tick<30;tick++) {stepRun(state,world,{x:.4,y:.3},1/60);state.events.length=0;}
  if(batch>=10) samples.push((performance.now()-started)/30);
}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({scenario:'145 enemies / 600 shots / 1200 pickups',unit:'milliseconds per simulation tick (30-tick batches)',samples:samples.length,median:samples[Math.floor(samples.length*.5)],p95:samples[Math.floor(samples.length*.95)]},null,2));
