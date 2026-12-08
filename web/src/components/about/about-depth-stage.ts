import {
  CanvasTexture, Color, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from 'three';
import type { MemoryEntry, MemoryPhoto } from '@/content/about';
import { localSource } from './about-media';
import { depthEnvelope, portraitPair } from './about-motion';

// Adapted from Codrops Depth Gallery (MIT). See docs/licenses/CODROPS_DEPTH_GALLERY.txt.
// The same camera that projects the photographs owns their screen-space click targets.
const spacing = 5;
const lateralPositions = [-.9, .8, -.7, 1, -.7];
const paper = new Color('#fff7e8');
const fallbackRatio = .86;
type Palette = { base: Color; light: Color; shade: Color };

function paletteFor(photo: MemoryPhoto): Palette {
  const mood = new Color(photo.palette ?? '#d8d4ba');
  return {
    base: paper.clone().lerp(mood, .76),
    light: paper.clone().lerp(mood, .36),
    shade: mood.clone().lerp(new Color('#7a919a'), .24),
  };
}

function placeholder(photo: MemoryPhoto) {
  const canvas = document.createElement('canvas');
  canvas.width = 516;
  canvas.height = 600;
  const paint = canvas.getContext('2d')!;
  const gradient = paint.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#eee5d0');
  gradient.addColorStop(1, photo.palette ?? '#c5c1ab');
  paint.fillStyle = gradient;
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.strokeStyle = '#4c463b55';
  paint.strokeRect(25, 25, 466, 550);
  paint.textAlign = 'center';
  paint.fillStyle = '#473e31';
  paint.font = '18px system-ui';
  paint.fillText('P H O T O   S L O T', 258, 285);
  paint.font = 'italic 25px Georgia';
  paint.fillText('Awaiting personal artwork', 258, 334);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function samplePalette(image: CanvasImageSource, fallback: Palette): Palette {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const context = canvas.getContext('2d', {willReadFrequently:true});
  if (!context) return fallback;
  try {
    context.drawImage(image, 0, 0, 16, 16);
    const data = context.getImageData(0, 0, 16, 16).data;
    const colors = [new Color(), new Color(), new Color()].map(c => c.setRGB(0, 0, 0));
    const counts = [0, 0, 0], color = new Color();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      color.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, SRGBColorSpace);
      const x = (i / 4) % 16, y = Math.floor(i / 64);
      const group = y < 8 ? 1 : x < 8 ? 2 : 0;
      colors[group].add(color);
      counts[group]++;
    }
    if (counts.some(count => !count)) return fallback;
    colors.forEach((value, index) => value.multiplyScalar(1 / counts[index]));
    return {base:paper.clone().lerp(colors[0], .33), light:paper.clone().lerp(colors[1], .23),
      shade:paper.clone().lerp(colors[2], .49)};
  } catch {
    return fallback;
  }
}

type DepthFrame = {
  width: number;
  height: number;
  depth: number;
  alpha: number;
  pointer: { x: number; y: number };
  time: number;
};

export function createDepthStage(host: HTMLElement, entries: MemoryEntry[], requestFrame: () => void) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({alpha:true, antialias:true, powerPreference:'low-power'});
  } catch {
    host.dataset.depthRenderer = 'unavailable';
    return;
  }
  const scene = new Scene(), atmosphere = new Scene();
  const camera = new PerspectiveCamera(45, 1, .35, 32), screen = new OrthographicCamera();
  const geometry = new PlaneGeometry(1, 1), quad = new PlaneGeometry(2, 2);
  const canvas = renderer.domElement;
  const loader = new TextureLoader().setCrossOrigin('anonymous');
  const uniforms = {
    base: {value: new Color()}, light: {value: new Color()}, shade: {value: new Color()}, time: {value: 0},
  };
  const sky = new ShaderMaterial({
    uniforms, depthTest:false, depthWrite:false,
    vertexShader: `varying vec2 uvScreen;
      void main() { uvScreen = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 uvScreen;
      uniform vec3 base, light, shade;
      uniform float time;
      void main() {
        vec2 a = vec2(.51 + sin(time) * .12, .62 + cos(time * .794) * .09);
        vec2 b = vec2(.31 + cos(time * .927) * .11, .32 + sin(time * 1.175) * .07);
        float glow = 1. - smoothstep(.0, .79, distance(a, uvScreen));
        float tone = 1. - smoothstep(.0, .84, distance(b, uvScreen));
        vec3 color = mix(mix(base, light, glow * .82), shade, tone * .48);
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
        gl_FragColor = vec4(color + grain * .013, 1.);
        #include <colorspace_fragment>
      }`,
  });
  atmosphere.add(new Mesh(quad, sky));
  renderer.autoClear = false;
  canvas.addEventListener('webglcontextlost', lostContext);
  canvas.addEventListener('webglcontextrestored', restoreContext);
  host.append(canvas);
  host.dataset.depthRenderer = 'webgl';
  let alive = true, lost = false, width = 0, height = 0, dpr = 0;
  const points = [new Vector3(), new Vector3()];
  const planes = entries.map(({cover}, index) => {
    const material = new MeshBasicMaterial({
      map:placeholder(cover), transparent:true, depthWrite:false, toneMapped:false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.z = -index * spacing;
    mesh.renderOrder = entries.length - index;
    scene.add(mesh);
    return {mesh, mood:paletteFor(cover), ratio:cover.width && cover.height ? cover.width / cover.height : fallbackRatio,
      source:localSource(cover.src), loaded:false};
  });

  function lostContext(event: Event) {
    event.preventDefault();
    lost = true;
    host.dataset.depthRenderer = 'lost';
    requestFrame();
  }

  function restoreContext() {
    lost = false;
    host.dataset.depthRenderer = 'webgl';
    requestFrame();
  }

  function prepare(index: number) {
    const plane = planes[index];
    if (!plane.source || plane.loaded) return;
    plane.loaded = true;
    loader.load(plane.source, texture => {
      if (!alive) {
        texture.dispose();
        return;
      }
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      const image = texture.image as HTMLImageElement;
      const memory = entries[index].cover;
      plane.ratio = memory.width && memory.height ? memory.width / memory.height : image.naturalWidth / image.naturalHeight || fallbackRatio;
      plane.mood = samplePalette(image, plane.mood);
      plane.mesh.material.map?.dispose();
      plane.mesh.material.map = texture;
      requestFrame();
    }, undefined, () => {});
  }

  function draw(frame: DepthFrame) {
    if (lost || !frame.width || !frame.height) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    if (width !== frame.width || height !== frame.height || density !== dpr) {
      width = frame.width;
      height = frame.height;
      dpr = density;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
    }
    camera.position.z = spacing * (1 - frame.depth);
    camera.position.y = width < 700 ? -.49 : -.05;
    camera.updateMatrixWorld();
    host.dataset.cameraZ = camera.position.z.toFixed(4);
    const mobile = width < 700;
    const active = Math.max(0, Math.min(planes.length - 1, Math.round(frame.depth)));
    const { i, j, t } = portraitPair(frame.depth, planes.length);
    for (const key of ['base', 'light', 'shade'] as const) {
      uniforms[key].value.copy(planes[i].mood[key]).lerp(planes[j].mood[key], t);
    }
    uniforms.time.value = frame.time * .00025;
    const boxes = planes.map(({mesh, ratio}, index) => {
      if (Math.abs(index - active) <= 1) prepare(index);
      const local = index - frame.depth;
      const alpha = depthEnvelope(local) * frame.alpha;
      mesh.visible = alpha > .003;
      mesh.material.opacity = alpha;
      const planeHeight = mobile ? Math.min(2.1, camera.aspect * 3.75 / ratio) : Math.min(3, 1.26 * camera.aspect * 3 / ratio);
      mesh.scale.set(planeHeight * ratio, planeHeight, 1);
      const falloff = 1 / (1 + Math.max(0, local) * .24);
      mesh.position.x = lateralPositions[index % lateralPositions.length] * (mobile ? .30 : 1) + frame.pointer.x * .16 * falloff;
      mesh.position.y = -frame.pointer.y * .09 * falloff;
      if (!mesh.visible) return {alpha:0, x:0, y:0, width:0, height:0};
      const left = points[0].set(mesh.position.x - mesh.scale.x / 2, mesh.position.y + mesh.scale.y / 2, mesh.position.z).project(camera);
      const right = points[1].set(mesh.position.x + mesh.scale.x / 2, mesh.position.y - mesh.scale.y / 2, mesh.position.z).project(camera);
      return {alpha, x:(left.x + 1) * width / 2, y:(1 - left.y) * height / 2,
        width:(right.x - left.x) * width / 2, height:(left.y - right.y) * height / 2};
    });
    renderer.clear();
    renderer.render(atmosphere, screen);
    renderer.clearDepth();
    renderer.render(scene, camera);
    return boxes;
  }

  return { draw, dispose() {
    alive = false;
    canvas.removeEventListener('webglcontextlost', lostContext);
    canvas.removeEventListener('webglcontextrestored', restoreContext);
    for (const {mesh} of planes) {
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
    sky.dispose();
    geometry.dispose();
    quad.dispose();
    renderer.dispose();
    canvas.remove();
    delete host.dataset.depthRenderer;
  } };
}
