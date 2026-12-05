import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyProgress, journeyIndex, clipProgress, layerTransform, inquiryURL, advanceJourney, journeySample, incomingChoreography, characterProgress, mixHex, rulerProgress, TRANSITION_HALF, OUTGOING_SHARE } from '../src/components/day5/journey-motion.ts';
test('scroll maps continuously and reversibly, clamped at both ends', () => {
  assert.equal(journeyProgress(100, 6000,1000),0); assert.equal(journeyProgress(-5000,6000,1000),1);
  for (const p of [0,.1,.4,.99,1,.5,.01,0]) assert.equal(journeyProgress(-p*5000,6000,1000),p);
});
test('every clip maps to its stable interval in either direction', () => {
  for (const i of [0,1,2,3,4,3,2,1,0]) assert.equal(journeyIndex(clipProgress(i,5),5),i);
  assert.equal(journeyIndex(1,5),4); assert.equal(journeyIndex(-1,5),0);
});
const near = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);
const at = (edge, direction, q) => (edge - TRANSITION_HALF + 2 * TRANSITION_HALF * (direction === 1 ? q : 1 - q)) / 5;
const enter = (edge, direction, q) => journeySample(at(edge, direction, OUTGOING_SHARE + q * (1 - OUTGOING_SHARE)), 5, direction).pose;
test('fixed directions and scale/opacity use one non-overlapping handover in both directions', () => {
  for (let edge = 1; edge < 5; edge++) for (const direction of [1, -1]) {
    const start = journeySample(at(edge, direction, .00001), 5, direction).pose;
    const exit = journeySample(at(edge, direction, OUTGOING_SHARE - .00001), 5, direction).pose;
    assert.equal(exit.slot, direction === 1 ? edge - 1 : edge);
    assert.ok(exit.photoY < start.photoY && exit.videoX > start.videoX);
    near(exit.mediaScale,.8,1e-6); near(exit.mediaOpacity,0,1e-6);
    const first = enter(edge, direction, .00001), mid = enter(edge, direction, .4), end = enter(edge, direction, .8);
    assert.equal(first.slot, direction === 1 ? edge : edge - 1);
    assert.ok(first.photoY > 111 && first.videoX > 111);
    near(first.mediaScale,.8,1e-6); near(first.mediaOpacity,0,1e-6);
    assert.ok(mid.photoY > 0 && mid.photoY < first.photoY && mid.videoX < first.videoX);
    near(mid.mediaScale,.9); near(mid.mediaOpacity,.5);
    near(end.photoY,0); near(end.videoX,0); near(end.mediaScale,1); near(end.mediaOpacity,1);
    assert.match(layerTransform('photo',mid),/translate3d\(0,[\d.]+%,0\) scale/);
    assert.match(layerTransform('video',mid),/translate3d\([\d.]+%,0,0\) scale/);
  }
});
test('exact relative choreography and character stagger share incoming progress', () => {
  near(incomingChoreography(.8).media,1); near(incomingChoreography(.8).heading,.8);
  near(incomingChoreography(.64).media,.8); near(incomingChoreography(.64).title,0);
  near(incomingChoreography(.832).title,.8); near(incomingChoreography(.832).description,0);
  assert.ok(incomingChoreography(.833).description > 0);
  for (const p of [0,.2,.5,.8,1]) {
    for (let i=1;i<11;i++) assert.ok(characterProgress(p,i-1,11)>=characterProgress(p,i,11));
  }
  near(characterProgress(0,0,11),0); near(characterProgress(1,10,11),1);
});
test('motion stays frozen at intermediate progress, retargets reversals and drops obsolete transitions', () => {
  let state = advanceJourney(null,.1,5);
  state = advanceJourney(state,.206,5);
  assert.equal(state.pose.stable,false);
  assert.deepEqual(advanceJourney(state,.206,5),state);
  const reversed = advanceJourney(state,.20599,5);
  assert.equal(reversed.direction,-1);
  assert.equal(reversed.pose.slot,state.pose.slot);
  near(reversed.pose.mediaOpacity,state.pose.mediaOpacity,1e-4);
  near(reversed.pose.photoY,state.pose.photoY,.005);
  assert.deepEqual(advanceJourney(reversed,.20599,5),reversed);
  const returned = advanceJourney(reversed,.1,5);
  assert.equal(returned.pose.slot,0); assert.equal(returned.pose.stable,true);
  const skipped = advanceJourney(returned,.7,5);
  assert.equal(skipped.pose.slot,3); assert.equal(skipped.pose.stable,true); assert.equal(skipped.bridge,undefined);
});
test('all clip centres remain stable; reduced motion has no media displacement', () => {
  for (let i=0;i<5;i++) for (const direction of [1,-1]) {
    const stable = journeySample(clipProgress(i,5),5,direction);
    assert.equal(stable.pose.slot,i); assert.equal(stable.pose.stable,true);
  }
  for (let i=0;i<=100;i++) {
    const s=journeySample(i/100,5,-1,true);
    assert.equal(s.pose.stable,true); near(s.pose.mediaScale,1); near(s.pose.mediaOpacity,1); near(s.pose.photoY,0);
  }
});
test('ruler excludes labels, supports fractional seeking and bounds; palette interpolation is reversible', () => {
  near(rulerProgress(200,100,400),.25); near(rulerProgress(388,100,400),.72);
  near(rulerProgress(90,100,400),0); near(rulerProgress(700,100,400),1);
  assert.equal(mixHex('#e5d9f3','#f1d7dc',0),'#e5d9f3'); assert.equal(mixHex('#e5d9f3','#f1d7dc',1),'#f1d7dc');
  for (const p of [.16,.2,.23,.38,.42,.79]) {
    const a=journeySample(p,5,1), b=journeySample(p,5,-1);
    near(a.paletteMix,b.paletteMix); assert.equal(a.lower,b.lower); assert.equal(a.upper,b.upper);
  }
});
test('email draft encodes visitor detail without submission', () => {
  const result = new URL(inquiryURL('review@example.com','visitor+test@example.com'));
  assert.equal(result.protocol,'mailto:'); assert.equal(result.searchParams.get('subject'),'Video editing project inquiry');
  assert.match(result.searchParams.get('body'),/visitor\+test@example\.com/);
});
