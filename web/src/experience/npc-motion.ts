import * as THREE from 'three';
import { beat } from './cinematic';
import type { NpcId } from './npc-placement';

export type Motion = (cycle: number, walking: number, clock: number) => void;
const worldUp = new THREE.Vector3(0, 1, 0);

export function joints(root: THREE.Object3D, names: readonly string[]) {
  const result = names.map(name => root.getObjectByName(name));
  return result.every(joint => joint instanceof THREE.Bone) ? result as THREE.Bone[] : undefined;
}

export function aim(joint: THREE.Bone, child: THREE.Bone, target: THREE.Vector3) {
  const start = joint.getWorldPosition(new THREE.Vector3());
  const now = child.getWorldPosition(new THREE.Vector3()).sub(start).normalize();
  const wanted = target.clone().sub(start).normalize();
  const world = joint.getWorldQuaternion(new THREE.Quaternion());
  const parent = joint.parent!.getWorldQuaternion(new THREE.Quaternion());
  joint.quaternion.copy(parent.invert().multiply(new THREE.Quaternion().setFromUnitVectors(now, wanted)).multiply(world));
  joint.updateMatrixWorld(true);
}

export function bend(upper: THREE.Bone, lower: THREE.Bone, end: THREE.Bone, destination: THREE.Vector3, pole: THREE.Vector3) {
  const start = upper.getWorldPosition(new THREE.Vector3());
  const middle = lower.getWorldPosition(new THREE.Vector3());
  const finish = end.getWorldPosition(new THREE.Vector3());
  const lengthA = start.distanceTo(middle);
  const lengthB = middle.distanceTo(finish);
  if (lengthA < .0001 || lengthB < .0001) return;
  const line = destination.clone().sub(start);
  const distance = THREE.MathUtils.clamp(line.length(), Math.abs(lengthA - lengthB) + .0001, lengthA + lengthB - .0001);
  line.normalize();
  const margin = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
  const along = (lengthA ** 2 - lengthB ** 2 + distance ** 2) / (2 * distance);
  const flex = Math.sqrt(Math.max(0, lengthA ** 2 - along ** 2));
  aim(upper, lower, start.clone().addScaledVector(line, along).addScaledVector(margin, flex));
  aim(lower, end, start.addScaledVector(line, distance));
}

export function restorePose(nodes: THREE.Bone[]) {
  const quaternions = nodes.map(node => node.quaternion.clone());
  return () => nodes.forEach((node, index) => node.quaternion.copy(quaternions[index]));
}

const walkerBones = {
  naruto: {
    hips: 'ReviewHips',
    legs: [['ReviewThighL', 'ReviewKneeL', 'ReviewAnkleL'], ['ReviewThighR', 'ReviewKneeR', 'ReviewAnkleR']],
    arms: [['ReviewArmL', 'ReviewForearmL'], ['ReviewArmR', 'ReviewForearmR']],
    ankle: .097, sink: .055, lift: .072, spread: .13,
  },
  gojo: {
    hips: 'spine_64',
    legs: [['thighL_58', 'shinL_57', 'footL_56'], ['thighR_63', 'shinR_62', 'footR_61']],
    arms: [['upper_armL_24', 'forearmL_23'], ['upper_armR_47', 'forearmR_46']],
    ankle: .087, sink: .041, lift: .064, spread: .105,
  },
};

type Gait = {
  hips: string;
  legs: readonly (readonly string[])[];
  arms: readonly (readonly string[])[];
  ankle: number;
  sink: number;
  lift: number;
  spread: number;
  torso?: string;
  relaxed?: number;
};

function customGait(ankle: number, sink: number, lift: number, spread: number, relaxed: number): Gait {
  return { ...walkerBones.naruto, ankle, sink, lift, spread, relaxed, torso: 'ReviewSpine' };
}

const livingGaits: Record<string, Gait> = {
  personal: customGait(.09, .038, .061, .122, .23),
  chainsaw: customGait(.106, .041, .08, .125, .21),
  conan: customGait(.11, .027, .063, .093, .23),
  ichigo: customGait(.132, .052, .093, .119, .35),
  eva: customGait(.49, .155, .22, .61, .145),
  'sailor-moon': customGait(.116, .045, .071, .105, .25),
  goku: {
    hips: '_rootJoint',
    legs: [['Bip01_L_Leg_03', 'Bip01_L_Leg1_04', 'Bip01_L_Foot_05'],
      ['Bip01_R_Leg_08', 'Bip01_R_Leg1_09', 'Bip01_R_Foot_010']],
    arms: [['Bip01_L_Arm1_026', 'Bip01_L_Arm2_027'], ['Bip01_R_Arm1_035','Bip01_R_Arm2_036']],
    ankle: .19, sink: .048, lift: .075, spread: .091, relaxed: .25, torso: 'Bip01_Spine2_014',
  },
  yugi: {
    hips: 'WAIST_02',
    legs: [['THIGH_L_0111','CLANK_L_0112','TOE1_L_0114'], ['THIGH_R_0106','CLANK_R_0107','TOE1_R_0109']],
    arms: [['SHOULDER_L_065','ELBOW_L_066'], ['SHOULDER_R_042','ELBOW_R_043']],
    ankle: .097, sink: .037, lift: .066, spread: .109, relaxed: .26, torso: 'SPINE2_04',
  },
};

function bySuffix(root: THREE.Object3D, suffix: string) {
  let result = '';
  root.traverse(node => { if (node instanceof THREE.Bone && node.name.endsWith('_' + suffix)) result = node.name; });
  return result;
}

export function walker(root: THREE.Group, heading: THREE.Group, id: string, stride: number): Motion | undefined {
  const allMight = id === 'all-might' ? ['0180','0185','0186','0187','0181','0182','0183','0156','0157','0169','0170'].map(suffix => bySuffix(root, suffix)) : [];
  const spec: Gait | undefined = id === 'all-might' ? {
    hips: allMight[0],
    legs: [allMight.slice(1, 4), allMight.slice(4, 7)],
    arms: [allMight.slice(7, 9), allMight.slice(9, 11)],
    ankle: .18, sink: .067, lift: .095, spread: .14, relaxed: .32,
  } : id === 'naruto' || id === 'gojo' ? walkerBones[id] : livingGaits[id];
  if (!spec) return;
  const hips = root.getObjectByName(spec.hips);
  const legs = spec.legs.map(names => joints(root, names));
  const arms = spec.arms.map(names => joints(root, names));
  if (!(hips instanceof THREE.Bone) || legs.some(leg => !leg) || arms.some(arm => !arm)) return;
  const neutral = restorePose([...legs.flatMap(leg => leg ?? []), ...arms.flatMap(arm => arm ?? [])]);
  root.updateWorldMatrix(true, true);
  const hipsHome = hips.position.clone();
  const torso = root.getObjectByName(spec.torso ?? (id === 'naruto' ? 'ReviewSpine' : 'spine002_50'));
  const torsoHome = torso?.quaternion.clone();
  const floor = heading.getWorldPosition(new THREE.Vector3());
  const leftToe = id === 'gojo' ? root.getObjectByName('toeL_54') : undefined;
  const baseHeading = heading.getWorldQuaternion(new THREE.Quaternion()).invert();
  const reference = legs.map(leg => leg![2].getWorldQuaternion(new THREE.Quaternion()).premultiply(baseHeading));

  return (cycle, walking, clock) => {
    neutral();
    const headRotation = heading.getWorldQuaternion(new THREE.Quaternion());
    heading.getWorldPosition(floor);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(headRotation);
    const lift = spec.sink - .011 * Math.cos(cycle * Math.PI * 4) * walking;
    hips.parent!.updateWorldMatrix(true, false);
    hips.position.copy(hips.parent!.worldToLocal(hips.parent!.localToWorld(hipsHome.clone()).addScaledVector(worldUp, -lift)));
    root.updateMatrixWorld(true);
    for (const [index, leg] of legs.entries()) {
      const [upper, lower, ankle] = leg!;
      const t = (cycle + index * .5) % 1;
      const swing = Math.max(0, 2 * t - 1);
      // A linear stance counteracts the translation of the actor. Only the
      // unweighted foot follows the raised arc.
      const step = t < .5 ? stride * (.25 - t) : stride * (beat(swing, 0, 1) * .5 - .25);
      const y = spec.ankle + Math.sin(swing * Math.PI) * spec.lift * walking;
      const side = index === 0 ? 1 : -1;
      const target = new THREE.Vector3(side * spec.spread, y, step * walking)
        .applyQuaternion(headRotation).add(floor);
      bend(upper, lower, ankle, target, forward);
      const parent = ankle.parent!.getWorldQuaternion(new THREE.Quaternion());
      if (id !== 'gojo' || index === 1) ankle.quaternion.copy(parent.invert().multiply(headRotation).multiply(reference[index]));
      else if (leftToe instanceof THREE.Bone) {
        aim(ankle, leftToe, ankle.getWorldPosition(new THREE.Vector3())
          .add(forward).addScaledVector(worldUp, -.40));
      }
    }
    for (const [index, arm] of arms.entries()) {
      const [upper, lower] = arm!;
      const side = index === 0 ? 1 : -1;
      const step = Math.cos(cycle * Math.PI * 2 + index * Math.PI) * walking;
      const shape = id === 'gojo'
        ? [side * .29, -.9, -.13 * step + (index === 0 ? .22 : 0)]
        : [side * (spec.relaxed ?? .13), -.95, -.17 * step];
      const shoulder = upper.getWorldPosition(new THREE.Vector3());
      aim(upper, lower, new THREE.Vector3(...shape).applyQuaternion(headRotation).add(shoulder));
    }
    if (torso && torsoHome) torso.quaternion.copy(torsoHome)
      .multiply(new THREE.Quaternion().setFromAxisAngle(worldUp, Math.sin(clock * 2.3) * .012));
  };
}

export function standingPose(root: THREE.Group, id: NpcId) {
  if (id === 'jotaro') {
    for (const [side, arm, forearm] of [[1, 'mixamorigLeftArm_09', 'mixamorigLeftForeArm_010'],
      [-1, 'mixamorigRightArm_033', 'mixamorigRightForeArm_034']] as const) {
      const pair = joints(root, [arm, forearm]);
      if (!pair) continue;
      const direction = new THREE.Vector3(.2 * side, -.96, side * .08);
      aim(pair[0], pair[1], pair[0].getWorldPosition(new THREE.Vector3()).add(direction));
    }
  }
  if (id === 'all-might') {
    for (const [side, name] of [[1, 'Left_Hand_Item_021'], [-1, 'Right_Hand_Item_030']] as const) {
      const hand = root.getObjectByName(name);
      const fore = hand?.parent;
      const arm = fore?.parent;
      if (!(arm instanceof THREE.Bone) || !(fore instanceof THREE.Bone)) continue;
      aim(arm, fore, arm.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(side * .32, -.94, .12)));
    }
  }
}

const seatJoints = {
  jotaro: [['mixamorigLeftUpLeg_056', 'mixamorigLeftLeg_057'], ['mixamorigRightUpLeg_00', 'mixamorigRightLeg_061']],
  doraemon: [['mixamorigLeftUpLeg_023', 'mixamorigLeftLeg_024'], ['mixamorigRightUpLeg_028', 'mixamorigRightLeg_029']],
} as const;

export function seatedPose(root: THREE.Group, id: keyof typeof seatJoints, scale: number): number {
  const hipsName = id === 'jotaro' ? 'mixamorigHips_01' : 'mixamorigHips_00';
  const hips = root.getObjectByName(hipsName);
  if (!hips) return 0;
  for (const [i, names] of seatJoints[id].entries()) {
    const leg = joints(root, names);
    if (!leg) continue;
    const [thigh, knee] = leg;
    const ankle = knee.children.find(child => child instanceof THREE.Bone);
    aim(thigh, knee, thigh.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(i ? -.15 : .15, -.16, .98)));
    if (ankle instanceof THREE.Bone) {
      aim(knee, ankle, knee.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -.97, .22)));
    }
  }
  return hips.getWorldPosition(new THREE.Vector3()).y - (id === 'jotaro' ? .095 : .138) / scale;
}

export function jotaroIdle(root: THREE.Group): Motion | undefined {
  const head = root.getObjectByName('mixamorigHead_06');
  if (!(head instanceof THREE.Bone)) return;
  const rest = head.quaternion.clone();
  const turn = new THREE.Quaternion();
  return (_, __, clock) => {
    head.quaternion.copy(rest).multiply(turn.setFromAxisAngle(worldUp, Math.sin(clock * .8) * .10));
  };
}

export function doraemonIdle(root: THREE.Group): Motion | undefined {
  const [head, arm, forearm] = joints(root, ['mixamorigNeck_04', 'mixamorigLeftArm_08', 'mixamorigLeftForeArm_09']) ?? [];
  if (!head || !arm || !forearm) return;
  const reset = restorePose([head, arm]);
  return (_, __, clock) => {
    reset();
    const turn = Math.sin(clock * .78) * .10;
    head.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn));
    const wrist = forearm.getWorldPosition(new THREE.Vector3());
    const height = .023 * (1 + Math.sin(clock * 1.5));
    aim(arm, forearm, wrist.addScaledVector(worldUp, height));
  };
}

export function ryukMotion(root: THREE.Group, heading: THREE.Group, apple: THREE.Group): Motion | undefined {
  const chain = joints(root, ['Boner006_Armature', 'Boner007_Armature', 'Boner008_Armature', 'Bone004_Armature']);
  if (!chain) return;
  const [arm, elbow, hand, face] = chain;
  const calm = restorePose([arm, elbow, hand]);
  const relative = hand.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-.035, -.045, .065));
  apple.position.copy(hand.worldToLocal(relative));
  const oldScale = hand.getWorldScale(new THREE.Vector3()).x;
  apple.scale.setScalar(1 / Math.abs(oldScale));
  hand.add(apple);

  return (_, __, time) => {
    calm();
    root.updateMatrixWorld(true);
    const breath = (time % 9.4);
    const raise = beat(breath, 2.0, 3.38) * (1 - beat(breath, 3.85, 5.15));
    if (raise <= 0) return;
    const rotation = heading.getWorldQuaternion(new THREE.Quaternion());
    const lip = face.getWorldPosition(new THREE.Vector3())
      .add(new THREE.Vector3(-.035, -.11, .14).applyQuaternion(rotation));
    const target = hand.getWorldPosition(new THREE.Vector3()).lerp(lip, raise * .86);
    const shoulderOut = new THREE.Vector3(-1, -.3, .1).applyQuaternion(rotation);
    bend(arm, elbow, hand, target, shoulderOut);
  };
}
