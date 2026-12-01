// Petal flutter uses the independent ambient clock, not scroll progression.
for(let i=0;i<240;i++){
 const tree=D.trees[i%D.trees.length], speed=.26+rnd(i+2)*.27;
 const y=((rnd(i)*4.6-seconds*speed)%4.6+4.6)%4.6+.06;
 const drift=Math.sin(seconds*.55+i*.8)*.35, x=tree[0]+(rnd(i+11)-.5)*4.9+drift,z=tree[2]+(rnd(i+33)-.5)*4.9+Math.cos(seconds*.45+i)*.28;
 const size=.026+rnd(i+4)*.022,a=seconds*(.8+rnd(i+7)*1.1)+i;
 const p=[x,g+y,z],u=[Math.cos(a)*size,Math.sin(a)*size*.75,Math.sin(a*.7)*size],v=[-Math.sin(a*.7)*size*.6,Math.cos(a*.9)*size*.6,Math.cos(a)*size*.6];
 const c=add(p,mul(u,-.2)),tip=add(p,mul(u,1.3)),left=add(c,v),right=add(c,mul(v,-1));
 tri(petal,c,left,tip);tri(petal,c,tip,right);
}
