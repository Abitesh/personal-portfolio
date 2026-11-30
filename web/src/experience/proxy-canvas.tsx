'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { cameraAt, ramp, smooth } from './timeline';

type Props = { progress: RefObject<number>; onFailure: () => void };

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function ContextGuard({ onFailure }: Pick<Props, 'onFailure'>) {
  const gl = useThree(state => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onFailure]);
  return null;
}

function CameraTrack({ progress }: Pick<Props, 'progress'>) {
  useFrame(({ camera }) => {
    const frame = cameraAt(progress.current);
    camera.position.set(...frame.position);
    camera.lookAt(...frame.target);
  });
  return null;
}

// Original simple proxy buildings. Spatial reveal order is determined by position, not randomness.
const blocks = Array.from({ length: 24 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const z = Math.floor(i / 2) * 3 - 14;
  const x = side * (5 + (i % 3) * 1.2);
  return { x, z, height: 4 + (i * 7 % 11), threshold: Math.min(.9, Math.hypot(x,z)/24) };
});

function City({ progress }: Pick<Props, 'progress'>) {
  const group = useRef<THREE.Group>(null);
  const buildings = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const p = progress.current;
    const formation = ramp(p, 0, .1);
    const collapse = 1 - smooth(ramp(p, .70, .77));
    if (group.current) group.current.visible = collapse > 0;
    blocks.forEach((b, i) => {
      const mesh = buildings.current[i];
      if (!mesh) return;
      const scale = Math.max(.001, smooth(ramp(formation, b.threshold*.75, b.threshold*.75+.25)) * collapse);
      mesh.scale.y = scale;
      mesh.position.y = b.height * scale / 2;
    });
  });
  return <group ref={group}>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.015,0]} receiveShadow><planeGeometry args={[60,60]} /><meshStandardMaterial color="#e8e5df" /></mesh>
    {blocks.map((b,i) => <mesh key={i} ref={node => { buildings.current[i] = node; }} position={[b.x,b.height/2,b.z]} castShadow receiveShadow><boxGeometry args={[2.6,b.height,2.5]}/><meshStandardMaterial color={i%2 ? '#a9bac6':'#d4dde2'} roughness={.6} /></mesh>)}
    {Array.from({length:12},(_,i)=><group key={i} position={[i%2 ? -2.9:2.9,0,Math.floor(i/2)*5-12]}><mesh position={[0,1,0]}><cylinderGeometry args={[.08,.13,2,8]}/><meshStandardMaterial color="#806d62"/></mesh><mesh position={[0,2.3,0]} castShadow><icosahedronGeometry args={[1.25,1]}/><meshStandardMaterial color="#e9b6c9"/></mesh></group>)}
  </group>;
}

function FormationParticles({ progress }: Pick<Props, 'progress'>) {
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const positions = useMemo(() => {
    const data = new Float32Array(1800*3);
    for(let i=0;i<1800;i++) {
      const b = blocks[i%blocks.length];
      data[i*3]=b.x+Math.sin(i*37.19)*1.5;
      data[i*3+1]=(Math.sin(i*19.7)*.5+.5)*b.height;
      data[i*3+2]=b.z+Math.cos(i*51.2)*1.5;
    }
    return data;
  }, []);
  const uniforms = useMemo(() => ({ uFormation:{value:0}, uOpacity:{value:1} }), []);
  useFrame(() => {
    const p = progress.current;
    if(points.current) points.current.visible = p < .12;
    if(material.current) {
      material.current.uniforms.uFormation.value = ramp(p,0,.10);
      material.current.uniforms.uOpacity.value = 1-ramp(p,.085,.12);
    }
  });
  return <points ref={points}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
    <shaderMaterial ref={material} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
      vertexShader={`uniform float uFormation; varying float vEdge; void main(){float r=length(position.xz)/25.; float d=abs(r-uFormation); vEdge=1.-smoothstep(.035,.2,d); vec3 p=mix(position*.08,position,smoothstep(0.,1.,uFormation)); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(45./max(1.,-mv.z),1.,5.);}`}
      fragmentShader={`uniform float uOpacity; varying float vEdge; void main(){float a=1.-smoothstep(.15,.5,length(gl_PointCoord-.5)); gl_FragColor=vec4(.98,.79,.88,a*vEdge*uOpacity);}`}/>
  </points>;
}

function CharacterProxy({ progress }: Pick<Props, 'progress'>) {
  const body = useRef<THREE.Group>(null);
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const p=progress.current;
    const walk=ramp(p,.37,.58);
    const fade=1-smooth(ramp(p,.70,.77));
    if(body.current){ body.current.position.z=-2+3*walk; body.current.visible=p>=.23&&fade>0; body.current.scale.setScalar(Math.max(.001,fade)); }
    const swing=Math.sin(walk*Math.PI*10)*.32*(1-smooth(ramp(walk,.75,1)));
    if(left.current) left.current.rotation.x=swing;
    if(right.current) right.current.rotation.x=-swing;
  });
  return <group ref={body}>
    <mesh position={[0,1.22,0]} castShadow><capsuleGeometry args={[.21,.48,6,12]}/><meshStandardMaterial color="#182d49"/></mesh>
    <mesh position={[0,1.86,0]} castShadow><sphereGeometry args={[.18,24,16]}/><meshStandardMaterial color="#af8b76"/></mesh>
    {[-1,1].map((side,i)=><mesh key={side} ref={i===0?left:right} position={[side*.12,.48,0]} castShadow><capsuleGeometry args={[.095,.65,5,10]}/><meshStandardMaterial color="#94b3cc"/></mesh>)}
  </group>;
}

function BrainAndHelixProxy({ progress }: Pick<Props, 'progress'>) {
  const group=useRef<THREE.Group>(null);
  const curve=useMemo(()=>new THREE.CatmullRomCurve3(Array.from({length:161},(_,i)=>{
    const t=i/160; const a=t*Math.PI*8;
    return new THREE.Vector3(Math.cos(a)*2.1,3.8-t*3.4,Math.sin(a)*2.1);
  })),[]);
  useFrame(()=>{
    const p=progress.current;
    if(group.current){group.current.visible=p>=.70;group.current.scale.setScalar(Math.max(.001,smooth(ramp(p,.70,.83))));}
  });
  return <group ref={group} position={[0,0,1]}>
    {[-.38,.38].map(x=><mesh key={x} position={[x,1.85,0]} scale={[.78,1,.9]} castShadow><icosahedronGeometry args={[.95,3]}/><meshStandardMaterial color="#d6a7a0" roughness={.8}/></mesh>)}
    <mesh castShadow><tubeGeometry args={[curve,160,.16,8,false]}/><meshStandardMaterial color="#fff5f7" roughness={.35}/></mesh>
    {['#7651d4','#d62937','#2459d3','#f47721'].map((color,i)=>{const position=curve.getPointAt((i+.4)/4);return <mesh key={color} position={[position.x,position.y+.3,position.z]} castShadow><capsuleGeometry args={[.13,.28,4,8]}/><meshStandardMaterial color={color}/></mesh>;})}
  </group>;
}

export default function ProxyCanvas({ progress, onFailure }: Props) {
  return <SceneBoundary onFailure={onFailure}>
    <Canvas dpr={[1,1.5]} shadows camera={{position:[25,28,30],fov:42,near:.05,far:100}} gl={{antialias:true,powerPreference:'high-performance'}}>
      <color attach="background" args={['#e6eff4']}/><ambientLight intensity={1.4}/><directionalLight position={[8,14,6]} intensity={2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}/>
      <ContextGuard onFailure={onFailure}/><CameraTrack progress={progress}/><City progress={progress}/><FormationParticles progress={progress}/><CharacterProxy progress={progress}/><BrainAndHelixProxy progress={progress}/>
    </Canvas>
  </SceneBoundary>;
}
