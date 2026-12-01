// Original review geometry. Keep all approved tree anchors and scene data intact.
// Use bounded batches rather than one draw call per blossom or blade.
const blossomColors=[[.99,.91,.92],[1,.97,.95],[.97,.80,.86],[.94,.72,.80]];
const blossoms=blossomColors.map(c=>batch(8,c));
const centers=batch(8,[.94,.74,.38]);
bark.type=7;
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,s)=>a.map(x=>x*s);
// A five-petal flower, shaped as shallow folded petals with varied orientations.
function sakuraFlower(p,r,i){
 const theta=rnd(i+9)*Math.PI*2, n=unit([Math.cos(theta)*.55,.45+rnd(i+14)*.7,Math.sin(theta)*.55]);
 const u=unit(cross(n,[0,0,1])), v=cross(n,u), b=blossoms[Math.floor(rnd(i+23)*blossoms.length)];
 for(let j=0;j<5;j++){
  const a=theta+j*Math.PI*2/5, radial=add(mul(u,Math.cos(a)),mul(v,Math.sin(a))), side=cross(n,radial);
  const tip=add(add(p,mul(radial,r)),mul(n,r*.18)), mid=add(p,mul(radial,r*.55));
  const l=add(mid,mul(side,r*.38)),right=add(mid,mul(side,-r*.38));
  tri(b,p,l,tip);tri(b,p,tip,right);
 }
 const q=r*.13;tri(centers,add(p,mul(u,q)),add(p,mul(v,q)),add(p,mul(u,-q)));
}
for(let t=0;t<D.trees.length;t++){
 const p=D.trees[t],seed=10000*t+123,at=(x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
 const lean=(rnd(seed)-.5)*.25, tall=2.9+rnd(seed+2)*.45;
 const trunk=[at(0,0,0),at(lean*.2,.85,.06),at(lean*.65,1.85,-.03),at(lean,tall,.09)];
 [0,1,2].forEach(k=>limb(bark,trunk[k],trunk[k+1],[.23,.17,.12][k],[.17,.12,.065][k]));
 for(let k=0;k<9;k++){
  const s=seed+k*501+71,a=k*2.399+t*.87,spread=2.4+rnd(s)*.9;
  const base=at(lean*.6,1.95+(k%4)*.24,0), mid=at(Math.cos(a)*spread*.45,2.85+rnd(s+1)*.35,Math.sin(a)*spread*.45), end=at(Math.cos(a)*spread,3.75+rnd(s+2)*.8,Math.sin(a)*spread);
  limb(bark,base,mid,.095,.05);limb(bark,mid,end,.05,.016);
  for(let j=0;j<4;j++){
   const h=s+j*67,angle=a+(j-1.5)*.82,root=lerp(mid,end,.35+j*.19);
   const tip=add(root,[Math.cos(angle)*(.72+rnd(h)*.52),.45+rnd(h+1)*.65,Math.sin(angle)*(.72+rnd(h)*.52)]);
   limb(bark,root,tip,.022,.005);
   // Small clusters follow twigs instead of being detached spherical boulders.
   for(let q=0;q<18;q++){
    const i=h+q*3+1000,point=lerp(root,tip,.38+rnd(i)*.78);
    const radial=(.16+rnd(i+1)*.30),angle2=rnd(i+2)*6.2831853;
    const pos=add(point,[Math.cos(angle2)*radial,(rnd(i+5)-.45)*.6,Math.sin(angle2)*radial]);
    sakuraFlower(pos,.083+rnd(i+6)*.052,i);
   }
  }
 }
}
