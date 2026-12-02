import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';

const el=id=>document.getElementById(id);
const stage=el('stage'),slider=el('scrub'),status=el('status');
const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const V=a=>new THREE.Vector3(...a);
// Exact 04H interpolation, including the special street travel weighting and lens lead-in.
function frame(D,t){
  if(t>=D.keys.at(-1).at)return D.keys.at(-1);
  const i=Math.max(0,D.keys.findIndex(k=>k.at>t)-1),a=D.keys[i],b=D.keys[i+1];
  const q=clamp((t-a.at)/(b.at-a.at)),f=smooth(q);
  const travel=D.cars && a.at>=.29 && b.at<=.48 ? .75*q+.25*f : f;
  return {position:lerp(a.position,b.position,travel),target:lerp(a.target,b.target,travel)};
}
const focal=t=>t>=0?2.605089:1.7320508075688772+(2.605089-1.7320508075688772)*smooth((t+.10)/.10);
async function main(){
  const response=await fetch('/scene.json');if(!response.ok)throw Error('Scene unavailable');
  const D=await response.json();
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  stage.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.05,1800);
  scene.fog=new THREE.FogExp2(0xdce8f1,.0009);
  const hdr=await new HDRLoader().loadAsync(D.materialURLs['sky-hdri']);
  hdr.mapping=THREE.EquirectangularReflectionMapping;
  const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(hdr);
  scene.environment=env.texture;scene.background=hdr;scene.backgroundIntensity=.8;pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xe5f1ff,0xc3b9a7,1.15));
  const sun=new THREE.DirectionalLight(0xfff4e3,3.1);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;
  scene.add(sun,sun.target);
  // Surface UVs are metres; original material scales retained.
  const tl=new THREE.TextureLoader();
  async function surface(key,tile,extra={}){
    const [map,normalMap,roughnessMap]=await Promise.all(['base','normal','rough'].map(role=>tl.loadAsync(D.materialURLs[key+'-'+role])));
    map.colorSpace=THREE.SRGBColorSpace;
    for(const tex of [map,normalMap,roughnessMap]){tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.setScalar(1/tile);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
    return new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:1,...extra});
  }
  const [asphalt,paving,grass]=await Promise.all([surface('asphalt',3),surface('pavement',1.8),surface('grass',2)]);
  function triangleMesh(vertices,material,normals=null,facade=false){
    const g=new THREE.BufferGeometry(),uv=[];
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    if(normals)g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));else g.setAttribute('normal',new THREE.Float32BufferAttribute(Array.from({length:vertices.length/3},()=>[0,1,0]).flat(),3));
    const n=g.attributes.normal.array;
    for(let i=0;i<vertices.length;i+=3){
      const [x,y,z]=vertices.slice(i,i+3);
      if(facade&&Math.abs(n[i+1])<.7)uv.push((Math.abs(n[i])>Math.abs(n[i+2])?z:x)/3,y/3);
      else uv.push(x,z);
    }
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  function quad(q,material){return triangleMesh([q[0],q[1],q[2],q[0],q[2],q[3]].flat(),material);}
  for(const m of [asphalt,paving,grass])m.side=THREE.DoubleSide;
  const [west,east,north,south]=D.bounds,g=D.ground;
  quad([[west,g,north],[west,g,south],[east,g,south],[east,g,north]],new THREE.MeshStandardMaterial({color:0xb9beb3,roughness:1,side:THREE.DoubleSide}));
  triangleMesh(D.roadTriangles,asphalt);
  for(const q of D.sidewalks)quad(q,paving);
  for(const q of D.grass)quad(q,grass);
  // Original schematic facade pattern, not surveyed building texture.
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
  ctx.fillStyle='#aab2b4';ctx.fillRect(0,0,128,128);
  ctx.fillStyle='#54758a';ctx.fillRect(8,10,112,104);
  const gr=ctx.createLinearGradient(0,10,0,114);gr.addColorStop(0,'#b6d2e1');gr.addColorStop(1,'#4c697d');
  ctx.fillStyle=gr;ctx.fillRect(12,14,104,96);ctx.fillStyle='#d2d8d8';ctx.fillRect(61,10,4,104);
  const facadeMap=new THREE.CanvasTexture(c);facadeMap.colorSpace=THREE.SRGBColorSpace;facadeMap.wrapS=facadeMap.wrapT=THREE.RepeatWrapping;
  // Separate horizontal roofs from walls to avoid repeated window patterns on rooftops.
  const walls=[],wallN=[],roofs=[],roofN=[];
  for(let i=0;i<D.vertices.length;i+=9){
    const n=D.normals.slice(i,i+9),roof=Math.abs(n[1])>.7;
    (roof?roofs:walls).push(...D.vertices.slice(i,i+9));(roof?roofN:wallN).push(...n);
  }
  for(const mesh of [
    triangleMesh(walls,new THREE.MeshStandardMaterial({map:facadeMap,metalness:.2,roughness:.35,side:THREE.DoubleSide}),wallN,true),
    triangleMesh(roofs,new THREE.MeshStandardMaterial({color:0x9ca2a4,roughness:.9,side:THREE.DoubleSide}),roofN)
  ])mesh.castShadow=true;
  // Animated rough water with sky reflections; not yet planar reflection of surrounding objects.
  const wcanvas=document.createElement('canvas');wcanvas.width=wcanvas.height=128;const wc=wcanvas.getContext('2d'),img=wc.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;img.data[i]=128+35*Math.sin(x*.19635+y*.09817);img.data[i+1]=128+30*Math.sin(y*.19635-x*.09817);img.data[i+2]=245;img.data[i+3]=255;}
  wc.putImageData(img,0,0);const waterNormal=new THREE.CanvasTexture(wcanvas);waterNormal.wrapS=waterNormal.wrapT=THREE.RepeatWrapping;waterNormal.repeat.setScalar(.5);
  const water=quad(D.water,new THREE.MeshStandardMaterial({color:0x6599a8,metalness:.7,roughness:.19,normalMap:waterNormal,normalScale:new THREE.Vector2(.25,.25),side:THREE.DoubleSide}));
  water.receiveShadow=true;
  const ktx=new KTX2Loader().setTranscoderPath('/three/examples/jsm/libs/basis/').detectSupport(renderer);
  const draco=new DRACOLoader().setDecoderPath('/three/examples/jsm/libs/draco/gltf/');
  const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco);
  const ids=['sakura','sakura-medium','taxi','supercar','supercar-medium'];
  const models=new Map(await Promise.all(ids.map(async id=>[id,(await loader.loadAsync('/assets/'+id+'.glb')).scene])));
  // Bounds normalization is review-only, never applied to original geometry or camera.
  function modelCopy(id,heightOrLength,vehicle=false){
    const src=models.get(id),model=src.clone(true);
    const raw=new THREE.Box3().setFromObject(model),size=raw.getSize(new THREE.Vector3());
    if(!Number.isFinite(size.length())||size.y<=0||Math.max(size.x,size.z)<=0)throw Error('Invalid model dimensions: '+id);
    const pivot=new THREE.Group();pivot.add(model);
    if(vehicle && size.x>size.z)model.rotation.y+=Math.PI/2;
    pivot.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(pivot),center=box.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));
    const scale=heightOrLength/(vehicle?Math.max(size.x,size.z):size.y);
    pivot.scale.setScalar(scale);
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    return pivot;
  }
  // Fixed anchors and headings. Distances switch whole LOD groups; shared geometry/textures.
  const lods=[];
  function placeLOD(full,medium,height,position,angle,vehicle,threshold){
    const a=modelCopy(full,height,vehicle);a.position.copy(V(position));a.rotation.y=angle;scene.add(a);
    if(medium){
      const b=modelCopy(medium,height,vehicle);b.position.copy(a.position);b.rotation.y=angle;scene.add(b);b.visible=false;
      lods.push({a,b,threshold});
    }
  }
  D.trees.forEach((p,i)=>placeLOD('sakura','sakura-medium',5.8+rnd(i+4)*.7,p,rnd(i)*Math.PI*2,false,32));
  D.cars.forEach(c=>placeLOD(c.kind==='taxi'?'taxi':'supercar',c.kind==='taxi'?null:'supercar-medium',
    c.kind==='taxi'?4.5:4.55,c.position,Math.atan2(c.heading[0],c.heading[2]),true,45));
  // Keep only a neutral main-character placeholder; approved NPC mesh selection is pending.
  function marker(){
    const body=new THREE.Group(),navy=new THREE.MeshStandardMaterial({color:0x182d49}),denim=new THREE.MeshStandardMaterial({color:0x94b3cc}),skin=new THREE.MeshStandardMaterial({color:0xc49c85});
    const add=(geom,mat,x,y,z)=>{const m=new THREE.Mesh(geom,mat);m.position.set(x,y,z);m.castShadow=true;body.add(m);return m;};
    add(new THREE.CapsuleGeometry(.17,.46,4,8),navy,0,1.12,0);
    add(new THREE.SphereGeometry(.12,12,8),skin,0,1.62,0);
    add(new THREE.CapsuleGeometry(.07,.6,4,8),denim,-.09,.42,0);add(new THREE.CapsuleGeometry(.07,.6,4,8),denim,.09,.42,0);
    scene.add(body);return body;
  }
  const avatar=marker();

  function scatterGround(){
    const blade=new THREE.PlaneGeometry(.035,.17);
    blade.translate(0,.085,0);
    const blades=new THREE.InstancedMesh(blade,new THREE.MeshStandardMaterial({color:0x759653,roughness:1,side:THREE.DoubleSide}),2000);
    const fallen=new THREE.InstancedMesh(new THREE.PlaneGeometry(.055,.07),new THREE.MeshStandardMaterial({color:0xf4c8d5,roughness:.8,side:THREE.DoubleSide}),360);
    for(const [mesh,count,isPetal] of [[blades,2000,false],[fallen,360,true]]){
      const item=new THREE.Object3D();
      for(let i=0;i<count;i++){
        const q=D.grass[i%D.grass.length],a=rnd(i+81),b=rnd(i+171);
        item.position.copy(V(lerp(lerp(q[0],q[1],a),lerp(q[3],q[2],a),b)));
        item.position.y+=.006;
        item.rotation.set(isPetal?-Math.PI/2:0,isPetal?0:rnd(i+15)*Math.PI*2,isPetal?rnd(i+22)*Math.PI*2:(rnd(i+19)-.5)*.4);
        item.scale.setScalar(.65+rnd(i+6)*.7);item.updateMatrix();mesh.setMatrixAt(i,item.matrix);
      }
      mesh.receiveShadow=true;scene.add(mesh);
    }
  }
  scatterGround();

  const petalGeo=new THREE.PlaneGeometry(.045,.065);
  const petals=new THREE.InstancedMesh(petalGeo,new THREE.MeshStandardMaterial({color:0xf7cbdc,side:THREE.DoubleSide,roughness:.8}),240);
  petals.frustumCulled=false;scene.add(petals);
  const dummy=new THREE.Object3D();
  let seconds=0,playing=false,playValue=-150,motion=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=performance.now();
  const shadowCheck=el('shadows');
  function render(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
    if(document.hidden)return;
    if(motion)seconds+=dt;
    if(playing){playValue=Math.min(580,playValue+dt*45);slider.value=Math.round(playValue);if(playValue>=580){playing=false;el('play').textContent='Play approach';}}
    const t=Number(slider.value)/1000,f=frame(D,t);
    camera.position.copy(V(f.position));camera.lookAt(V(f.target));camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(1/focal(t)));camera.updateProjectionMatrix();
    for(const l of lods){const near=camera.position.distanceTo(l.a.position)<l.threshold;l.a.visible=near;l.b.visible=!near;}
    const w=smooth((t-D.walkStart)/(D.walkEnd-D.walkStart));avatar.position.copy(V(lerp(D.walk[0],D.walk[1],w)));
    avatar.rotation.y=Math.atan2(D.walk[1][0]-D.walk[0][0],D.walk[1][2]-D.walk[0][2]);
    for(let i=0;i<240;i++){const p=D.trees[i%D.trees.length],s=seconds*(.3+rnd(i)*.3),phase=(rnd(i+14)+s/6)%1;
      dummy.position.set(p[0]+Math.sin(s+i)*.5+(rnd(i+33)-.5)*4,g+.15+(1-phase)*5.4,p[2]+Math.cos(s+i)*.4+(rnd(i+55)-.5)*4);
      dummy.rotation.set(s+i,s*.7+i,s*1.3+i);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);}
    petals.instanceMatrix.needsUpdate=true;
    waterNormal.offset.set(seconds*.014,seconds*.009);
    // Street-local shadows; aerial framing gets a wider lower-resolution shadow region.
    const aim=V(f.target),span=t<.19?220:32;
    sun.target.position.set(aim.x,g,aim.z);sun.position.copy(sun.target.position).add(new THREE.Vector3(-80,135,65));
    const sc=sun.shadow.camera;Object.assign(sc,{left:-span,right:span,top:span,bottom:-span,near:1,far:450});sc.updateProjectionMatrix();
    sun.castShadow=shadowCheck.checked;renderer.render(scene,camera);
    status.textContent=`${D.labels[Math.max(0,D.keys.findLastIndex(k=>k.at<=t))]} • ${renderer.info.render.triangles.toLocaleString()} triangles • ${renderer.info.render.calls} draw calls\n15 approved tree anchors • 6 parked vehicles • main character proxy • NPC models pending`;
  }
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(stage);resize();
  for(const [i,k] of D.keys.entries()){const b=document.createElement('button');b.textContent=D.labels[i];b.onclick=()=>{playing=false;el('play').textContent='Play approach';slider.value=Math.round(k.at*1000);};el('buttons').append(b);}
  slider.disabled=false;slider.addEventListener('input',()=>{playing=false;el('play').textContent='Play approach';});
  el('play').disabled=false;el('motion').disabled=false;
  el('play').onclick=()=>{if(!playing&&Number(slider.value)>=580)slider.value=-150;playValue=Number(slider.value);playing=!playing;el('play').textContent=playing?'Pause approach':'Play approach';};
  el('motion').textContent=motion?'Pause ambient motion':'Resume ambient motion';
  el('motion').onclick=()=>{motion=!motion;el('motion').textContent=motion?'Pause ambient motion':'Resume ambient motion';};
  renderer.setAnimationLoop(render);
}
main().catch(e=>{el('error').textContent='Detailed city review failed: '+e.message;status.textContent='No substitute assets loaded. Check browser console.';console.error(e);});
