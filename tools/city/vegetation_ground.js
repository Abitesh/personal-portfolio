// Surface quads and tree anchors are inherited from the approved composition.
const grass=batch(6,[.39,.53,.26]),water=batch(5,[.26,.48,.56]);
const blades=[batch(9,[.25,.42,.13]),batch(9,[.40,.53,.22]),batch(9,[.54,.63,.30])];
const litter=batch(8,[.92,.76,.82]);
for(const [index,strip] of D.grass.entries()){
 quad(grass,...strip);
 const at=(u,v)=>lerp(lerp(strip[0],strip[1],u),lerp(strip[3],strip[2],u),v);
 for(let k=0;k<1000;k++){
  const i=index*4000+k,p=at(.015+rnd(i)*.97,.035+rnd(i+203)*.93),h=.035+rnd(i+4)*.105;
  const angle=rnd(i+17)*6.2831853,dx=Math.cos(angle)*.017,dz=Math.sin(angle)*.017;
  tri(blades[k%3],[p[0]-dx,p[1],p[2]-dz],[p[0]+dx,p[1],p[2]+dz],[p[0]+dz*.7,p[1]+h,p[2]-dx*.7]);
 }
 for(let k=0;k<180;k++){
  const i=k+index*199,p=at(rnd(i+22),rnd(i+21)),r=.022+rnd(i+13)*.023;
  tri(litter,[p[0]-r,p[1]+.008,p[2]],[p[0]+r,p[1]+.01,p[2]+r],[p[0],p[1]+.008,p[2]-r]);
 }
}
quad(water,...D.water);
