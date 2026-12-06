import test from 'node:test';
import assert from 'node:assert/strict';
import { courtPosition, nextPlayer, clamp, damp, storyGeometry, storySample, panelCover, browsePlayer, circleRadius, jerseyEntrance } from '../src/components/day5/volleyball-motion.ts';
import { players, ballAssets, rally, archivePhotos, journeyContent, jerseyPalette } from '../src/content/volleyball-world.ts';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
test('twelve unique zones mirror across the net, with conventional rows',()=>{
  assert.equal(players.length,12); assert.equal(new Set(players.map(p=>p.id)).size,12);
  for (let zone=1;zone<=6;zone++) {
    const a=courtPosition('A',zone),b=courtPosition('B',zone);
    near(a.x+b.x,1); near(a.y+b.y,1); assert.ok(a.y>.5&&b.y<.5);
  }
  const row=zones=>zones.map(z=>courtPosition('A',z).x);
  assert.deepEqual(row([4,3,2]),row([5,6,1])); assert.ok(row([4,3,2])[0]<row([4,3,2])[1]);
  assert.equal(players[0].id,'A1');
});
test('no invented names, statistics, official assets or scores; marker team remains data-driven',()=>{
  assert.ok(players.every(p=>!p.approved&&!p.stats&&!p.name&&!p.japaneseName));
  assert.equal(ballAssets.A.label,'Mikasa V200W');assert.equal(ballAssets.B.label,'Molten 500-series');
  assert.equal(nextPlayer('A1','A1'),null);assert.equal(nextPlayer('A1','B4'),'B4');
  assert.ok(journeyContent.metrics.every(m=>m.value===undefined));
});
test('full storyboard includes every sampled rally category and independent photo slots',()=>{
  assert.deepEqual(rally.map(p=>p.id),['serve','receive','set','attack','block','dig']);
  const all=[...rally.flatMap(r=>r.photos),...archivePhotos];
  assert.equal(new Set(all.map(p=>p.id)).size,all.length);
  assert.ok(all.every(p=>p.x>=0&&p.y>=0&&p.x+p.w<=100&&p.y+p.h<=100&&p.speed>0));
  assert.ok(new Set(all.map(p=>p.speed)).size>5);
});
test('measured story transitions are bounded, continuous, ordered and reversible',()=>{
  for(const [w,h] of [[1440,900],[1280,600],[1024,768]]) {
    const g=storyGeometry(w,h,w*8); near(g.horizontal,w*7);
    const a=storySample(0,g); near(a.x,0);assert.equal(a.phase,'rally');
    const b=storySample(g.horizontal+g.technicalIn/2,g);near(b.creamIn,.5);near(b.x,g.horizontal);assert.equal(b.phase,'technical');
    const c=storySample(g.horizontal+g.technicalIn+g.technicalHold+g.technicalOut/2,g);near(c.creamOut,.5);
    const d=storySample(g.horizontal+g.technicalIn+g.technicalHold+g.technicalOut+g.archive/2,g);near(d.archive,.5);assert.equal(d.phase,'archive');
    const e=storySample(g.total,g);near(e.finale,1);near(e.progress,1);assert.equal(e.phase,'finale');
    assert.deepEqual(storySample(g.horizontal+g.technicalIn/2,g),b);
    assert.equal(storySample(-100,g).x,0);assert.equal(storySample(g.total+100,g).progress,1);
  }
});
test('covering and damping follow native distance without overshoot or accumulating lag',()=>{
  near(panelCover(900,900),0);near(panelCover(450,900),.5);near(panelCover(0,900),1);
  let x=0; for(let i=0;i<200;i++){const y=damp(x,900,16);assert.ok(y>=x&&y<=900);x=y;}near(x,900);
  for(let i=0;i<200;i++)x=damp(x,0,16);near(x,0);assert.equal(clamp(NaN),0);
});

test('roster wraps, palettes derive from individual jersey colours and circle covers every corner',()=>{
  assert.equal(browsePlayer(players,0,-1).id,'B6');assert.equal(browsePlayer(players,11,1).id,'A1');
  assert.equal(new Set(players.map(p=>p.jersey.dominant)).size,12);
  for(const p of players){assert.equal(p.palette.profile,p.jersey.dominant);assert.equal(p.palette.court,p.jersey.secondary);}
  assert.equal(jerseyPalette('#ffffff','#85b5c7').ink,'#111111');assert.equal(jerseyPalette('#000000','#ffffff').ink,'#ffffff');
  for(const [w,h] of [[1440,900],[1280,720],[1280,600],[1024,768],[768,1024],[390,844],[320,568],[844,390]])assert.ok(circleRadius(w,h)>=Math.hypot(w/2,h/2));
});
test('Jersey arrival is reversible and six heading reveals retain their assigned styles',()=>{
  near(jerseyEntrance(800,800),0);near(jerseyEntrance(400,800),.5);near(jerseyEntrance(0,800),1);near(jerseyEntrance(400,800),.5);
  assert.deepEqual(rally.map(p=>p.reveal),['pop','horizontal','pop','horizontal','pop','character-rise']);
});
