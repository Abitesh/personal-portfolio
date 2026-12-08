export const clamp = (n:number) => Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export const wrap = (n:number,length:number) => length > 0 ? ((n%length)+length)%length : 0;
export const mix = (a:number,b:number,t:number)=>a+(b-a)*clamp(t);
export const smooth = (n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
// All distances in viewport heights. No wheel interception or synthetic inertia.
export function geometry(entries=9) {
  const school=10.8, secondary=17.8, intermediate=23.4, btech=30.2;
  const finale=btech+Math.max(1,entries-1)*.95+1.2;
  return {school,secondary,intermediate,btech,finale,end:finale+3.5};
}
export function sample(distance:number, entries=9){
  const g=geometry(entries), d=Math.max(0,Math.min(g.end,distance));
  const phase: 'landscape'|'school'|'secondary'|'intermediate'|'btech'|'finale'=d<g.school?'landscape':d<g.secondary?'school':d<g.intermediate?'secondary':d<g.btech?'intermediate':d<g.finale?'btech':'finale';
  const bookOpen=d>=2.35&&d<5.95;
  const spread=d<3.55?0:d<4.75?1:2;
  const travel=d<2.35?clamp(d/2.35)*.37:d<6.85?.37:.37+.63*clamp((d-6.85)/2.4);
  const portrait= Math.max(0,Math.min(5,(d-g.school-.8)/1.05));
  const depth=Math.max(0,Math.min(entries-1,(d-g.btech-.35)/.95));
  return {d,phase,bookOpen,spread,travel,tree:clamp((d-8.1)/.9),door:clamp((d-6.85)/1.05),schoolCover:clamp((d-g.school+.8)/.8),portrait,secondary:clamp((d-g.secondary-.2)/4.1),intermediate:clamp((d-g.intermediate-.2)/5.8),depth,finale:clamp((d-g.finale-.3)/2.5)};
}
export function portraitPair(value:number,count=6){const i=Math.max(0,Math.min(count-1,Math.floor(value)));return {i,j:Math.min(count-1,i+1),t:smooth(value-i)};}
export function tagline(value:number){return clamp((value-.45)/.1);}
export function trackFor(d:number,entries=9){const g=geometry(entries);return d<7.8?0:d<g.secondary?1:d<g.intermediate?2:d<g.btech?3:4;}
export function carouselOffset(index:number,position:number,count:number){return wrap(index-position+count/2,count)-count/2;}
export function carouselScale(offset:number){return 1+.2*(1-clamp(Math.abs(offset)));}
export const branchProgress=(progress:number)=>({stem:clamp(progress/.38),branches:clamp((progress-.38)/.62)});
export const chapters = [{id:'childhood',label:'Childhood',at:2.5},{id:'school',label:'School',at:9.1},{id:'classes-04-07',label:'Classes 4–7',at:11.6},{id:'classes-08-10',label:'Classes 8–10',at:18.1},{id:'intermediate',label:'Intermediate',at:23.8},{id:'btech',label:'BTech',at:30.7},{id:'four-worlds',label:'Four Worlds',at:0}] as const;
