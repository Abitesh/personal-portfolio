import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraAt, clamp, shotAt, shots, showPortrait } from '../src/experience/timeline.ts';

test('progress remains finite and bounded', () => {
  assert.equal(clamp(-1),0); assert.equal(clamp(2),1); assert.equal(clamp(NaN),0);
});
test('shot boundaries follow the approved order', () => {
  shots.forEach((shot,i)=>assert.equal(shotAt(shot.start),i));
  assert.equal(shotAt(1),shots.length-1);
});
test('portrait appears only in portrait/side-profile window', () => {
  assert.equal(showPortrait(.579),false); assert.equal(showPortrait(.58),true);
  assert.equal(showPortrait(.69),true); assert.equal(showPortrait(.70),false);
});
test('camera track stays finite, deterministic and reversible', () => {
  const frames=Array.from({length:1001},(_,i)=>cameraAt(i/1000));
  for(let i=1000;i>=0;i--) {
    const frame=cameraAt(i/1000); assert.deepEqual(frame,frames[i]);
    assert.ok([...frame.position,...frame.target].every(Number.isFinite));
    if(i>0) assert.ok(Math.hypot(...frame.position.map((x,j)=>x-frames[i-1].position[j]))<.5);
  }
});
