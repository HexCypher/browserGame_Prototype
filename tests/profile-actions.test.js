import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeTarget, FakeButton } from './helpers.js';
import { createActions } from '../src/input/actions.js';
import { createProfile, validateProfile, recordRun, PROFILE_KEY, PROFILE_VERSION } from '../src/persistence/profile.js';
import { createStore } from '../src/persistence/store.js';

test('keyboard abilities are edge triggered, clearable, and equivalent to touch buttons', () => {
  const keyboard=new FakeTarget(),dash=new FakeButton(),nova=new FakeButton();let enabled=true;
  const actions=createActions(keyboard,{dash,nova},()=>enabled);
  keyboard.emit('keydown',{code:'Space'});assert.deepEqual(actions.read(),{dash:true,nova:false});assert.deepEqual(actions.read(),{dash:false,nova:false});
  keyboard.emit('keydown',{code:'Space',repeat:true});assert.equal(actions.read().dash,false);
  keyboard.emit('keydown',{code:'KeyE',target:{tagName:'INPUT'}});assert.equal(actions.read().nova,false);
  keyboard.emit('keydown',{code:'Space',target:{tagName:'BUTTON'}});assert.equal(actions.read().dash,false);
  enabled=false;keyboard.emit('keydown',{code:'KeyE'});assert.equal(actions.read().nova,false);enabled=true;
  dash.emit('click');nova.emit('click');assert.deepEqual(actions.read(),{dash:true,nova:true});
  keyboard.emit('keydown',{code:'ShiftLeft'});actions.clear();assert.equal(actions.read().dash,false);
  actions.dispose();dash.emit('click');keyboard.emit('keydown',{code:'KeyE'});assert.deepEqual(actions.read(),{dash:false,nova:false});
});

test('profile stores preferences and completed records independently of active runs', () => {
  const profile=createProfile();assert.ok(validateProfile(profile));
  assert.equal(recordRun(profile,{status:'playing'}),profile);
  let updated=recordRun(profile,{status:'dead',time:72.5,kills:53});assert.equal(updated.runs,1);assert.equal(updated.bestKills,53);
  updated=recordRun(updated,{status:'won',time:190,kills:320});assert.equal(updated.runs,2);assert.equal(updated.wins,1);assert.equal(updated.bestTime,190);
  const data=new Map();const store=createStore({key:PROFILE_KEY,version:PROFILE_VERSION,validate:validateProfile,storage:{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}});
  assert.equal(store.save(updated).status,'saved');assert.deepEqual(store.load().value,updated);
  for(const invalid of [{...profile,wins:-1},{...profile,bestTime:Infinity},{...profile,character:'unknown'},{...profile,seed:''},{...profile,sound:'true'}]) assert.equal(validateProfile(invalid),false);
});
