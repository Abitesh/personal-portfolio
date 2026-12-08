import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bookArrival, bookPosition, branchStem, chapters, sample, geometry, depthStep, treeArrival, depthLabelAlpha, portraitPair,
  tagline, trackFor, wrap, carouselOffset, carouselScale, depthEnvelope, roadHeight,
} from '../src/components/about/about-motion.ts';
import {pages,treeCollections,schoolPortraits,secondary,intermediate,btech,identityPosters,music} from '../src/content/about.ts';
import {resolveSource} from '../src/components/about/about-source.ts';

test('each direct anchor lands in the intended chapter and additional entries extend the timeline', () => {
  const g = geometry();
  assert.deepEqual(chapters().map(({at}) => sample(at).phase),
    ['landscape','landscape','school','secondary','intermediate','btech','finale']);
  assert.ok(Math.abs(geometry(10).end - g.end - depthStep) < 1e-9);
  assert.equal(sample(-10).d, 0);
  assert.equal(sample(100).d, g.end);
  assert.equal(sample(g.btech - .5).phase, 'intermediate');
  assert.ok(sample(g.btech - .5).btechCover > 0);
  assert.equal(sample(g.btech).interExit, 1);
});

test('six three-memory pages and independent Memory Tree covers and collections', () => {
  assert.equal(pages.length, 6);
  assert.ok(pages.every(page => page.memories.length === 3));
  assert.equal(new Set(pages.flatMap(page => page.memories.map(({photo}) => photo.id))).size, 18);
  assert.equal(sample(bookArrival).travel, bookPosition);
  assert.ok(sample(treeArrival).travel > bookPosition);
  assert.equal(sample(treeArrival).travel, sample(geometry().school - .88).travel);
  assert.equal(treeCollections.length, 3);
  const ids = treeCollections.flatMap(({cover, photos}) => {
    assert.equal(photos.length, 5);
    return [cover.id, ...photos.map(photo => photo.id)];
  });
  assert.equal(new Set(ids).size, 18);
});

test('the painted road profile stays continuous at the mirrored turn', () => {
  const viewport = 1440, height = 900, unit = 1395;
  const tile = Math.max(1.75 * unit, 2.5 * height) - 1;
  const travel = (tile - viewport * .75) / unit;
  const left = roadHeight(viewport * .5 - 1, viewport, height, unit, travel);
  const right = roadHeight(viewport * .5 + 1, viewport, height, unit, travel);
  assert.ok(Math.abs(left - right) < .001);
  assert.ok(left > height * .79 && left < height * .87);
});

test('all six school memories retain the portrait dissolve and chapter overlap', () => {
  const g = geometry();
  assert.equal(schoolPortraits.length, 6);
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(sample(g.school + .8 + i * 1.04).portrait - i) < 1e-9);
  assert.deepEqual(portraitPair(1.5), {i:1,j:2,t:.5});
  assert.equal(secondary.length, 3);
  assert.equal(intermediate.length, 10);
  assert.equal(tagline(.45), 0);
  for (const [at, key] of [[g.school,'schoolCover'],[g.secondary,'secondaryCover'],[g.intermediate,'intermediateCover']]) {
    const sequence = [at - .81, at - .38, at - .07, at].map(d => sample(d)[key]);
    assert.ok(sequence.every((x,i) => !i || x >= sequence[i - 1]));
    assert.equal(sequence.at(-1), 1);
  }
});

test('BTech begins with one plane, exits past the last entry and leaves the dot before the stem', () => {
  const g = geometry();
  assert.deepEqual(btech.map(e => e.title), ['Semester 01','Winter Break 01','Semester 02','Summer Break 01','Semester 03','Winter Break 02','Semester 04','Summer Break 02','Semester 05']);
  assert.equal(sample(g.first).depth, 0);
  assert.equal(depthEnvelope(0), 1);
  assert.equal(depthEnvelope(1), 0);
  assert.ok(depthEnvelope(.5) > 0);
  assert.equal(depthEnvelope(-.8), 0);
  assert.equal(depthLabelAlpha(.5, 0), 0);
  assert.equal(depthLabelAlpha(.5, 1), 0);
  assert.ok(sample(g.finale).depth > btech.length - 1);
  assert.equal(sample(g.finale - .7).finaleMix, 0);
  assert.equal(sample(g.finale + 1.1).finaleDot, 1);
  assert.equal(sample(g.finale + 1.1).finaleDraw, 0);
  assert.match(branchStem, /^M500 24 .* 500 126$/);
  assert.deepEqual(Object.keys(identityPosters), ['editor','designer','developer','volleyball']);
});

test('zero, one, two and large collection geometry uses unique neighbors', () => {
  assert.ok(btech.every(entry => entry.photos.length === 0));
  assert.equal(wrap(-1, 0), 0);
  assert.equal(carouselOffset(0, 0, 1), 0);
  assert.equal(carouselOffset(1, 0, 2), 1);
  assert.equal(carouselOffset(0, 1, 2), -1);
  assert.equal(carouselOffset(1, .25, 2), .75);
  assert.equal(carouselOffset(14, 0, 15), -1);
  assert.equal(carouselOffset(0, 14, 15), 1);
  assert.equal(carouselScale(0), 1.2);
  assert.equal(carouselScale(1), 1);
});

test('five music slots and early school continuity; media sources fail closed', () => {
  const g = geometry();
  assert.equal(music.length, 5);
  assert.deepEqual([0,treeArrival,g.school+1,g.secondary+1,g.intermediate+1,g.btech+1,g.end].map(d => trackFor(d)), [0,1,1,2,3,4,4]);
  assert.equal(resolveSource('private:photo.webp', false), undefined);
  assert.equal(resolveSource('private:photo.webp', true), 'http://127.0.0.1:3310/about-media/photo.webp');
  for (const url of ['private:../photo.webp','private:photo.html','https://example.com/photo.jpg','//example.com/a','/../private','/\\evil']) {
    assert.equal(resolveSource(url, true), undefined);
  }
  assert.equal(resolveSource('/approved/photo.webp', false), '/approved/photo.webp');
});
