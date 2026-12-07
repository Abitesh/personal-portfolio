import test from 'node:test';
import assert from 'node:assert/strict';
import {circlePose, damp, dockInfluence, dockTransform, gardenCue, gardenDuration, gardenSample, hachimanPosition, lanternPositions, oikawaPosition, ringLayout, sceneSample, timeline} from '../src/components/developer/developer-motion.ts';

test('garden cues use exact linear completion percentages', () => {
  const dependencies = [
    ['background', .70, 'house'], ['house', .50, 'left'],
    ['left', .20, 'right'], ['left', .20, 'bushes'],
    ['bushes', .30, 'stones'], ['stones', .90, 'oikawa'],
  ];
  for (const [parent, fraction, child] of dependencies) {
    const time = gardenCue[child].start;
    const state = gardenSample(time);
    assert.ok(Math.abs(state[parent] - fraction) < 1e-12);
    assert.equal(state[child], 0);
    assert.ok(gardenSample(time + .01)[child] > 0);
  }
  assert.ok(Object.values(gardenSample(gardenDuration)).every(value => value === 1));
  assert.ok(gardenDuration >= 2500 && gardenDuration <= 4000);
});

test('one bounded reversible path opens each door before crossing its plane', () => {
  const poses = Array.from({length:timeline.end + 1}, (_, d) => sceneSample(d));
  let previous = poses[0];
  poses.forEach(pose => {
    for (const key of ['gate','pass','garden','approach','door','inside','hachiman','push','technical']) {
      assert.ok(pose[key] >= 0 && pose[key] <= 1);
    }
    assert.ok(pose.z >= previous.z);
    if (pose.z >= 0) assert.equal(pose.gate, 1);
    if (pose.z >= 22) assert.equal(pose.door, 1);
    previous = pose;
  });
  assert.deepEqual([...poses].reverse(), poses.map((_, i) => sceneSample(timeline.end-i)));
  assert.equal(sceneSample(timeline.projectsEnter).z, sceneSample(timeline.projectsGone).z);
  assert.equal(sceneSample(timeline.push).z, sceneSample(timeline.technical).z);
  assert.equal(sceneSample(timeline.interiorHold).technical, 0);
});

test('all six circles share a viewing hold and retreat without changing opacity', () => {
  for (let i = 0; i < 6; i++) {
    const hold = timeline.projects + 20;
    const resting = circlePose(i, hold, 0), retreating = circlePose(i, hold, 1);
    assert.equal(circlePose(i, timeline.garden, 0).opacity, 0);
    assert.equal(circlePose(i, timeline.projectsGone, 0).opacity, 0);
    assert.ok(resting.enabled);
    assert.equal(retreating.scale, .8);
    assert.equal(retreating.opacity, resting.opacity);
    assert.equal(retreating.retreatX, i % 2 ? 100 : -100);
  }
});

test('camera approaches Oikawa on axis before the six-project exhibition', () => {
  const opening = sceneSample(timeline.garden);
  const near = sceneSample(timeline.gardenNear);
  assert.ok(Math.abs(opening.x - oikawaPosition.x) < .001);
  assert.equal(near.x,opening.x);
  assert.ok(near.z > opening.z+1.5 && near.z < oikawaPosition.z);
  assert.ok(oikawaPosition.z >= 8.5);
  for (let d=timeline.garden;d<=timeline.gardenNear;d++) {
    for(let i=0;i<6;i++) assert.equal(circlePose(i,d,0).opacity,0);
  }
  assert.equal(sceneSample(timeline.projectsEnter).z,near.z);
  for (let d=timeline.projectsGone; d<timeline.house; d+=.5) {
    const pose = sceneSample(d);
    if (Math.abs(pose.z-oikawaPosition.z)<.6) assert.ok(pose.x < oikawaPosition.x - .8);
  }
});

test('Hachiman is 125% of the preceding neutral projection without scaling the cutout', () => {
  const height = (character, eye, fov) => character.height /
    (2 * Math.tan(fov * Math.PI / 360) * (character.z - eye.z));
  const room = sceneSample(timeline.interior);
  const preceding = {...hachimanPosition,z:28.14};
  for (const fov of [49,51]) {
    assert.ok(Math.abs(height(hachimanPosition,room,fov)/height(preceding,room,fov)-1.25)<1e-9);
    assert.equal(hachimanPosition.height,1.87);
    assert.ok(Math.abs(hachimanPosition.x-room.x)<.001);
  }
});

test('garden has exactly one grounded lantern on each side of the path', () => {
  assert.equal(lanternPositions.length,2);
  assert.ok(lanternPositions[0].x < -1 && lanternPositions[1].x > 1);
  assert.ok(lanternPositions.every(lantern => lantern.z > oikawaPosition.z));
});

test('radial Dock decays to neighbors, expands outward, keeps rest rotation and fits narrow screens', () => {
  for (const [width,height] of [[1320,760],[390,664],[320,568]]) {
    const layout = ringLayout(width,height,10);
    const point = layout.cards[1];
    const scale = i => dockTransform(layout,i,dockInfluence(layout,i,point)).scale;
    assert.equal(scale(1),1.42);
    assert.ok(scale(0) > 1.12 && scale(0) < 1.20);
    assert.ok(scale(3) > 1.03 && scale(3) < 1.08);
    assert.ok(scale(6) < 1.001);
    for (let i=0;i<layout.cards.length;i++) {
      const rest = dockTransform(layout,i,0), expanded = dockTransform(layout,i,1);
      assert.equal(rest.rotation,expanded.rotation);
      assert.ok(Math.abs(rest.rotation)<=25);
      assert.ok(Math.hypot(expanded.x,expanded.y)>Math.hypot(rest.x,rest.y));
      assert.ok(Math.abs(expanded.x)+layout.cardWidth*.99<width/2);
    }
  }
  assert.ok(damp(0, 1, 16) > 0 && damp(0, 1, 16) < 1);
});
