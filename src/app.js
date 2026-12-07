import { config } from './config.js';
import { createFixedStep } from './core/fixed-step.js';
import { generateCathedral } from './generation/cathedral.js';
import { createRun, stepRun } from './simulation/run.js';
import { characters, blessings, supplies } from './simulation/content.js';
import { chooseBlessing, rerollBlessings, canReroll } from './simulation/upgrades.js';
import { playerStats } from './simulation/stats.js';
import { renderStats } from './presentation/stats-panel.js';
import { playerLoadout } from './simulation/loadout.js';
import { renderLoadout } from './presentation/loadout-panel.js';
import { createRenderer } from './presentation/cathedral-renderer.js';
import { createFramePacer } from './presentation/frame-pacer.js';
import { createAudio } from './presentation/audio.js';
import { createInput } from './input/controller.js';
import { createStore } from './persistence/store.js';
import { PROFILE_KEY, PROFILE_VERSION, restoreProfile, validateProfile, recordRun } from './persistence/profile.js';

// Composition root: browser adapters translate between independent systems here.
const get = id => document.getElementById(id);
const canvas = get('world'), game = get('game');
let storage;
try { storage = window.localStorage; } catch { /* Private browsing may deny storage. */ }
const store = createStore({ storage, key: PROFILE_KEY, version: PROFILE_VERSION, validate: validateProfile });
const saved = store.load();
let profile = restoreProfile(saved.value);
if (!saved.value) profile.reducedEffects = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio = createAudio();
const input = createInput({ keyboardTarget: document, pad: get('direction-pad'), touchMode: profile.touchControls,
  joystick: { surface: canvas, zone: get('joystick-zone'), base: get('joystick-base'), thumb: get('joystick-thumb') } });
let world, state, renderer, frameId, previousTime = null, uiTime = 0, toastUntil = 0, lastStatus = '', recorded = false, relicSignature = '';
const framePacer = createFramePacer();
const clock = createFixedStep({ fixedDelta: config.fixedDelta, maxFrameDelta: config.maxFrameDelta,
  step: dt => { if (state.status === 'playing') stepRun(state, world, input.read(), dt, { spawnExclusion: renderer.getSpawnExclusion(state) }); } });
const timeText = seconds => `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;

function notice(message) { get('notice').textContent = message; }
function toast(message) { get('toast').textContent = message; get('toast').classList.add('visible'); toastUntil = performance.now() + 4200; }
function saveProfile() {
  const result = store.save(profile);
  if (result.status !== 'saved') { notice('Local storage is unavailable. Records will last until this page closes.'); get('result-record').textContent = 'Local storage is unavailable. These records last until the page closes.'; }
  return result;
}
function resetInput() { input.clear(); clock.reset(); previousTime = null; state.player.previousX = state.player.x; state.player.previousY = state.player.y; }
function focusGame() { canvas.focus({ preventScroll: true }); }
function updateRecords() {
  get('records').textContent = profile.runs ? `${profile.runs} VIGILS · ${profile.wins} VICTORIES · BEST ${profile.bestKills} SLAIN` : 'NO VIGILS RECORDED';
}
function updateSettings() {
  input.setTouchMode(profile.touchControls);
  get('menu-touch-controls').value = get('pause-touch-controls').value = profile.touchControls;
  const hint = { arrows: 'Hold the arrows to move. Combine directions to move diagonally.', fixed: 'Drag the stationary pad. A longer drag moves you faster.', floating: 'Touch and drag anywhere on the playfield. Lift to stop.' }[profile.touchControls];
  get('menu-touch-hint').textContent = get('pause-touch-hint').textContent = hint;
  get('joystick-hint').textContent = profile.touchControls === 'floating' ? 'TOUCH & DRAG TO MOVE' : 'DRAG TO MOVE';
  renderer.setReduced(profile.reducedEffects);
  get('menu-reduced').checked = profile.reducedEffects; get('reduced-effects').checked = profile.reducedEffects;
  get('sound').textContent = get('menu-sound').textContent = profile.sound ? 'Sound on' : 'Sound off';
  get('sound').setAttribute('aria-pressed', String(profile.sound));
}
function setSound() {
  profile.sound = audio.enable(!profile.sound); audio.setActive(state.status === 'playing'); updateSettings(); saveProfile();
}
function showPauseStats(show) {
  get('pause-main').hidden=show;get('pause-stats').hidden=!show;
  get('pause-vigil').setAttribute('aria-pressed',String(!show));get('pause-statistics').setAttribute('aria-pressed',String(show));
  if(show) {
    const stats=playerStats(state);
    renderLoadout(get('pause-loadout'),stats.loadout);
    renderStats(get('current-stats'),stats);
  }
}
function buildChoices() {
  get('upgrade-level').textContent = `ASCENSION ${state.player.level} · SOUL ASCENDANT`;
  const loadout=playerLoadout(state.player);
  renderLoadout(get('upgrade-loadout'),loadout,{compact:true});
  get('loadout-help').textContent=loadout.some(group=>group.used===group.limit)
    ? 'A full category offers upgrades to equipped items only. Each item uses one slot at every rank.'
    : 'New items fill a slot. Upgrading an equipped item keeps the same slot.';
  const available=canReroll(state);
  get('reroll-blessings').disabled=!available;get('reroll-blessings').textContent=`REROLL · ${state.player.rerolls} LEFT`;
  get('reroll-help').textContent=available?'Spend an omen to draw different blessings.':state.player.rerolls?'All remaining blessings are already shown.':'Find a Raven’s omen to gain another reroll.';
  get('blessing-choices').replaceChildren();
  state.choices.forEach((key, index) => {
    const item = blessings[key] ?? { name: 'Last mercy', kind: 'RESTORATION', icon: '✦', description: 'Restore all your health.' };
    const button = document.createElement('button'); button.className = 'blessing';
    const glyph = document.createElement('span'); glyph.className = 'glyph'; glyph.textContent = item.icon;
    const rank=state.player.ranks[key]??0;
    const category = document.createElement('span'); category.className = 'eyebrow'; category.textContent = key==='restore'?'RESTORATION':`${item.kind} · ${rank?'UPGRADE':'NEW'}`;
    button.dataset.category=item.category??'restore';
    const title = document.createElement('strong'); title.textContent = item.name;
    const description = document.createElement('p'); description.textContent = item.description;
    const rankLabel=document.createElement('span');rankLabel.className='blessing-rank';rankLabel.textContent=key==='restore'?'Your equipped build is fully upgraded.':`Rank ${rank+1} / ${item.max}`;
    const shortcut = document.createElement('kbd'); shortcut.textContent = index + 1;
    button.append(glyph,category,title,description,rankLabel,shortcut); button.addEventListener('click', () => selectBlessing(key)); get('blessing-choices').append(button);
  });
}
function selectBlessing(key) {
  if (!chooseBlessing(state,key)) return;
  resetInput(); syncStatus(); updateHUD(); focusGame();
}
function syncStatus() {
  if (state.status === lastStatus) return;
  lastStatus = state.status; resetInput(); game.dataset.state = state.status;
  get('menu').hidden = state.status !== 'ready'; get('pause-overlay').hidden = state.status !== 'paused';
  get('upgrade-overlay').hidden = state.status !== 'upgrade'; get('result-overlay').hidden = !['dead','won'].includes(state.status);
  const playing = state.status === 'playing';
  input.setEnabled(playing);
  get('controls').inert = !playing; get('hud').inert = !playing; canvas.inert = !playing;
  audio.setActive(playing);
  if (state.status === 'upgrade') { get('reroll-status').textContent='';buildChoices(); get('blessing-choices').querySelector('button')?.focus({ preventScroll:true }); }
  if (state.status === 'paused') {showPauseStats(false);get('resume').focus({ preventScroll:true });}
  if (state.status === 'ready') { updateRecords(); get('begin').focus({ preventScroll:true }); }
  if (['dead','won'].includes(state.status)) {
    const victory = state.status === 'won';
    if (!recorded) { profile = recordRun(profile,state); recorded = true; saveProfile(); }
    get('result-title').textContent = victory ? 'The bell is silent.' : 'Your vigil ends.';
    get('result-eyebrow').textContent = victory ? 'THE BELLKEEPER HAS FALLEN' : 'THE CATHEDRAL REMEMBERS';
    get('result-copy').textContent = victory ? 'For one brief night, the dead are allowed to dream.' : 'The cathedral takes its due. A new vow awaits.';
    get('result-icon').textContent = victory ? '✦' : '✝';
    get('result-time').textContent = timeText(state.time); get('result-kills').textContent = state.kills; get('result-level').textContent = state.player.level;
    get('restart-result').focus({ preventScroll:true });
  }
}
function updateHUD() {
  const p = state.player;
  get('covenant-name').textContent = characters[state.characterId].name;
  get('health-text').textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`; get('health-fill').style.width = `${p.hp / p.maxHp * 100}%`;
  get('ward-text').textContent=`WARD ${p.shield} / ${p.shieldMax}`;
  get('ward-status').textContent=p.shield===p.shieldMax?'READY':`+1 IN ${Math.ceil(p.shieldRecharge-p.shieldClock)}s`;
  get('ward-fill').style.width=`${(p.shield+(p.shield<p.shieldMax?p.shieldClock/p.shieldRecharge:0))/p.shieldMax*100}%`;
  get('level').textContent = `LV ${p.level}`; get('xp-text').textContent = `${p.xp} / ${p.xpNext}`; get('soul-fill').style.width = `${Math.min(100,p.xp / p.xpNext * 100)}%`;
  get('timer').textContent = timeText(state.time); get('kills').textContent = `${state.kills} slain`; get('wave').textContent = `TOLL ${String(state.wave).padStart(2,'0')}`;
  const boss = state.enemies.find(enemy => enemy.type === 'boss' && !enemy.dead);
  get('boss-hud').hidden = !boss;
  if (boss) { get('boss-fill').style.width = `${boss.hp / boss.maxHp * 100}%`; get('boss-name').textContent = boss.hp < boss.maxHp * .5 ? 'THE BELLKEEPER · UNBOUND' : 'THE BELLKEEPER'; }
  get('objective').textContent = state.bossSpawned ? 'Silence the Bellkeeper.' : `The Black Bell awakens in ${timeText(Math.max(0,150-state.time))}`;
  get('shrines').textContent = `◇ ${state.shrines.filter(shrine => shrine.used).length} / ${state.shrines.length} reliquaries`;
  const signature=JSON.stringify(p.ranks);
  if(signature!==relicSignature) {
    relicSignature=signature;
    renderLoadout(get('loadout-hud'),playerLoadout(p),{compact:true});
  }
  renderer.minimap(state,world);
}
function makeRun(seed, playing) {
  // Generate before replacing the current run; a bad experimental seed cannot destroy it.
  const nextWorld = world?.seed === seed ? world : generateCathedral(seed,config.world).world;
  const nextState = createRun(nextWorld,profile.character); nextState.status = playing ? 'playing' : 'ready';
  world=nextWorld;state=nextState;recorded=false;renderer.reset();lastStatus='';
  profile.seed=seed;get('seed').value=seed;
  document.querySelectorAll('[data-character]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.character===profile.character)));
  get('toast').classList.remove('visible');
  syncStatus();updateHUD();saveProfile();
  if(playing) { profile.sound=audio.enable(profile.sound);audio.setActive(true);updateSettings();focusGame();toast('Your ward blocks bullets and recharges. Gather souls to grow stronger.'); }
}
function begin() {
  const seed=get('seed').value.trim();
  if(!seed||seed.length>80) { notice('Enter a cathedral seed of 1–80 characters.');get('seed').focus();return; }
  try { makeRun(seed,true);notice(''); } catch(error) { notice(`Could not begin: ${error.message}`); }
}
function pause() { if(state?.status==='playing') { state.status='paused';syncStatus(); } }
function resume() { if(state?.status==='paused') { state.status='playing';syncStatus();focusGame(); } }

get('pause-vigil').addEventListener('click',()=>showPauseStats(false));
get('pause-statistics').addEventListener('click',()=>showPauseStats(true));
get('reroll-blessings').addEventListener('click',()=>{
  if(!rerollBlessings(state))return;
  buildChoices();get('reroll-status').textContent=`New blessings drawn. ${state.player.rerolls} rerolls remain.`;
  get('blessing-choices').querySelector('button')?.focus({preventScroll:true});
});
for(const supply of Object.values(supplies)) {
  const item=document.createElement('p'),name=document.createElement('strong');name.textContent=`${supply.icon} ${supply.name}. `;
  item.append(name,document.createTextNode(supply.description));get('supply-guide').append(item);
}
get('begin-form').addEventListener('submit',event=>{event.preventDefault();begin();});
document.querySelectorAll('[data-character]').forEach(button=>button.addEventListener('click',()=>{profile.character=button.dataset.character;makeRun(profile.seed,false);}));
get('pause').addEventListener('click',pause);get('resume').addEventListener('click',resume);
for(const id of ['restart-pause','restart-result']) get(id).addEventListener('click',()=>makeRun(profile.seed,true));
for(const id of ['return-menu','result-menu']) get(id).addEventListener('click',()=>makeRun(profile.seed,false));
for(const id of ['sound','menu-sound']) get(id).addEventListener('click',setSound);
for(const id of ['reduced-effects','menu-reduced']) get(id).addEventListener('change',event=>{profile.reducedEffects=event.target.checked;updateSettings();saveProfile();});
for(const id of ['menu-touch-controls','pause-touch-controls']) get(id).addEventListener('change',event=>{profile.touchControls=event.target.value;updateSettings();saveProfile();});
get('fullscreen').addEventListener('click',async()=>{
  try { if(document.fullscreenElement) await document.exitFullscreen();else if(game.requestFullscreen) await game.requestFullscreen();else toast('Fullscreen is unavailable in this browser.'); }
  catch { toast('Fullscreen is unavailable in this browser.'); }
});
document.addEventListener('keydown',event=>{
  if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName)) return;
  if(event.code==='Escape'||event.code==='KeyP') {event.preventDefault();state.status==='paused'?resume():pause();}
  if(state.status==='upgrade'&&['Digit1','Digit2','Digit3'].includes(event.code)) {event.preventDefault();selectBlessing(state.choices[Number(event.code.slice(-1))-1]);}
  // Keep keyboard focus inside the visible overlay.
  if(event.code==='Tab'&&state.status!=='playing') {
    const overlay=document.querySelector('.overlay:not([hidden])');
    const buttons=[...overlay.querySelectorAll('button,input,select,summary')].filter(element=>element.getClientRects().length&&!element.disabled);
    const first=buttons[0],last=buttons.at(-1);
    if(event.shiftKey&&document.activeElement===first) {event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last) {event.preventDefault();first.focus();}
  }
});
canvas.addEventListener('pointerdown',focusGame);window.addEventListener('blur',()=>{pause();input.clear();});
window.addEventListener('resize',()=>input.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
window.addEventListener('pagehide',()=>{saveProfile();input.clear();});

function frame(timestamp) {
  const elapsed=previousTime===null?0:Math.max(0,(timestamp-previousTime)/1000);previousTime=timestamp;
  let alpha=1;
  if(state.status==='playing') alpha=clock.advance(elapsed);
  if(state.events.length) {
    const events=state.events.splice(0);renderer.handle(events);audio.handle(events);
    for(const event of events) {
      if(event.type==='wave') toast(`Toll ${event.wave}. The dead grow restless.`);
      if(event.type==='boss') toast('The Black Bell tolls. The Bellkeeper has awoken.');
      if(event.type==='supply')toast(`${supplies[event.kind].name} · ${event.kind==='lodestone'?event.amount+' souls gathered.':event.kind==='chalice'?Math.round(event.amount)+' vitality restored.':supplies[event.kind].description}`);
      if(event.type==='shrine') toast('Reliquary kindled. Health restored. Souls gathered.');
    }
  }
  syncStatus();
  // High-refresh displays still simulate every RAF, but only paint up to 60 times/second.
  const renderElapsed=framePacer.advance(elapsed);
  if(renderElapsed!==null) renderer.render(state,world,state.status==='playing'?alpha:1,renderElapsed);
  uiTime+=elapsed;if(uiTime>=.1) {updateHUD();uiTime=0;}
  if(timestamp>toastUntil) get('toast').classList.remove('visible');
  frameId=requestAnimationFrame(frame);
}
try {
  renderer=createRenderer(canvas,get('minimap'),{supplies});updateSettings();makeRun(profile.seed,false);notice('');
  if(saved.status==='unavailable') notice('Local storage is unavailable. Records last until this page closes.');
  frameId=requestAnimationFrame(frame);
} catch(error) {
  notice(`Could not start: ${error.message}`);get('begin').disabled=true;input.dispose();renderer?.dispose();cancelAnimationFrame(frameId);
}
