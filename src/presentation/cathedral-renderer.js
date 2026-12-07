import { createCamera, screenToWorld } from './camera.js';
import { createTerrainCache } from './terrain-cache.js';
import { createQuality } from './quality.js';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; return canvas;
}
const glows = new Map();

const TAU = Math.PI * 2;
const colors = { penitent: ['#562d38', '#e2bc7b'], oracle: ['#453c64', '#b9c8f2'], exile: ['#284b48', '#9ed8bb'] };
const hash = (x, y) => ((Math.imul(x + 13, 374761393) ^ Math.imul(y + 37, 668265263)) >>> 0) % 1000 / 1000;
function ellipse(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
function path(c, points, fill, stroke) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); }
}
function glow(c, x, y, radius, color) {
  let sprite = glows.get(color);
  if (!sprite) {
    sprite = makeCanvas(128,128); const paint = sprite.getContext('2d');
    const gradient = paint.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,color); gradient.addColorStop(1,'transparent');
    paint.fillStyle=gradient; paint.fillRect(0,0,128,128); glows.set(color,sprite);
  }
  c.drawImage(sprite,x-radius,y-radius,radius*2,radius*2);
}
function diamond(c, x, y, size, fill) { path(c, [[x, y-size], [x+size*.65,y], [x,y+size], [x-size*.65,y]], fill); }
function candle(c, x, y, time) {
  glow(c, x, y - 9, 45, '#dd82361c'); c.fillStyle = '#99805b'; c.fillRect(x - 2, y - 8, 4, 10);
  ellipse(c, x, y - 12, 2.2, 4 + Math.sin(time*5+x)*.7, '#ffda90'); ellipse(c, x, y - 11, .8, 2, '#fff4cd');
}
function sigil(c, x, y, radius, color, rotation = 0) {
  c.save(); c.translate(x,y); c.rotate(rotation); c.strokeStyle = color; c.lineWidth = 1;
  for (const r of [radius, radius*.77]) { c.beginPath(); c.arc(0,0,r,0,TAU); c.stroke(); }
  for (let i=0;i<8;i++) { c.rotate(TAU/8); c.beginPath(); c.moveTo(0,-radius*.73); c.lineTo(0,-radius*1.08); c.stroke(); }
  path(c, [[0,-radius*.6],[radius*.46,radius*.3],[-radius*.46,radius*.3]], null,color); c.restore();
}

/** Reads simulation state; effects and canvas resources belong exclusively to presentation. */
export function createRenderer(canvas, minimap, { supplies = {} } = {}) {
  const c = canvas.getContext('2d', { alpha: false }), mapContext = minimap.getContext('2d');
  if (!c || !mapContext) throw new Error('A browser with Canvas 2D support is required.');
  let width=1, height=1, ratio=1, reduced=false, ambientTime=0, hurtFlash=0;
  let particles=[], rings=[], texts=[], lightning=[];
  const quality=createQuality(), sprites=new Map(), supplySprites=new Map(), terrain=createTerrainCache(paintGround,makeCanvas);
  let mapTerrain, mapWorld, vignette;
  function resize() {
    const bounds=canvas.getBoundingClientRect(); width=Math.max(1,bounds.width); height=Math.max(1,bounds.height); ratio=Math.min(window.devicePixelRatio||1,quality.pixelRatioCap);
    canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    vignette=c.createRadialGradient(width/2,height/2,Math.min(width,height)*.2,width/2,height/2,Math.max(width,height)*.67);
    vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#02050cbb');
  }
  const observer = new ResizeObserver(resize); observer.observe(canvas); window.addEventListener('resize', resize); resize();
  function view(position) { return createCamera(position,{ width, height, zoom: Math.max(.75,width/1850,height/1150) }); }
  function paintGround(c, world, a, b, time) {
    const size=world.tileSize;
    const centerX=world.spawn.column, centerY=world.spawn.row;
    for (let row=Math.max(0,Math.floor(a.y/size));row<=Math.min(world.rows-1,Math.ceil(b.y/size));row++) {
      for (let col=Math.max(0,Math.floor(a.x/size));col<=Math.min(world.columns-1,Math.ceil(b.x/size));col++) {
        const x=col*size,y=row*size,n=hash(col,row),solid=world.tiles[row*world.columns+col]===1;
        const aisle=Math.abs(col-centerX)<=1||Math.abs(row-centerY)<=1;
        c.fillStyle=aisle ? (n>.5?'#292429':'#252228') : (n>.6?'#23252b':n>.3?'#202329':'#25272d'); c.fillRect(x,y,size,size);
        c.strokeStyle='#11151b'; c.lineWidth=1; c.strokeRect(x+1,y+1,size-2,size-2);
        c.strokeStyle='#45434a30'; c.beginPath(); c.moveTo(x+3,y+size-3); c.lineTo(x+size-3,y+size-3); c.stroke();
        if (aisle && n>.4) diamond(c,x+size/2,y+size/2,4,'#5f474530');
        if (n>.8) { c.strokeStyle='#11141c88'; c.beginPath(); c.moveTo(x+4,y+8); c.lineTo(x+17,y+20); c.lineTo(x+12,y+31); c.stroke(); }
        if (solid) {
          ellipse(c,x+30,y+35,29,24,'#090b1199'); c.fillStyle='#11151e'; c.fillRect(x+3,y+1,size-6,size-3);
          c.fillStyle='#41404a'; c.fillRect(x+6,y-5,size-12,size-10); c.fillStyle='#292b35'; c.fillRect(x+11,y-7,size-22,size-12);
          c.strokeStyle='#75707566'; c.strokeRect(x+12,y-6,size-24,size-15);
          path(c,[[x+size/2,y-8],[x+size-9,y+8],[x+9,y+8]],'#4b4650','#67616b');
          c.fillStyle='#141923'; c.fillRect(x+size/2-3,y+9,6,15); c.fillRect(x+size/2-7,y+13,14,3);
          if (n>.63) candle(c,x+size/2,y+size-6,time);
        } else if (n>.974) { c.fillStyle='#79716a66'; c.fillRect(x+18,y+20,13,2); c.fillRect(x+24,y+16,2,11); }
      }
    }
    const x=(centerX+.5)*size,y=(centerY+.5)*size;
    sigil(c,x,y,112,'#8e6d443b'); sigil(c,x,y,75,'#8e6d4426',Math.PI/4);
    for (const dx of [-120,120]) for (const dy of [-120,120]) candle(c,x+dx,y+dy,time);
  }
  function shrine(item,time) {
    if (!item.used) { glow(c,item.x,item.y,115,'#dba95922'); sigil(c,item.x,item.y,51,'#c1a06c66',time*.08); }
    c.fillStyle='#161922'; c.fillRect(item.x-21,item.y-14,42,30); c.fillStyle='#5d5660'; c.fillRect(item.x-24,item.y-19,48,13);
    c.fillStyle=item.used?'#6d6260':'#e4c78e'; c.fillRect(item.x-2,item.y-40,4,28); c.fillRect(item.x-11,item.y-33,22,4);
    if (!item.used) { candle(c,item.x-17,item.y-20,time); candle(c,item.x+17,item.y-20,time); }
  }
  function paintEnemy(c,e,time) {
    const {x,y,type}=e; const boss=type==='boss';
    c.save(); c.translate(x,y);
    ellipse(c,2,9,e.radius*1.15,e.radius*.55,'#080b1299');
    if (type==='ghoul') {
      path(c,[[-15,10],[-11,-10],[-3,-17],[8,-13],[14,12],[1,7]],'#4d5354','#70706a');
      ellipse(c,0,-10,7,9,'#b0a68d'); c.fillStyle='#292630'; c.fillRect(-5,-13,3,3); c.fillRect(2,-13,3,3);
      path(c,[[-11,-1],[-22,6],[-20,10],[-7,3]],'#838174');
    } else if(type==='wraith') {
      glow(c,0,0,40,'#897bea33'); const bob=Math.sin(time*4+e.phase)*3;
      path(c,[[-16,17],[-11,-10+bob],[0,-21+bob],[11,-10+bob],[18,18],[5,11],[-2,20]],'#665882aa','#8d7bb1');
      ellipse(c,0,-5+bob,6,8,'#181d30'); c.fillStyle='#d1bde3'; c.fillRect(-4,-8+bob,2,2); c.fillRect(2,-8+bob,2,2);
    } else if(type==='acolyte'||boss) {
      const scale=boss?1.9:1; c.scale(scale,scale);
      if(boss) { glow(c,0,0,65,'#ba384822'); sigil(c,0,-7,28,'#e4b66e88',time*.15); }
      path(c,[[-16,15],[-9,-15],[0,-27],[10,-13],[17,15],[0,10]],boss?'#6e283c':'#6c324a','#a45961');
      path(c,[[-5,-12],[0,-20],[6,-11],[4,-2],[-4,-2]],'#161b29');
      c.fillStyle='#dbbe84'; c.fillRect(-1,-10,2,2); c.fillRect(17,-25,2,42); c.fillRect(11,-20,14,2);
      diamond(c,18,-28,4,boss?'#f4d5a0':'#e675a5'); c.strokeStyle='#ad7d61'; c.beginPath(); c.moveTo(-2,3);c.lineTo(-3,12); c.stroke();
    } else {
      path(c,[[-10,-5],[-35,-19],[-28,5],[-15,10],[0,17],[15,10],[28,5],[35,-19],[10,-5]],'#555a6a','#93919b');
      path(c,[[-12,12],[-10,-12],[-6,-23],[0,-17],[6,-23],[10,-12],[12,12]],'#71717c');
      c.fillStyle='#f0b96d';c.fillRect(-6,-12,3,3);c.fillRect(3,-12,3,3);
    }
    c.restore();
  }
  function enemy(e,time) {
    const {x,y,type}=e,boss=type==='boss';
    c.save();if(e.flash>0)c.globalAlpha=.6;
    if(boss) paintEnemy(c,e,time);
    else {
      let sprite=sprites.get(type);
      if(!sprite) {
        sprite=makeCanvas(128,128);const paint=sprite.getContext('2d');paint.translate(64,64);
        paintEnemy(paint,{...e,x:0,y:0,phase:0},0);sprites.set(type,sprite);
      }
      c.drawImage(sprite,x-64,y-64+(type==='wraith'?Math.sin(time*4+e.phase)*3:0));
    }
    c.restore();
    if(e.telegraph>0) { c.save(); c.strokeStyle='#efa96d99';c.lineWidth=14;c.setLineDash([12,16]);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(e.chargeAngle)*330,y+Math.sin(e.chargeAngle)*330);c.stroke();c.restore(); }
    if(e.hp<e.maxHp&&!boss) { c.fillStyle='#13151e';c.fillRect(x-14,y-31,28,3);c.fillStyle='#c47c85';c.fillRect(x-14,y-31,28*e.hp/e.maxHp,3); }
  }
  function supply(item,time) {
    const style=supplies[item.type]??{icon:'✦',color:'#dbc490'};
    let sprite=supplySprites.get(item.type);
    if(!sprite) {
      sprite=makeCanvas(90,90);const paint=sprite.getContext('2d');
      glow(paint,45,45,44,style.color+'33');ellipse(paint,45,45,19,19,'#111923');
      paint.strokeStyle=style.color;paint.lineWidth=1.5;paint.beginPath();paint.arc(45,45,19,0,TAU);paint.stroke();
      paint.font='22px Georgia';paint.textAlign='center';paint.textBaseline='middle';paint.fillStyle=style.color;paint.fillText(style.icon,45,45);supplySprites.set(item.type,sprite);
    }
    c.save();if(item.life<12)c.globalAlpha=.6;
    c.drawImage(sprite,item.x-45,item.y-45+(reduced?0:Math.sin(time*2+item.phase)*2));c.restore();
  }
  function player(p,id,time) {
    const [robe,trim]=colors[id]; c.save();c.translate(p.x,p.y);
    glow(c,0,0,72,'#d8bb7820'); ellipse(c,0,14,15,7,'#080b12b0');
    if(p.invincible>0&&!reduced) c.globalAlpha=.6+Math.sin(time*45)*.35;
    c.fillStyle='#1b1b25';c.fillRect(-8,10,5,9);c.fillRect(4,10,5,9);
    path(c,[[-17,14],[-10,-9],[0,-16],[10,-9],[17,14],[1,9]],robe,trim);
    path(c,[[-9,-9],[-7,-21],[0,-28],[8,-21],[10,-9],[0,-4]],robe,trim);
    path(c,[[-5,-14],[0,-21],[5,-14],[4,-7],[-4,-7]],'#0e1421');
    c.fillStyle='#eee1c7';c.fillRect(-3,-13,2,2);c.fillRect(2,-13,2,2);c.fillStyle=trim;c.fillRect(-1,-1,2,10);c.fillRect(-5,2,10,2);
    c.save();c.translate(17,0);c.rotate(p.facingX*.25);c.fillStyle='#9e835c';c.fillRect(-1,-19,3,34);diamond(c,0,-22,6,trim);c.restore();c.restore();
    if(p.halo) for(let i=0;i<p.halo+1;i++) { const angle=time*2+i*TAU/(p.halo+1),x=p.x+Math.cos(angle)*83*p.areaScale,y=p.y+Math.sin(angle)*83*p.areaScale;glow(c,x,y,20*p.areaScale,'#e4c07733');diamond(c,x,y,8*p.areaScale,'#d8bd7b'); }
  }
  function ward(p,position) {
    c.save();c.lineWidth=1.5;
    for(let i=0;i<p.shieldMax;i++) {
      const start=-Math.PI/2+i/p.shieldMax*TAU+.08,end=start+TAU/p.shieldMax-.16;
      c.strokeStyle=i<p.shield?'#a1cce3aa':'#a1cce32a';c.beginPath();c.arc(position.x,position.y,36,start,end);c.stroke();
    }
    if(p.shield<p.shieldMax) {c.strokeStyle='#badff399';c.lineWidth=2;c.beginPath();c.arc(position.x,position.y,40,-Math.PI/2,-Math.PI/2+TAU*p.shieldClock/p.shieldRecharge);c.stroke();}
    c.restore();
  }
  return {
    setReduced(value) { reduced=value; },
    getSpawnExclusion(state) { const camera=view(state.player),a=screenToWorld(camera,{x:0,y:0}),b=screenToWorld(camera,{x:width,y:height});return {left:a.x,right:b.x,top:a.y,bottom:b.y}; },
    reset() { particles=[]; rings=[]; texts=[];lightning=[]; hurtFlash=0; },
    handle(events) {
      for(const e of events) {
        if(e.type==='hurt') hurtFlash=.35;
        if(e.type==='lightning')lightning.push({points:e.points,life:.24});
        if(e.type==='block')rings.push({x:e.x,y:e.y,radius:20,life:.25,max:.25,color:'#b6ddf1'});
        if(['hit','kill','soul','heal'].includes(e.type)&&!reduced&&!quality.economical) {
          const color=e.type==='soul'?'#a3d7ca':e.type==='hit'||e.type==='kill'?'#c46577':'#e7ce97';
          for(let i=0;i<(e.type==='kill'?12:5);i++) {const a=Math.random()*TAU,s=25+Math.random()*100;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.4+Math.random()*.3,max:.7,color});}
        }
        if(['censer','rupture','shrine','level','bloom','purge'].includes(e.type)) rings.push({x:e.x,y:e.y,radius:e.radius||100,life:.6,max:.6,color:e.type==='rupture'?'#e57582':'#e8c68c'});
        if(e.type==='hit'&&!reduced&&!quality.economical) texts.push({x:e.x,y:e.y-20,text:String(Math.round(e.damage||0)),life:.6,color:'#e7ccb0'});
        if(e.type==='heal') texts.push({x:e.x,y:e.y-24,text:'+'+Math.round(e.amount??24),life:1,color:'#a7dbc0'});
      }
      lightning=lightning.slice(-8);particles=particles.slice(-450);texts=texts.slice(-45);rings=rings.slice(-20);
    },
    minimap(state,world) {
      const m=mapContext,s=minimap.width/world.columns;
      if(mapWorld!==world||mapTerrain.width!==minimap.width||mapTerrain.height!==minimap.height) {
        mapWorld=world;mapTerrain=makeCanvas(minimap.width,minimap.height);const paint=mapTerrain.getContext('2d');
        paint.fillStyle='#0d111a';paint.fillRect(0,0,minimap.width,minimap.height);
        paint.fillStyle='#3e3e47';for(let y=0;y<world.rows;y++) for(let x=0;x<world.columns;x++) if(!world.tiles[y*world.columns+x]) paint.fillRect(x*s,y*s,s,s);
      }
      m.drawImage(mapTerrain,0,0);
      const scale=s/world.tileSize;
      for(const shrine of state.shrines) diamond(m,shrine.x*scale,shrine.y*scale,shrine.used?2:4,shrine.used?'#656268':'#dfbe7d');
      for(const item of state.pickups)if(item.supply)diamond(m,item.x*scale,item.y*scale,2.5,supplies[item.type]?.color??'#dbc490');
      for(const e of state.enemies) if(e.type==='boss') ellipse(m,e.x*scale,e.y*scale,4,4,'#d65f74');
      ellipse(m,state.player.x*scale,state.player.y*scale,3,3,'#f8ead1');
    },
    render(state,world,alpha=1,elapsed=1/60) {
      quality.observe(elapsed,state.status==='playing');
      if(Math.min(window.devicePixelRatio||1,quality.pixelRatioCap)!==ratio) resize();
      const dt=Math.min(elapsed,.05),active=state.status==='playing';if(active||state.status==='ready') ambientTime+=dt;
      if(active) {
        lightning.forEach(bolt=>bolt.life-=dt);lightning=lightning.filter(bolt=>bolt.life>0);
        particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});particles=particles.filter(p=>p.life>0);
        rings.forEach(r=>r.life-=dt);rings=rings.filter(r=>r.life>0);texts.forEach(t=>{t.y-=dt*28;t.life-=dt;});texts=texts.filter(t=>t.life>0);hurtFlash=Math.max(0,hurtFlash-dt);
      }
      const p=state.player,position={x:p.previousX+(p.x-p.previousX)*alpha,y:p.previousY+(p.y-p.previousY)*alpha},camera=view(position);
      c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle='#0b1019';c.fillRect(0,0,width,height);
      c.save();c.translate(width/2,height/2);c.scale(camera.zoom,camera.zoom);c.translate(-position.x,-position.y);
      const halfW=width/camera.zoom/2,halfH=height/camera.zoom/2;
      const visible=(item,margin=40)=>Math.abs(item.x-position.x)<halfW+margin&&Math.abs(item.y-position.y)<halfH+margin;
      terrain.draw(c,world,{left:position.x-halfW,right:position.x+halfW,top:position.y-halfH,bottom:position.y+halfH});
      for(const hazard of state.hazards) { if(!visible(hazard,hazard.radius))continue; const progress=1-Math.max(0,hazard.delay)/1.15;glow(c,hazard.x,hazard.y,hazard.radius,'#d747562a');sigil(c,hazard.x,hazard.y,hazard.radius,'#eb7a8caa',state.time*.2);ellipse(c,hazard.x,hazard.y,hazard.radius*progress,hazard.radius*progress,'#cb435c22'); }
      for(const item of state.shrines) if(visible(item,120)) shrine(item,ambientTime);
      for(const pickup of state.pickups) {
        if(pickup.supply){if(visible(pickup,50))supply(pickup,ambientTime);continue;}
        if(Math.abs(pickup.x-position.x)>width/camera.zoom/2+20||Math.abs(pickup.y-position.y)>height/camera.zoom/2+20) continue;
        const y=pickup.y+(reduced?0:Math.sin(ambientTime*3+pickup.phase)*2);
        glow(c,pickup.x,y,18,pickup.type==='health'?'#dc788044':'#7cc6b43a');diamond(c,pickup.x,y,pickup.type==='health'?7:4+Math.min(3,pickup.value*.2),pickup.type==='health'?'#e39d9d':'#a4d8c5');
      }
      const actors=[...state.enemies,{...p,...position,type:'player'}].sort((a,b)=>a.y-b.y);
      for(const actor of actors) { if(!visible(actor,actor.telegraph>0?350:130)) continue; if(actor.type==='player') player(actor,state.characterId,state.time); else enemy(actor,state.time); }
      ward(p,position);
      for(const bullet of state.bullets) {
        if(!visible(bullet,40))continue;
        c.strokeStyle=bullet.hostile?'#ec769b':bullet.kind==='bone'?'#aed5d0':'#e7ca8a';c.lineWidth=bullet.hostile?3:2;c.beginPath();c.moveTo(bullet.x-bullet.vx*.025,bullet.y-bullet.vy*.025);c.lineTo(bullet.x,bullet.y);c.stroke();
        ellipse(c,bullet.x,bullet.y,bullet.radius,bullet.radius,bullet.hostile?'#fb93ae':bullet.kind==='bone'?'#d9eee3':'#fff0c4');
        if(bullet.hostile) ellipse(c,bullet.x,bullet.y,2,2,'#fff0e5');
      }
      for(const bolt of lightning) {
        c.globalAlpha=Math.min(1,bolt.life/.12);
        for(const [stroke,width]of [['#778dbd',5],['#d9ecf4',1.5]]) {
          c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();
          bolt.points.forEach((point,i)=>{if(!i)c.moveTo(point.x,point.y);else{const previous=bolt.points[i-1];c.lineTo((point.x+previous.x)/2+8,(point.y+previous.y)/2-8);c.lineTo(point.x,point.y);}});c.stroke();
        }
      }c.globalAlpha=1;
      for(const ring of rings) {if(!visible(ring,ring.radius))continue;c.globalAlpha=ring.life/ring.max;c.strokeStyle=ring.color;c.lineWidth=3;c.beginPath();c.arc(ring.x,ring.y,ring.radius*(1-ring.life/ring.max),0,TAU);c.stroke();}c.globalAlpha=1;
      for(const particle of particles) {if(!visible(particle))continue;c.globalAlpha=Math.min(1,particle.life/particle.max);c.fillStyle=particle.color;c.fillRect(particle.x,particle.y,3,3);}c.globalAlpha=1;
      c.font='bold 12px Georgia';c.textAlign='center';for(const t of texts) {if(!visible(t))continue;c.globalAlpha=Math.min(1,t.life*2);c.fillStyle=t.color;c.fillText(t.text,t.x,t.y);}c.globalAlpha=1;c.restore();
      c.fillStyle=vignette;c.fillRect(0,0,width,height);
      if(!reduced) {
        c.fillStyle='#d3b78d';for(let i=0;i<24;i++) {const x=(hash(i,7)*width+Math.sin(ambientTime*.2+i)*20+width)%width,y=(hash(i,19)*height-ambientTime*(3+i%5)+height*100)%height;c.globalAlpha=.1+hash(i,3)*.15;c.fillRect(x,y,1.5,1.5);}c.globalAlpha=1;
        if(hurtFlash>0) {c.fillStyle=`rgba(164,35,61,${hurtFlash*.5})`;c.fillRect(0,0,width,height);}
      }
    },
    dispose() { terrain.clear();sprites.clear();supplySprites.clear();mapWorld=mapTerrain=null;observer.disconnect();window.removeEventListener('resize',resize); },
  };
}
