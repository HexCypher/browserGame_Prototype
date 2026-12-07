import { canOccupy } from '../world/grid.js';
import { supplies } from './content.js';
import { random } from './random.js';
import { distanceSquared, event, hitEnemy } from './combat.js';
import { healPlayer } from './stats.js';

const kinds=Object.keys(supplies),MAX_SUPPLIES=18;
export function spawnSupply(state,world,type,near=true) {
  if(!supplies[type]||state.pickups.filter(item=>item.supply&&!item.taken&&item.life>0).length>=MAX_SUPPLIES)return null;
  for(let attempt=0;attempt<64;attempt++) {
    const angle=random(state)*Math.PI*2,radius=180+random(state)*370;
    const x=near?state.player.x+Math.cos(angle)*radius:(1+random(state)*(world.columns-2))*world.tileSize;
    const y=near?state.player.y+Math.sin(angle)*radius:(1+random(state)*(world.rows-2))*world.tileSize;
    if(!canOccupy(world,x,y,12)||distanceSquared({x,y},state.player)<100**2)continue;
    if(state.pickups.some(item=>item.supply&&distanceSquared(item,{x,y})<55**2))continue;
    const pickup={x,y,type,supply:true,life:90,value:0,phase:angle};state.pickups.push(pickup);return pickup;
  }
  return null;
}

export function scatterSupplies(state,world) {
  for(let i=0;i<12;i++)spawnSupply(state,world,kinds[i%kinds.length],i<5);
}

function collect(state,item) {
  if(item.taken)return;
  const p=state.player;item.taken=true;
  if(item.type==='soul') {p.xp+=item.value;state.souls+=item.value;event(state,'soul',item.x,item.y);return;}
  if(item.type==='health') {const amount=healPlayer(state,24);event(state,'heal',p.x,p.y,{amount});return;}
  if(!item.supply)return;
  state.metrics.supplies++;
  let amount=0;
  if(item.type==='chalice')amount=healPlayer(state,30);
  if(item.type==='ward'){p.shield=p.shieldMax;p.shieldClock=0;}
  if(item.type==='omen')p.rerolls=Math.min(9,p.rerolls+1);
  if(item.type==='lodestone') {
    for(const soul of state.pickups)if(soul.type==='soul'&&!soul.taken){soul.taken=true;p.xp+=soul.value;state.souls+=soul.value;amount+=soul.value;}
  }
  if(item.type==='cinder') {
    const radius=350*p.areaScale;
    for(const enemy of state.enemies) {
      if(distanceSquared(enemy,p)<radius*radius)hitEnemy(state,enemy,80);
      if(state.status!=='playing')break;
    }
    state.bullets=state.bullets.filter(shot=>!shot.hostile||distanceSquared(shot,p)>radius*radius);
    event(state,'purge',p.x,p.y,{radius});
  }
  event(state,'supply',p.x,p.y,{kind:item.type,amount});
}

export function updatePickups(state,world,dt) {
  const p=state.player;
  state.supplyClock-=dt;
  for(const pickup of state.pickups) {
    if(pickup.taken)continue;
    if(pickup.supply){pickup.life-=dt;if(pickup.life<=0){pickup.taken=true;continue;}}
    const square=distanceSquared(pickup,p);
    if(square>=Math.max(p.magnet,23)**2)continue;
    if(square<p.magnet**2&&square>1) {
      const d=Math.sqrt(square),step=Math.min(d,(260+450*(1-d/p.magnet))*dt);
      pickup.x+=(p.x-pickup.x)/d*step;pickup.y+=(p.y-pickup.y)/d*step;
    }
    if(distanceSquared(pickup,p)<23**2)collect(state,pickup);
    if(state.status!=='playing')break;
  }
  state.pickups=state.pickups.filter(item=>!item.taken);
  if(state.status==='playing'&&state.supplyClock<=0) {
    for(let i=0;i<2;i++)spawnSupply(state,world,kinds[Math.floor(random(state)*kinds.length)]);
    state.supplyClock=14;
  }
  let excess=Math.max(0,state.pickups.length-1400);
  if(excess)state.pickups=state.pickups.filter(item=>item.supply||excess--<=0);
}
