import test from 'node:test';
import assert from 'node:assert/strict';
import {circlePose, damp, gardenCue, gardenDuration, gardenSample, hachimanPosition, oikawaPosition, ringPose, sceneSample, timeline} from '../src/components/developer/developer-motion.ts';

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

test('Oikawa is centered during the garden hold and the camera clears his left side', () => {
  const opening = sceneSample(timeline.garden);
  assert.ok(Math.abs(opening.x - oikawaPosition.x) < .001);
  const apparentSizeRatio = (10.35 - opening.z) / (oikawaPosition.z - opening.z);
  assert.ok(apparentSizeRatio >= 1.7 && apparentSizeRatio <= 2);
  for (let d=timeline.projectsGone; d<timeline.house; d+=.5) {
    const pose = sceneSample(d);
    if (Math.abs(pose.z-oikawaPosition.z)<.6) assert.ok(pose.x < oikawaPosition.x - .8);
  }
});

test('both characters occupy roughly half the neutral shot without model scaling', () => {
  const height = (character, eye, fov) => character.height /
    (2 * Math.tan(fov * Math.PI / 360) * (character.z - eye.z));
  const garden = sceneSample(timeline.garden);
  const room = sceneSample(timeline.interior);
  for (const fov of [49,51]) {
    for (const [character, camera] of [[oikawaPosition,garden],[hachimanPosition,room]]) {
      const fraction = height(character,camera,fov);
      assert.ok(fraction >= .45 && fraction <= .55);
      assert.ok(Math.abs(character.x-camera.x) < .001);
    }
    assert.ok(height(hachimanPosition,sceneSample(timeline.push),fov)/height(hachimanPosition,room,fov) < 1.17);
  }
});

test('ring is bounded and damping converges without overshoot', () => {
  for (let i = 0; i < 10; i++) {
    const pose = ringPose(i, 10, 0, 1280, 720);
    assert.ok(Math.abs(pose.x) <= 1280 * .38);
    assert.ok(Math.abs(pose.y) <= 720 * .34);
    assert.ok(pose.scale >= .78 && pose.scale <= 1);
  }
  assert.ok(damp(0, 1, 16) > 0 && damp(0, 1, 16) < 1);
});
