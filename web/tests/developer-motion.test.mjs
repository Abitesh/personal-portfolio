import test from 'node:test';
import assert from 'node:assert/strict';
import {circlePose, damp, dockInfluence, dockTransform, gardenCue, gardenDuration, gardenSample, hachimanPosition, lanternPositions, oikawaPosition, ringLayout, sceneSample, technicalSample, timeline} from '../src/components/developer/developer-motion.ts';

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

test('outward ring has one radius, equal spacing and safe bounds at 135%', () => {
  for (const [width,height] of [[1440,900],[1320,760],[768,1024],[390,664],[360,640]]) {
    const layout = ringLayout(width,height,10);
    assert.equal(layout.compact,false);
    for (let index=0;index<10;index++) {
      const rest = dockTransform(layout,index,0), expanded = dockTransform(layout,index,.35);
      assert.ok(Math.abs(Math.hypot(rest.x,rest.y)-layout.radius)<1e-9);
      assert.equal(expanded.rotation,index*36);
      assert.ok(Math.hypot(expanded.x,expanded.y)>layout.radius);
      const {dx,dy} = layout.cards[index];
      for (const side of [-1,1]) {
        const halfWidth = side * layout.cardWidth * 1.35 / 2;
        const growth = layout.cardWidth * 1.49 * .85;
        assert.ok(Math.abs(expanded.x+dx*growth-dy*halfWidth)<width/2);
        assert.ok(Math.abs(expanded.y+dy*growth+dx*halfWidth)<height/2);
      }
    }
  }
  assert.equal(ringLayout(295,640,10).compact,true);
  assert.equal(ringLayout(840,390,10).compact,true);
});

test('Dock targets wrap exactly and interpolate continuously between cards', () => {
  const layout = ringLayout(1320,760,10);
  const round = value => Number(value.toFixed(6));
  const scales = point => layout.cards.map((_,index) => round(1+dockInfluence(layout,index,point)));
  assert.deepEqual(scales(layout.cards[0]),[1.35,1.15,1.05,1,1,1,1,1,1.05,1.15]);
  assert.deepEqual(scales(layout.cards[9]),[1.15,1.05,1,1,1,1,1,1.05,1.15,1.35]);
  const radius = layout.radius;
  const pointer = turns => ({x:radius*Math.sin(turns*layout.step),y:-radius*Math.cos(turns*layout.step)});
  assert.deepEqual(scales(pointer(.5)).slice(0,3),[1.25,1.25,1.10]);
  for(let i=1;i<=100;i++) {
    assert.ok(scales(pointer(i/100))[0]<=scales(pointer((i-1)/100))[0]);
  }
  assert.ok(scales({x:0,y:0}).every(scale=>scale===1));
  assert.ok(scales(null).every(scale=>scale===1));
  assert.ok(damp(0,1,16,105)>0 && damp(0,1,16,105)<1);
});

test('curved cover, clockwise scale reveal, central copy and hold reverse from the same travel', () => {
  const get = n => technicalSample(n,10);
  assert.equal(get(timeline.interiorHold).cover,0);
  assert.equal(get(timeline.interiorHold).curve,0);
  const mid = get((timeline.interiorHold+timeline.technical)/2);
  assert.equal(mid.cover,.5);
  assert.equal(mid.curve,7.5);
  assert.equal(get(timeline.technical).cover,1);
  assert.equal(get(timeline.technical).curve,0);
  assert.ok(get(timeline.technical).cards.every(value=>value===0));
  const early = get(timeline.technical+5);
  assert.ok(early.cards[0]>0 && early.cards[1]===0);
  const wave = get(timeline.technical+60);
  assert.ok(wave.cards[0]>wave.cards[5] && wave.cards[9]===0 && wave.title===0);
  assert.ok(get(timeline.galleryRing).cards.every(value=>value===1));
  assert.ok(get(timeline.galleryRing).label>0 && get(timeline.galleryRing).description===0);
  assert.equal(get(timeline.galleryReady-5).ready,false);
  assert.deepEqual(get(timeline.galleryReady),get(timeline.end));
  const distances = [1230,1282,1340,1385,1450,1500,1640];
  assert.deepEqual([...distances].reverse().map(get), distances.map(get).reverse());
});
