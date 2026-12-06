import test from 'node:test';
import assert from 'node:assert/strict';
import { labelPlacement, overlaps, visibilityStep } from '../src/experience/hub-label-layout.ts';
const model = {left:300,right:420,top:220,bottom:390};
const size={width:115,height:44};const viewport={width:1000,height:700};
test('right first and stable alternate side',()=>{
 const p=labelPlacement(model,size,viewport,[]);assert.equal(p.slot,0);assert.ok(p.rect.left>=model.right+12);
 const obstacle={left:425,right:800,top:0,bottom:700};
 const alt=labelPlacement(model,size,viewport,[obstacle]);assert.ok(alt);assert.ok(!overlaps(alt.rect,obstacle));assert.ok(!overlaps(alt.rect,model));
 assert.equal(labelPlacement(model,size,viewport,[],alt.slot).slot,alt.slot);
});
test('avoid every envelope and viewport edge, hide if no safe placement',()=>{
 for(const width of [320,390,768,1024,1440]) {
  const v={width,height:500}; const m={left:width*.42,right:width*.65,top:180,bottom:290};
  const others=[{left:0,right:width*.3,top:0,bottom:500},{left:width*.7,right:width,top:0,bottom:500}];
  const p=labelPlacement(m,size,v,others);if(p){assert.ok(p.rect.left>=8 && p.rect.right<=width-8);assert.ok(![m,...others].some(o=>overlaps(o,p.rect)));}
 }
 assert.equal(labelPlacement(model,size,viewport,[{left:0,right:1000,top:0,bottom:700}]),undefined);
});
test('occlusion vote changes only after repeated evidence',()=>{
 assert.equal(visibilityStep(0,true),1);assert.equal(visibilityStep(1,true),2);assert.equal(visibilityStep(2,false),-1);assert.equal(visibilityStep(-1,false),-2);
});
