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

test('city preview building envelopes keep the sampled camera path clear', async () => {
  const { blocks, treePositions, seeded } = await import('../src/experience/city-layout.ts');
  assert.equal(blocks.length, 20);
  assert.equal(treePositions.length, 16);
  assert.equal(seeded(27, 2), seeded(27, 2));
  for (let i=0;i<=700;i++) {
    const [x,y,z]=cameraAt(i/1000).position;
    for (const b of blocks) {
      assert.ok(!(Math.abs(x-b.x)<b.width/2+.12 && Math.abs(z-b.z)<b.depth/2+.12 && y<b.height+.12 && y>0));
    }
  }
});

test('mind states overlap, reverse and retain the brain in the hub', async () => {
  const { mindFrame, mindTiming, spiral } = await import('../src/experience/cinematic.ts');
  const portrait = mindFrame(.63);
  assert.equal(portrait.title, 1);
  assert.equal(portrait.face, 0);
  assert.equal(portrait.brain, 0);
  const overlap = mindFrame(.733);
  for (const value of [overlap.face, overlap.hair, overlap.brain, overlap.neural, overlap.body, overlap.exterior]) {
    assert.ok(value > 0 && value < 1);
  }
  assert.equal(overlap.brainScale, 1);
  function atFace(amount) {
    let low = mindTiming.formationStart;
    let high = mindTiming.faceComplete;
    for (let i = 0; i < 42; i++) {
      const mid = (low + high) / 2;
      if (mindFrame(mid).face < amount) low = mid;
      else high = mid;
    }
    return mindFrame(high, mindTiming.anatomicalBrainScale);
  }
  const onset = atFace(.25);
  assert.ok(onset.neural < 1e-10);
  assert.equal(onset.brain, 0);
  assert.ok(atFace(.30).neural > 0);
  const outerStart = atFace(.25 + .75 * .60);
  assert.ok(Math.abs(outerStart.neural - .60) < 1e-10);
  assert.ok(outerStart.brain < 1e-10);
  assert.ok(atFace(.75).brain > 0);
  const outerThird = atFace(.25 + .75 * .90);
  assert.ok(Math.abs(outerThird.neural - .90) < 1e-10);
  assert.ok(Math.abs(outerThird.brain - .30) < 1e-10);
  assert.ok(Math.abs(outerThird.brainScale * .151 - .222) < 1e-10);
  const faceGone = mindFrame(mindTiming.faceComplete);
  assert.equal(faceGone.face, 1);
  assert.equal(faceGone.hair, 1);
  assert.equal(faceGone.brain, .75);
  assert.equal(faceGone.brainScale, 1);
  assert.equal(mindTiming.hubBrainScale, 12.4 * 1.10);

  const formed = mindFrame(.773);
  assert.equal(formed.brain, 1);
  assert.equal(formed.exterior, 1);
  assert.equal(formed.sky, 1);
  assert.equal(mindFrame(.82).brain, 1);
  const hub = mindFrame(1);
  assert.equal(hub.brain, 1);
  assert.equal(hub.ribbon, 1);
  assert.equal(hub.brainScale, mindTiming.hubBrainScale);
  assert.ok(.10 * hub.brainScale < spiral.radius - spiral.width / 2);
  const phases = Array.from({ length: 101 }, (_, index) => .65 + .35 * index / 100);
  const sample = progress => mindFrame(progress, mindTiming.anatomicalBrainScale);
  const forward = phases.map(sample);
  assert.deepEqual(phases.reverse().map(sample), forward.reverse());
});
