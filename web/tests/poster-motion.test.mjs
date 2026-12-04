import test from 'node:test';
import assert from 'node:assert/strict';
import { damp, limit, posterPose, resist, settlePoster, travelIndex, releaseVelocity, settlePosition, posterSpacing } from '../src/components/worlds/poster-motion.ts';

test('fractional layout is finite and continuous across every poster', () => {
  for (let p = -.31; p <= 4.31; p += .01) {
    for (let i = 0; i < 5; i++) {
      const a = posterPose(i, p, 400, 300, 125, -80, true);
      const b = posterPose(i, p + .001, 400, 300, 125, -80, true);
      for (const key of Object.keys(a)) {
        assert.ok(Number.isFinite(a[key]));
        assert.ok(Math.abs(a[key] - b[key]) < 1);
      }
    }
  }
});
test('central card is largest, nearest and front facing at rest', () => {
  const a = posterPose(2, 2, 400, 300, 0, 0, false);
  assert.equal(a.scale, 1); assert.equal(a.z, 0); assert.equal(a.x, 0); assert.equal(a.ry, 0);
  for (const i of [0, 1, 3, 4]) {
    const b = posterPose(i, 2, 400, 300, 0, 0, false);
    assert.ok(b.scale < a.scale && b.z < a.z);
  }
});
test('hover response differs per artwork and follows local cursor position', () => {
  const deltas = [0, 1, 2, 3, 4].map(i => {
    const a = posterPose(i, 2, 400, 300, 170, -90, true);
    const b = posterPose(i, 2, 400, 300, 0, 0, false);
    return [a.x - b.x, a.ry - b.ry, a.z - b.z];
  });
  assert.equal(new Set(deltas.map(JSON.stringify)).size, 5);
  assert.ok(deltas[1][0] > 0 && deltas[3][0] < 0);
});
test('drag boundary resistance does not wrap and momentum can cross multiple slots', () => {
  for (const x of [-100, -4, -.1]) assert.ok(resist(x, 4) < 0 && resist(x, 4) >= -.32);
  for (const x of [4.1, 8, 100]) assert.ok(resist(x, 4) > 4 && resist(x, 4) <= 4.32);
  assert.equal(resist(2.7, 4), 2.7);
  assert.equal(settlePoster(1.4, 7, 4), 3);
  assert.equal(settlePoster(3.1, -7, 4), 2);
  assert.equal(settlePoster(2.7, 0, 4), 3);
  assert.equal(settlePoster(4.3, 7, 4), 4);
  assert.equal(settlePoster(-.3, -7, 4), 0);
  assert.equal(limit(7, 0, 4), 4);
});
test('damping is time independent, monotonic and reversible', () => {
  assert.ok(Math.abs(damp(damp(0, 4, 13, .1), 4, 13, .1) - damp(0, 4, 13, .2)) < 1e-12);
  const p = damp(0, 4, 13, .1);
  assert.ok(p > 0 && p < 4);
  assert.ok(damp(p, 0, 13, .1) < p);
});

test('solid travel colour uses the right interval in both directions', () => {
  for (let i = 0; i < 4; i++) {
    for (const offset of [.001, .25, .5, .75, .999]) {
      assert.equal(travelIndex(i + offset, 4), i + 1);
    }
  }
  assert.equal(travelIndex(-.32, 4), 0);
  assert.equal(travelIndex(4.32, 4), 4);
  assert.equal(travelIndex(2 - 1e-8, 4), 2);
  assert.equal(travelIndex(2 + 1e-8, 4), 2);
  for (let i = 0; i <= 4; i++) assert.equal(travelIndex(i, 4), i);
});
test('settling is monotonic, interruptible and ends exactly on an integer', () => {
  for (const [from, to] of [[1.2, 1], [1.7, 2], [2.4, 2], [0, 4], [4.2, 0]]) {
    assert.equal(settlePosition(from, to, 0), from);
    assert.equal(settlePosition(from, to, 650), to);
    assert.equal(settlePosition(from, to, 900), to);
    const mid = settlePosition(from, to, 325);
    assert.ok(mid > Math.min(from, to) && mid < Math.max(from, to));
    assert.equal(settlePosition(mid, from, 0), mid);
  }
});
test('fast release retains momentum while deliberate pause expires it', () => {
  assert.equal(settlePoster(1.3, releaseVelocity(7, 16), 4), 3);
  assert.equal(settlePoster(1.3, releaseVelocity(7, 150), 4), 1);
  assert.equal(settlePoster(3, releaseVelocity(-7, 16), 4), 2);
  assert.equal(releaseVelocity(7, 145), 0);
});

test('poster spacing increases by exactly 30% while the centre size and pose stay unchanged', () => {
  for (const oldStep of [64, 150, 200, 300, 410]) {
    const newStep = posterSpacing(oldStep);
    assert.ok(Math.abs(newStep - oldStep * 1.30) < 1e-9);
    assert.deepEqual(posterPose(2, 2, 400, oldStep, 0, 0, false), posterPose(2, 2, 400, newStep, 0, 0, false));
    const old = posterPose(3, 2, 400, oldStep, 0, 0, false);
    const next = posterPose(3, 2, 400, newStep, 0, 0, false);
    assert.ok(Math.abs(next.x / old.x - 1.30) < 1e-9);
    assert.equal(old.scale, next.scale); assert.equal(old.z, next.z);
  }
});
