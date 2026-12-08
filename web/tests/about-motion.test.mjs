import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,sample,portraitPair,tagline,trackFor,wrap,carouselOffset,carouselScale,branchProgress,chapters} from '../src/components/about/about-motion.ts';
import {pages,treePhotos,schoolPortraits,secondary,intermediate,btech,identityPosters,music} from '../src/content/about.ts';
import {resolveSource} from '../src/components/about/about-source.ts';

test('chronological chapter geometry and direct chapter anchors',()=>{
 const g=geometry();assert.deepEqual([g.school,g.secondary,g.intermediate,g.btech,g.finale,g.end],[10.8,17.8,23.4,30.2,39,42.5]);
 assert.deepEqual([0,11,18,24,31,40].map(d=>sample(d).phase),['landscape','school','secondary','intermediate','btech','finale']);
 assert.equal(chapters.length,7);assert.ok(Math.abs(geometry(10).end-geometry(9).end-.95)<1e-9);
 assert.equal(sample(-10).d,0);assert.equal(sample(100).d,g.end);
});
test('childhood spreads and landscape hold are reversible',()=>{
 assert.equal(pages.length,6);assert.deepEqual([2.5,3.7,4.95].map(d=>sample(d).spread),[0,1,2]);
 assert.deepEqual([2.5,3.7,4.95].map(d=>sample(d).bookOpen),[true,true,true]);
 assert.equal(sample(1.8).bookOpen,false);assert.equal(sample(6.2).bookOpen,false);
 assert.equal(sample(2.5).travel,sample(5.9).travel);assert.ok(sample(9.3).travel>sample(6.2).travel);
 assert.equal(sample(10.8).schoolCover,1);assert.equal(treePhotos.length,3);
});
test('school cross dissolve pairs and all six sequential memories',()=>{
 assert.equal(schoolPortraits.length,6);const g=geometry();
 for(let i=0;i<6;i++)assert.ok(Math.abs(sample(g.school+.8+i*1.05).portrait-i)<1e-9);
 assert.deepEqual(portraitPair(1.5),{i:1,j:2,t:.5});assert.deepEqual(portraitPair(5),{i:5,j:5,t:0});
 assert.equal(secondary.length,3);assert.equal(intermediate.length,10);assert.equal(tagline(.45),0);assert.ok(Math.abs(tagline(.5)-.5)<1e-9);assert.equal(tagline(.56),1);
});
test('BTech chronology, circular viewer geometry, branch reveal',()=>{
 assert.deepEqual(btech.map(e=>e.title),['Semester 01','Winter Break 01','Semester 02','Summer Break 01','Semester 03','Winter Break 02','Semester 04','Summer Break 02','Semester 05']);
 assert.ok(btech.every(e=>e.photos.length===15));assert.equal(wrap(-1,15),14);assert.equal(wrap(15,15),0);
 assert.equal(carouselOffset(14,0,15),-1);assert.equal(carouselOffset(0,14,15),1);assert.equal(carouselScale(0),1.2);assert.equal(carouselScale(1),1);assert.equal(carouselScale(-.5),1.1);
 assert.deepEqual(Object.keys(identityPosters),['editor','designer','developer','volleyball']);assert.deepEqual(branchProgress(1),{stem:1,branches:1});assert.deepEqual(branchProgress(0),{stem:0,branches:0});
});
test('five music slots and early school continuity; media sources fail closed',()=>{
 assert.equal(music.length,5);assert.deepEqual([0,9.3,12,18,24,31,42].map(d=>trackFor(d)),[0,1,1,2,3,4,4]);
 assert.equal(resolveSource('private:photo.webp',false),undefined);assert.equal(resolveSource('private:photo.webp',true),'http://127.0.0.1:3310/about-media/photo.webp');
 for(const url of ['private:../photo.webp','private:photo.html','https://example.com/photo.jpg','//example.com/a','/../private','/\\evil'])assert.equal(resolveSource(url,true),undefined);
 assert.equal(resolveSource('/approved/photo.webp',false),'/approved/photo.webp');
});
