import * as THREE from 'three';
import { streetCoordinates, triangleSurface } from './city-streets';
import type { CityData } from './cinematic';

export function makeTraffic(data: CityData, createTaxi: () => THREE.Group) {
  const root = new THREE.Group();
  const { at } = streetCoordinates(data);
  const point = (s: number, o: number) => {
    const [x, z] = at(s, o);
    return new THREE.Vector3(x, data.ground + .015, z);
  };
  // Left-hand circulation through the first street. Return legs run behind
  // the camera approach and beyond the cinematic turn into the second road.
  const near = -75, far = 8, left = 5.05, right = 13.9;
  const edge = 5.25, k = .55228475, mid = (right + left) / 2;
  const path = new THREE.CurvePath<THREE.Vector3>();
  path.add(new THREE.LineCurve3(point(near, left), point(far, left)));
  path.add(new THREE.CubicBezierCurve3(point(far, left), point(far + edge * k, left),
    point(far + edge, mid - (mid - left) * k), point(far + edge, mid)));
  path.add(new THREE.CubicBezierCurve3(point(far + edge, mid), point(far + edge, mid + (right - mid) * k),
    point(far + edge * k, right), point(far, right)));
  path.add(new THREE.LineCurve3(point(far, right), point(near, right)));
  path.add(new THREE.CubicBezierCurve3(point(near, right), point(near - edge * k, right),
    point(near - edge, mid + (right - mid) * k), point(near - edge, mid)));
  path.add(new THREE.CubicBezierCurve3(point(near - edge, mid), point(near - edge, mid - (mid - left) * k),
    point(near - edge * k, left), point(near, left)));
  const length = path.getLength();
  const onRoad = triangleSurface(data.roadTriangles);
  const occupancies = [
    ...data.cars.map(car => ({ point: new THREE.Vector3(...car.position), radius: 1.65 })),
    ...data.trees.map(tree => ({ point: new THREE.Vector3(...tree), radius: 2.3 })),
  ];
  // Fail closed if the geographic inputs change underneath this lane.
  for (let i = 0; i < 320; i++) {
    const t = i / 320, p = path.getPoint(t), heading = path.getTangent(t);
    for (const along of [-2.32, 2.32]) {
      for (const side of [-1.02, 1.02]) {
        const x = p.x + along * heading.x + side * heading.z, z = p.z + along * heading.z - side * heading.x;
        if (!onRoad(x, z) || occupancies.some(obstacle => Math.hypot(x - obstacle.point.x, z - obstacle.point.z) < obstacle.radius)) {
          return { root, update: () => {}, count: 0, lapSeconds: 0 };
        }
      }
    }
  }
  const taxis = [createTaxi(), createTaxi()].map(car => {
    root.add(car);
    const parts: THREE.Mesh[] = [];
    car.traverse(part => {
      if (part instanceof THREE.Mesh && /^SD_[LR](Front|Rear)(Tyre|WheelCover)$/.test(part.name)) parts.push(part);
    });
    const wheels = parts.map(part => {
      part.geometry.computeBoundingBox();
      const localCenter = part.geometry.boundingBox!.getCenter(new THREE.Vector3());
      const pivot = new THREE.Group();
      pivot.position.copy(part.position).add(localCenter);
      part.parent!.add(pivot);
      part.position.sub(pivot.position);
      pivot.add(part);
      return pivot;
    });
    return { car, wheels };
  });

  function update(seconds: number, camera?: THREE.Camera) {
    for (const [i, { car, wheels }] of taxis.entries()) {
      // The high-offset lane is the left lane in the direction of travel.
      const elapsed = seconds * 6.1 / length + .16 + i * .5;
      const phase = elapsed % 1;
      const fraction = phase + .046 * (Math.sin(4 * Math.PI * (phase - .19)) + Math.sin(4 * Math.PI * .19));
      const t = 1 - fraction;
      car.position.copy(path.getPoint(t));
      // The cinematic cuts across one lane. Omit a taxi within its near-camera envelope
      // so a passing vehicle cannot fill the frame with its interior.
      car.visible = !camera || car.position.distanceToSquared(camera.position) > 3.7 ** 2;
      const heading = path.getTangent(t);
      car.rotation.y = Math.atan2(-heading.x, -heading.z);
      const rotation = ((Math.floor(elapsed) + fraction) * length / (.305 * car.scale.y)) % (Math.PI * 2);
      for (const wheel of wheels) wheel.rotation.x = rotation;
    }
  }
  return { root, update, count: taxis.length, lapSeconds: length / 6.1, positions: () => taxis.map(({ car }) => car.position.toArray()) };
}
