import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile, restoreProfile, validateProfile, recordRun, PROFILE_KEY, PROFILE_VERSION } from '../src/persistence/profile.js';
import { createStore } from '../src/persistence/store.js';

function memoryStore() {
  const data=new Map();
  return createStore({key:PROFILE_KEY,version:PROFILE_VERSION,validate:validateProfile,storage:{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}});
}
test('profile stores touch preferences and completed records independently of active runs', () => {
  const profile=createProfile();assert.ok(validateProfile(profile));assert.equal(profile.touchControls,'floating');
  assert.equal(recordRun(profile,{status:'playing'}),profile);
  let updated=recordRun(profile,{status:'dead',time:72.5,kills:53});assert.equal(updated.runs,1);assert.equal(updated.bestKills,53);
  updated=recordRun(updated,{status:'won',time:190,kills:320});assert.equal(updated.runs,2);assert.equal(updated.wins,1);assert.equal(updated.bestTime,190);
  const store=memoryStore();
  for(const touchControls of ['arrows','fixed','floating']) {
    const value={...updated,touchControls};assert.equal(store.save(value).status,'saved');assert.deepEqual(restoreProfile(store.load().value),value);
  }
  for(const invalid of [{...profile,wins:-1},{...profile,bestTime:Infinity},{...profile,character:'unknown'},{...profile,seed:''},{...profile,sound:'true'},{...profile,touchControls:'gamepad'},{...profile,touchControls:null}]) assert.equal(validateProfile(invalid),false);
});

test('older v1 profiles retain records, covenant and settings while gaining the floating joystick default', () => {
  const legacy={...createProfile(),runs:7,wins:2,bestTime:250,bestKills:400,character:'exile',sound:true,reducedEffects:true};delete legacy.touchControls;
  const store=memoryStore();assert.equal(store.save(legacy).status,'saved');
  const restored=restoreProfile(store.load().value);assert.deepEqual(restored,{...legacy,touchControls:'floating'});
  assert.equal('touchControls' in legacy,false);assert.deepEqual(restoreProfile(null),createProfile());
  assert.deepEqual(restoreProfile({...legacy,touchControls:'bad'}),createProfile());
});
