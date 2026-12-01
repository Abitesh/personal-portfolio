'use client';

import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { blocks, seeded, treePositions, type CityBlock } from './city-layout';
import { ramp, smooth } from './timeline';

type Props = { progress: RefObject<number> };
type Instance = { position: [number,number,number]; scale: [number,number,number]; rotation?: [number,number,number]; color?: string };

// All repeated details are batched; no React state is changed on the render loop.
function Batch({ items, kind='box', color, roughness=.85, metalness=0, shadow=false }: { items: Instance[]; kind?: 'box'|'sphere'|'cylinder'; color: string; roughness?: number; metalness?: number; shadow?: boolean }) {
  const ref=useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(()=>{
    const mesh=ref.current;
    if(!mesh) return;
    const transform=new THREE.Object3D();
    items.forEach((item,i)=>{
      transform.position.set(...item.position); transform.scale.set(...item.scale);
      transform.rotation.set(...(item.rotation ?? [0,0,0])); transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      if(item.color) mesh.setColorAt(i,new THREE.Color(item.color));
    });
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  },[items]);
  return <instancedMesh ref={ref} args={[undefined,undefined,items.length]} castShadow={shadow} receiveShadow>
    {kind==='sphere'?<sphereGeometry args={[1,8,6]}/>:kind==='cylinder'?<cylinderGeometry args={[1,1,1,7]}/>:<boxGeometry args={[1,1,1]}/>}
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness}/>
  </instancedMesh>;
}

function Tower({ block:b, progress }: { block:CityBlock } & Props) {
  const group=useRef<THREE.Group>(null);
  const details=useMemo(()=>{
    const panes:Instance[]=[]; const bands:Instance[]=[];
    const floors=Math.max(4,Math.floor(b.height/.83));
    const fy=b.height/floors;
    for(let f=0;f<floors;f++) {
      const y=(f+.5)*fy;
      for(const sign of [-1,1]) {
        // Dark glass strips separated by pale horizontal spandrels.
        panes.push({position:[0,y,sign*(b.depth/2+.016)],scale:[b.width*.91,fy*.67,.035],color:['#859eae','#a3bbc9','#607e95'][(f+b.tone)%3]});
        panes.push({position:[sign*(b.width/2+.016),y,0],scale:[.035,fy*.67,b.depth*.91],color:['#6e889a','#a3b5c0','#8fa5b2'][(f+b.tone+1)%3]});
      }
    }
    for(let col=1;col<5;col++) for(const sign of [-1,1]) {
      bands.push({position:[(col/5-.5)*b.width,b.height/2,sign*(b.depth/2+.038)],scale:[.035,b.height,.04]});
      bands.push({position:[sign*(b.width/2+.038),b.height/2,(col/5-.5)*b.depth],scale:[.04,b.height,.035]});
    }
    return {panes,bands};
  },[b]);
  useFrame(()=>{
    if(!group.current) return;
    const formation=ramp(progress.current,0,.1);
    group.current.scale.y=Math.max(.001,smooth(ramp(formation,b.threshold*.75,b.threshold*.75+.25)));
  });
  return <group ref={group} position={[b.x,0,b.z]}>
    <mesh position={[0,b.height/2,0]} castShadow receiveShadow><boxGeometry args={[b.width,b.height,b.depth]}/><meshStandardMaterial color={['#d8d9d4','#bdc8ce','#e6e4df'][b.tone]} roughness={.7}/></mesh>
    <Batch items={details.panes} color="#ffffff" roughness={.28} metalness={.25}/><Batch items={details.bands} color="#b7c2c6"/>
    <mesh position={[0,b.height+.12,0]}><boxGeometry args={[b.width*.78,.24,b.depth*.75]}/><meshStandardMaterial color="#aab4b9"/></mesh>
  </group>;
}

function Street() {
  const details=useMemo(()=>{
    const paint:Instance[]=[]; const paving:Instance[]=[]; const curbs:Instance[]=[];
    for(const side of [-1,1]) {
      // Camera and hero stay on a clear central walkway; two flanking carriageways are art-directed.
      for(let z=-30;z<=26;z+=3.5) paint.push({position:[side*5.05,.009,z],scale:[.07,.014,1.6]});
      curbs.push({position:[side*3.65,.035,-3],scale:[.14,.07,62]});
      for(let i=0;i<75;i++) paving.push({position:[side*1.75,.006,-31+i*.84],scale:[3.4,.012,.012]});
      for(let i=0;i<9;i++) paint.push({position:[side*(4+i*.25),.012,-12],scale:[.13,.016,1.1]});
    }
    return {paint,paving,curbs};
  },[]);
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.02,-3]} receiveShadow><planeGeometry args={[76,76]}/><meshStandardMaterial color="#d0cdc5" roughness={1}/></mesh>
    {[-1,1].map(side=><mesh key={side} rotation={[-Math.PI/2,0,0]} position={[side*5.05,-.011,-3]} receiveShadow><planeGeometry args={[2.65,62]}/><meshStandardMaterial color="#4b5156" roughness={.98}/></mesh>)}
    <Batch items={details.paint} color="#f2f1df"/><Batch items={details.paving} color="#aaa9a2"/><Batch items={details.curbs} color="#b2b3ad" shadow/>
  </group>;
}

function SakuraTrees() {
  const { trunks, branches, blossoms, planters }=useMemo(()=>{
    const trunks:Instance[]=[],branches:Instance[]=[],blossoms:Instance[]=[],planters:Instance[]=[];
    treePositions.forEach((tree,i)=>{
      const h=2.5+seeded(i,2)*.6;
      trunks.push({position:[tree.x,h/2,tree.z],scale:[.12,h,.13]});
      planters.push({position:[tree.x,.03,tree.z],scale:[.85,.06,.95]});
      for(let b=0;b<7;b++) {
        const angle=b*Math.PI*2/7+seeded(i,3); const extent=.65+seeded(i*7+b,4)*.55;
        const start=new THREE.Vector3(tree.x,h*.66,tree.z);
        const end=new THREE.Vector3(tree.x+Math.cos(angle)*extent,h+seeded(i*7+b,5)*.55,tree.z+Math.sin(angle)*extent);
        const v=end.clone().sub(start);const mid=start.clone().lerp(end,.5);
        const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize()); const e=new THREE.Euler().setFromQuaternion(q);
        branches.push({position:[mid.x,mid.y,mid.z],scale:[.045,v.length(),.045],rotation:[e.x,e.y,e.z]});
        for(let k=0;k<15;k++) {
          const j=(i*7+b)*15+k;const a=seeded(j,6)*Math.PI*2;const r=Math.sqrt(seeded(j,7))*.63;const size=.15+seeded(j,8)*.2;
          blossoms.push({position:[end.x+Math.cos(a)*r,end.y+(seeded(j,9)-.4)*.72,end.z+Math.sin(a)*r],scale:[size,size*.73,size],color:['#f8dce4','#fff0ef','#e8aebe','#f6c8d4'][j%4]});
        }
      }
    });
    return {trunks,branches,blossoms,planters};
  },[]);
  return <group><Batch items={planters} color="#8e9279"/><Batch items={trunks} kind="cylinder" color="#62544a" shadow/><Batch items={branches} kind="cylinder" color="#746359" shadow/><Batch items={blossoms} kind="sphere" color="#ffffff" shadow/></group>;
}

function Petals({progress}:Props) {
  const mesh=useRef<THREE.InstancedMesh>(null);
  const dummy=useMemo(()=>new THREE.Object3D(),[]);
  useFrame(()=>{
    if(!mesh.current) return;
    const p=progress.current;
    mesh.current.visible=p>=.10&&p<.70;
    if(!mesh.current.visible) return;
    for(let i=0;i<120;i++) {
      const t=(seeded(i,1)+p*2.6)%1;
      dummy.position.set((seeded(i,2)-.5)*7+Math.sin(t*6+i)*.22,.2+(1-t)*3.8,-22+seeded(i,3)*40);
      dummy.rotation.set(t*8,i,t*5);dummy.scale.set(.045,.024,.009);dummy.updateMatrix();mesh.current.setMatrixAt(i,dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,120]} frustumCulled={false}><sphereGeometry args={[1,6,4]}/><meshStandardMaterial color="#f7c8d3" roughness={.8}/></instancedMesh>;
}

/** Material/composition study only; real geographic meshes are prepared separately and need review. */
export function SakuraCity({progress}:Props) {
  const group=useRef<THREE.Group>(null);
  const street=useRef<THREE.Group>(null);
  const lastOpacity=useRef(-1);
  useFrame(()=>{
    const p=progress.current;
    if(group.current) {
      const opacity=1-smooth(ramp(p,.70,.77));
      group.current.visible=opacity>0;
      // Temporary whole-city fade, not the approved final directional particle dissolve.
      if(opacity!==lastOpacity.current){
        group.current.traverse(object=>{
          if(!(object instanceof THREE.Mesh)) return;
          const materials=Array.isArray(object.material)?object.material:[object.material];
          for(const material of materials){
            const transparent=opacity<1;
            if(material.transparent!==transparent){material.transparent=transparent;material.depthWrite=!transparent;material.needsUpdate=true;}
            material.opacity=opacity;
          }
        });
        lastOpacity.current=opacity;
      }
    }
    // Preserve the existing shot timing; proper independent surface dissolve belongs to Session 4.
    if(street.current) street.current.visible=p>=.025;
  });
  return <group ref={group}><group ref={street}><Street/><SakuraTrees/><Petals progress={progress}/></group>{blocks.map((b,i)=><Tower key={i} block={b} progress={progress}/>)}</group>;
}
