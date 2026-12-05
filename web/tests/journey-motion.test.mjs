import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyProgress, journeyIndex, clipProgress, layerTransform, inquiryURL, advanceJourney, characterProgress, mixHex, rulerProgress, manualClip, beginGesture, retargetGesture, boundedGesturePosition, gestureFraction, settlePosition, SCROLL_TRAVEL_FACTOR, SETTLE_MS, EXIT_MS, PHOTO_MS, HEADING_MS, VIDEO_MS, TITLE_MS, DESCRIPTION_MS } from '../src/components/day5/journey-motion.ts';
const near = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);
const start = (slot = 0) => advanceJourney(null, slot, 5, 0);
function tick(state, target, now, fraction = null) { return advanceJourney(state, target, 5, now, fraction); }
function finish(state, target, from = 0) {
  for (let t = from + 16; t <= from + 3200; t += 16) state = tick(state, target, t);
  assert.equal(state.phase, 'rest'); assert.equal(state.pose.slot, target);
  return state;
}
test('scroll maps continuously and reversibly over the reduced geometry', () => {
  assert.equal(SCROLL_TRAVEL_FACTOR, .6);
  const height = 1000, travel = 5 * height * SCROLL_TRAVEL_FACTOR;
  assert.equal(travel, 3000);
  for (const p of [0,.1,.4,.99,1,.5,.01,0]) near(journeyProgress(-p*travel,height+travel,height),p);
  assert.equal(journeyProgress(100,4000,1000),0); assert.equal(journeyProgress(-9000,4000,1000),1);
});
test('manual fractions preserve clip selection and boundary jitter reconciles on release', () => {
  for (const [p,i] of [[.273,1],[.473,2],[.827,4]]) assert.equal(manualClip(p,0,5,true),i);
  assert.equal(manualClip(.4005,1,5),1); assert.equal(manualClip(.4005,1,5,true),2);
  assert.equal(manualClip(.398,2,5),1); assert.equal(manualClip(.3995,2,5),2);
  for (let i=0;i<5;i++) assert.equal(journeyIndex(clipProgress(i,5),5),i);
});
test('ordinary gesture targets the adjacent edit in its actual direction, not the nearest centre', () => {
  const forward = beginGesture(1,.3,1,5,0), backward = beginGesture(3,.7,-1,5,0);
  assert.equal(forward.target,2); assert.equal(backward.target,2);
  near(forward.goal,.5); near(backward.goal,.5);
  near(boundedGesturePosition(forward,.95),.5); near(boundedGesturePosition(backward,.05),.5);
  near(gestureFraction(forward,.35),.25); near(gestureFraction(backward,.65),.25);
  near(settlePosition(.32,forward.goal,0),.32); near(settlePosition(.32,forward.goal,SETTLE_MS),.5);
  assert.equal(beginGesture(0,.1,-1,5,0),null); assert.equal(beginGesture(4,.9,1,5,0),null);
});
test('one gesture retains its target through repeated input; reversal retargets from the current position', () => {
  let g=beginGesture(1,.3,1,5,0);
  for(let t=10;t<200;t+=10) {g=retargetGesture(g,.34,1,5,t);assert.equal(g.target,2);}
  g=retargetGesture(g,.38,-1,5,210); assert.equal(g.target,1); near(g.start,.38); near(g.goal,.3);
  g=retargetGesture(g,.35,1,5,230); assert.equal(g.target,2); near(g.start,.35);
});
test('direct nonadjacent selection exits down to .7 and video right to .8 before entering only destination', () => {
  for(const [from,to] of [[0,2],[0,4],[4,1],[3,0]]) {
    let s=tick(start(from),to,10);
    assert.equal(s.pose.slot,from);assert.equal(s.phase,'exit');
    s=tick(s,to,10+EXIT_MS-1);
    assert.equal(s.pose.slot,from);assert.ok(s.pose.photoY>111);assert.ok(s.pose.videoX>111);
    near(s.pose.photoScale,.7,.003);near(s.pose.videoScale,.8,.001);assert.ok(s.pose.photoOpacity<.01);
    s=tick(s,to,10+EXIT_MS);assert.equal(s.phase,'enter');assert.equal(s.pose.slot,to);
    near(s.pose.photoY,112);near(s.pose.videoX,112);near(s.pose.photoScale,.8);near(s.pose.videoScale,.8);near(s.pose.photoOpacity,0);near(s.pose.videoOpacity,0);
    assert.match(layerTransform('photo',s.pose),/translate3d\(0,112%,0\) scale\(0.8\)/);
    assert.match(layerTransform('video',s.pose),/translate3d\(112%,0,0\) scale\(0.8\)/);
    s=finish(s,to,10+EXIT_MS);near(s.pose.photoScale,1);near(s.pose.videoScale,1);near(s.pose.photoOpacity,1);near(s.pose.videoOpacity,1);
    assert.equal(s.serial,2);
  }
});
test('native video follows travel while photo and heading finish independently; video completes after settling', () => {
  let s=tick(start(),1,10,.1);
  s=tick(s,1,150,.12); const video = s.pose.videoX, photo = s.pose.photoY;
  s=tick(s,1,250,.12); near(s.pose.videoX,video); assert.ok(s.pose.photoY>photo);
  // Even very slow native scrolling cannot postpone the photo entrance.
  s=tick(s,1,300,.12); assert.equal(s.photo.phase,'enter');assert.equal(s.pose.photoSlot,1);assert.equal(s.pose.slot,0);
  s=tick(s,1,1150,.12); assert.equal(s.photo.phase,'rest');near(s.pose.photoOpacity,1);near(s.pose.headingProgress,1);near(s.pose.videoX,video);
  s=tick(s,1,1500,1);assert.equal(s.video.phase,'enter');
  s=finish(s,1,1500); assert.equal(s.pose.headingProgress,1);assert.equal(s.pose.descriptionProgress,1);
});
test('photo completion and title-description timing use independent exact 80% relationships', () => {
  let s=tick(start(),1,0);s=tick(s,1,EXIT_MS); const entered=EXIT_MS;
  s=tick(s,1,entered+.8*VIDEO_MS);assert.equal(s.titleSince,entered+.8*VIDEO_MS);near(s.pose.titleProgress,0);
  s=tick(s,1,entered+PHOTO_MS);near(s.pose.photoScale,1);near(s.pose.photoOpacity,1);near(s.pose.headingProgress,.8);
  assert.equal(PHOTO_MS/HEADING_MS,.8);
  s=tick(s,1,entered+.8*VIDEO_MS+.8*TITLE_MS);near(s.pose.titleProgress,.8);near(s.pose.descriptionProgress,0);
  s=tick(s,1,entered+.8*VIDEO_MS+.8*TITLE_MS+DESCRIPTION_MS);assert.equal(s.phase,'rest');
  for(const p of [0,.2,.5,.8,1])for(let i=1;i<11;i++)assert.ok(characterProgress(p,i-1,11)>=characterProgress(p,i,11));
});
test('interrupted exit changes only its destination and reversal preserves visible pose', () => {
  let s=tick(start(),2,10);s=tick(s,2,110);
  const before=s.pose;const serial=s.serial;
  s=tick(s,4,110);assert.equal(s.pose.slot,0);assert.equal(s.serial,serial+1);near(s.pose.photoOpacity,before.photoOpacity);near(s.pose.videoX,before.videoX);
  s=tick(s,0,110);assert.equal(s.phase,'enter');near(s.pose.photoY,before.photoY);near(s.pose.videoOpacity,before.videoOpacity);
  s=finish(s,0,110);assert.equal(s.pose.headingProgress,1);
});
test('interruption during entrance preserves pose and mixed palette, latest target wins', () => {
  let s=tick(start(),2,0);s=tick(s,2,EXIT_MS);s=tick(s,2,EXIT_MS+220);
  const pose=s.pose,palette=s.palette.slice();s=tick(s,4,EXIT_MS+220);
  assert.equal(s.pose.slot,2);near(s.pose.photoY,pose.photoY);near(s.pose.videoScale,pose.videoScale);assert.deepEqual(s.palette,palette);
  s=finish(s,4,EXIT_MS+220);assert.deepEqual(s.palette,[0,0,0,0,1]);
  assert.equal(tick(s,4,5000),s);
});
test('same clip does not replay; reduced motion is immediately stable', () => {
  const s=start(2);assert.equal(tick(s,2,500),s);
  const reduced=advanceJourney(s,4,5,1000,null,true);assert.equal(reduced.phase,'rest');near(reduced.pose.photoY,0);near(reduced.pose.videoScale,1);
});
test('ruler excludes labels, fractional values and palette interpolation remain bounded', () => {
  near(rulerProgress(200,100,400),.25);near(rulerProgress(388,100,400),.72);near(rulerProgress(90,100,400),0);near(rulerProgress(700,100,400),1);
  assert.equal(mixHex('#e5d9f3','#f1d7dc',0),'#e5d9f3');assert.equal(mixHex('#e5d9f3','#f1d7dc',1),'#f1d7dc');
});
test('email draft encodes visitor detail without submission', () => {
  const result = new URL(inquiryURL('review@example.com','visitor+test@example.com'));
  assert.equal(result.protocol,'mailto:'); assert.equal(result.searchParams.get('subject'),'Video editing project inquiry');
  assert.match(result.searchParams.get('body'),/visitor\+test@example\.com/);
});
