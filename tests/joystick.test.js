import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeTarget, FakeButton } from './helpers.js';
import { joystickVector, createJoystick } from '../src/input/joystick.js';
import { createInput } from '../src/input/controller.js';

class Element extends FakeButton {
  style = {};
  attributes = {};
  hidden = false;
  constructor(bounds = { left: 0, top: 0, width: 136, height: 136 }) {
    super(); this.bounds = bounds;
    this.classList.add = name => this.classes.add(name);
    this.classList.remove = name => this.classes.delete(name);
  }
  getBoundingClientRect() { return this.bounds; }
  setAttribute(name, value) { this.attributes[name] = value; }
}
function fixture() {
  const surface = new Element(), zone = new Element({ left: 10, top: 20, width: 390, height: 760 });
  const base = new Element({ left: 40, top: 430, width: 136, height: 136 }), thumb = new Element();
  return { surface, zone, base, thumb };
}
const point = (pointerId, clientX, clientY) => ({ button: 0, pointerId, clientX, clientY });
const zero = { x: 0, y: 0 };
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

test('joystick dead zone removes drift, preserves analog speed and caps diagonal magnitude', () => {
  assert.deepEqual(joystickVector(0,0,44),zero);
  assert.deepEqual(joystickVector(4,3,44),zero);
  const half = joystickVector(22,0,44);assert.ok(half.x>0&&half.x<.5);assert.equal(half.y,0);
  near(joystickVector(100,0,44).x,1);near(joystickVector(0,-100,44).y,-1);
  const diagonal=joystickVector(80,80,44);near(Math.hypot(diagonal.x,diagonal.y),1);near(diagonal.x,diagonal.y);
  for(const radius of [0,NaN,-1]) assert.deepEqual(joystickVector(20,10,radius),zero);
});

test('stationary stick uses its fixed center and releases outside its bounds', () => {
  const elements=fixture(),stick=createJoystick(elements);stick.setMode('fixed');
  elements.surface.emit('pointerdown',point(1,200,200));assert.deepEqual(stick.read(),zero);
  elements.zone.emit('pointerdown',point(1,108,498));assert.deepEqual(stick.read(),zero);assert.ok(elements.zone.hasPointerCapture(1));
  elements.zone.emit('pointermove',point(1,130,498));assert.ok(stick.read().x>0&&stick.read().x<1);
  elements.zone.emit('pointermove',point(1,1000,498));near(stick.read().x,1);assert.equal(elements.base.style.left,'');
  elements.zone.emit('pointerup',point(1,1000,498));assert.deepEqual(stick.read(),zero);assert.equal(elements.zone.hasPointerCapture(1),false);
  assert.equal(elements.thumb.style.transform,'translate(-50%, -50%)');stick.dispose();
});

test('floating stick anchors at each touch and a second finger cannot move or release it', () => {
  const elements=fixture(),stick=createJoystick(elements);stick.setMode('floating');
  elements.surface.emit('pointerdown',point(2,230,360));assert.deepEqual(stick.read(),zero);
  assert.equal(elements.base.style.left,'220px');assert.equal(elements.base.style.top,'340px');
  elements.surface.emit('pointermove',point(2,230,200));near(stick.read().y,-1);
  elements.surface.emit('pointerdown',point(3,100,100));elements.surface.emit('pointermove',point(3,300,600));elements.surface.emit('pointerup',point(3,300,600));
  near(stick.read().y,-1);assert.ok(elements.surface.hasPointerCapture(2));
  elements.surface.emit('pointerup',point(2,230,200));assert.deepEqual(stick.read(),zero);assert.ok(!elements.zone.classes.has('engaged'));
  elements.surface.emit('pointerdown',point(4,60,700));assert.equal(elements.base.style.left,'50px');assert.equal(elements.base.style.top,'680px');assert.deepEqual(stick.read(),zero);
  stick.dispose();
});

test('cancellation, lost capture, pause, mode changes, resize cleanup and disposal stop the stick', () => {
  for(const cleanup of ['pointercancel','lostpointercapture','pause','mode','clear','dispose']) {
    const elements=fixture(),stick=createJoystick(elements);stick.setMode('floating');
    elements.surface.emit('pointerdown',point(1,150,350));elements.surface.emit('pointermove',point(1,250,350));near(stick.read().x,1);
    if(cleanup==='pause') stick.setEnabled(false);
    else if(cleanup==='mode') stick.setMode('fixed');
    else if(cleanup==='clear'||cleanup==='dispose') stick[cleanup]();
    else elements.surface.emit(cleanup,point(1,250,350));
    assert.deepEqual(stick.read(),zero);assert.equal(elements.surface.hasPointerCapture(1),false);assert.ok(!elements.zone.classes.has('engaged'));
    elements.surface.emit('pointermove',point(1,400,350));assert.deepEqual(stick.read(),zero);
    if(['pause','dispose','mode'].includes(cleanup)) {elements.surface.emit('pointerdown',point(2,100,100));assert.deepEqual(stick.read(),zero);}
    stick.dispose();
  }
});

test('control selection isolates each touch source while retaining keyboard movement in every mode', () => {
  const keyboardTarget=new FakeTarget(),up=new FakeButton('up'),pad={ querySelectorAll:()=>[up] },joystick=fixture();
  const input=createInput({keyboardTarget,pad,joystick,touchMode:'arrows'});
  up.emit('pointerdown',point(1,0,0));assert.equal(input.read().y,-1);
  input.setTouchMode('fixed');assert.deepEqual(input.read(),zero);assert.ok(pad.hidden);assert.ok(!up.hasPointerCapture(1));
  up.emit('pointerdown',point(2,0,0));assert.deepEqual(input.read(),zero);
  joystick.zone.emit('pointerdown',point(3,152,498));keyboardTarget.emit('keydown',{code:'KeyW'});
  near(Math.hypot(input.read().x,input.read().y),1);assert.ok(input.read().x>0&&input.read().y<0);
  for(const mode of ['arrows','fixed','floating']) {
    input.setTouchMode(mode);input.clear();keyboardTarget.emit('keydown',{code:'KeyD'});assert.deepEqual(input.read(),{x:1,y:0});
  }
  input.setEnabled(false);keyboardTarget.emit('keydown',{code:'KeyW'});assert.deepEqual(input.read(),zero);
  input.setEnabled(true);assert.deepEqual(input.read(),zero);
  for(const code of ['Space','ShiftLeft','KeyE']) keyboardTarget.emit('keydown',{code});assert.deepEqual(input.read(),zero);
  assert.throws(()=>input.setTouchMode('invalid'),TypeError);input.dispose();
});
