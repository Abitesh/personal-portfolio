import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { bend, joints, restorePose, walker, type Motion } from './npc-motion';
import { fittedModel } from './living-scenery';

const up = new THREE.Vector3(0, 1, 0);
export const personalStride = .81;
export const companionStride = .27;
export const companionOffset = [.66, 0, .44] as const;

export function livingPerformer(asset: GLTF, heading: THREE.Group) {
  const { fixed, model } = fittedModel(asset.scene, 1.73);
  heading.add(fixed);
  return {
    root: fixed,
    face: model.getObjectByName('Face'),
    hair: model.getObjectByName('Hair'),
    motion: walker(model as THREE.Group, heading, 'personal', personalStride),
  };
}

export function livingCompanion(asset: GLTF, heading: THREE.Group) {
  const { fixed, model } = fittedModel(asset.scene, .60);
  const socket = new THREE.Group();
  socket.position.set(...companionOffset);
  socket.add(fixed);
  heading.add(socket);

  const legs = [
    ['LThigh_07', 'LLeg_08', 'LFoot_09'], ['RThigh_013', 'RLeg_014', 'RFoot_015'],
    ['LArm_036', 'LForeArm_037', 'LHand_038'], ['RArm_041', 'RForeArm_042', 'RHand_043'],
  ].map(names => joints(model, names));
  if (legs.some(leg => !leg)) return { root: socket, motion: undefined };
  const head = joints(model, ['Head_025'])?.[0];
  const tail = joints(model, ['Tail1_019'])?.[0];
  const ears = joints(model, ['LEar1_027', 'REar1_031']) ?? [];
  const relaxed = [head, tail, ...ears].filter((joint): joint is THREE.Bone => !!joint);
  const reset = restorePose([...legs.flatMap(leg => leg!), ...relaxed]);

  const right = new THREE.Vector3(1, 0, 0);
  const tilt = new THREE.Quaternion();
  const floor = socket.getWorldPosition(new THREE.Vector3());
  const direction = socket.getWorldQuaternion(new THREE.Quaternion());
  const inverseFacing = direction.clone().invert();
  const paws = legs.map((leg, i) => {
    const foot = leg![2];
    const orientation = foot.getWorldQuaternion(new THREE.Quaternion()).premultiply(inverseFacing);
    if (i >= 2) orientation.premultiply(tilt.setFromAxisAngle(right, .39));
    return orientation;
  });
  const target = new THREE.Vector3();
  const bodyPitch = .765;
  const motion: Motion = (cycle, walking, seconds) => {
    reset();
    const phase = cycle * Math.PI * 2;
    const sway = Math.sin(phase) * walking;
    const bob = Math.sin(phase) ** 2;
    // A compact racelike trot keeps the chest above four weight-bearing paws.
    // The head counter-rotates independently, as the tail and ears follow the step.
    fixed.position.set(sway * .007, .043 + bob * .013 * walking, -.132);
    fixed.rotation.set(bodyPitch + .043 * Math.cos(phase * 2) * walking, 0, -.035 * sway);
    socket.getWorldQuaternion(direction);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(direction);
    socket.getWorldPosition(floor);

    for (const [i, leg] of legs.entries()) {
      const [hip, knee, paw] = leg!;
      const fore = i >= 2;
      const step = (cycle + [0, .5, .54, .04][i]) % 1;
      const stance = fore ? .66 : .60;
      const swing = Math.max(0, (step - stance) / (1 - stance));
      const stride = step < stance ? stance / 2 - step : stance * (THREE.MathUtils.smoothstep(swing, 0, 1) - .5);
      const lift = Math.sin(Math.PI * swing) * (fore ? .034 : .048) * walking;
      target.set((i % 2 ? -1 : 1) * (fore ? .098 : .074), (fore ? .042 : .025) + lift,
        (fore ? .166 : -.092) + stride * companionStride * walking);
      target.applyQuaternion(direction).add(floor);
      bend(hip, knee, paw, target, forward.clone().multiplyScalar(fore ? -1 : 1).addScaledVector(up, -.28));
      const parent = paw.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
      paw.quaternion.copy(parent.multiply(direction).multiply(paws[i])
        .multiply(tilt.setFromAxisAngle(right, .19 * Math.sin(Math.PI * swing) * walking)));
    }
    if (head) {
      const axis = right.clone().applyQuaternion(direction).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()).invert());
      head.quaternion.multiply(tilt.setFromAxisAngle(axis, -.69 - bob * walking * .04));
      head.quaternion.multiply(tilt.setFromAxisAngle(up, .046 * Math.sin(seconds * 2.2)));
    }
    tail?.quaternion.multiply(tilt.setFromAxisAngle(up, -.13 * sway + Math.sin(seconds * 2.9) * .045));
    for (const [i, ear] of ears.entries()) {
      ear.quaternion.multiply(tilt.setFromAxisAngle(right, .066 * Math.sin(phase + i * .6) * walking));
    }
  };
  return { root: socket, motion };
}

export function livingBrain(asset: GLTF) {
  const model = asset.scene;
  const bounds = new THREE.Box3().setFromObject(model, true);
  const size = bounds.getSize(new THREE.Vector3());
  const centre = bounds.getCenter(new THREE.Vector3());
  const scale = .151 / Math.max(size.x, size.y, size.z);
  const brain = new THREE.Group();
  model.position.sub(centre);
  brain.scale.setScalar(scale);
  brain.add(model);
  return brain;
}
