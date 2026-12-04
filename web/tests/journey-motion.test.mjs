import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyProgress, journeyIndex, clipProgress, layerTransform, inquiryURL } from '../src/components/day5/journey-motion.ts';
test('scroll maps continuously and reversibly, clamped at both ends', () => {
  assert.equal(journeyProgress(100, 6000,1000),0); assert.equal(journeyProgress(-5000,6000,1000),1);
  for (const p of [0,.1,.4,.99,1,.5,.01,0]) assert.equal(journeyProgress(-p*5000,6000,1000),p);
});
test('every clip maps to its stable interval in either direction', () => {
  for (const i of [0,1,2,3,4,3,2,1,0]) assert.equal(journeyIndex(clipProgress(i,5),5),i);
  assert.equal(journeyIndex(1,5),4); assert.equal(journeyIndex(-1,5),0);
});
test('fixed directions: photos enter below, exit above; videos use right edge twice', () => {
  assert.equal(layerTransform('photo','enter'),'translate3d(0,112%,0)'); assert.equal(layerTransform('photo','exit'),'translate3d(0,-112%,0)');
  assert.equal(layerTransform('video','enter'),layerTransform('video','exit')); assert.equal(layerTransform('video','enter'),'translate3d(112%,0,0)');
});
test('email draft encodes visitor detail without submission', () => {
  const result = new URL(inquiryURL('review@example.com','visitor+test@example.com'));
  assert.equal(result.protocol,'mailto:'); assert.equal(result.searchParams.get('subject'),'Video editing project inquiry');
  assert.match(result.searchParams.get('body'),/visitor\+test@example\.com/);
});
