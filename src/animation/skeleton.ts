// Shared 2D skeleton for side views. Units: centimetres, y points up.
// The figure faces left when standing upright. All angles in degrees.

export interface Vec {
  x: number;
  y: number;
}

export const BONE = {
  torso: 50, // hip joint to shoulder joint
  neck: 10,
  upperArm: 30,
  forearm: 26,
  hand: 8, // wrist to the centre of the grip
  thigh: 43,
  shank: 43,
  heel: 7, // ankle to the underside of the heel
  foot: 19, // ankle to toes
} as const;

export const ARM_REACH = BONE.upperArm + BONE.forearm + BONE.hand;

/** Anatomical limits; flexion is positive. */
export const LIMITS = {
  hip: [-20, 130],
  knee: [0, 150],
  ankle: [-25, 50],
  shoulder: [-70, 185],
  elbow: [0, 150],
  neck: [-40, 45],
} as const;

/** Joint angles. Arms are solved from the hand contact, not stored. */
export interface Pose {
  /** Direction hip to shoulder: 90 = upright, 0 = lying with the head to the right. */
  torso: number;
  hip: number;
  knee: number;
  /** Plantar flexion; 0 = foot at a right angle to the shank. */
  ankle: number;
  neck: number;
  /** Shoulder blade: positive = pulled forward, negative = squeezed together (cm). */
  scapula: number;
}

export interface Bone {
  from: Vec;
  to: Vec;
  /** Direction from -> to. */
  angle: number;
}

export interface Skeleton {
  torso: Bone;
  neck: Bone;
  head: Bone;
  upperArm: Bone;
  forearm: Bone;
  hand: Bone;
  thigh: Bone;
  shank: Bone;
  foot: Bone;
  heel: Vec;
  /** Solved joint angles, used for checks. */
  shoulderAngle: number;
  elbowAngle: number;
  /** Distance shoulder to hand target; above ARM_REACH the hand would slip. */
  reach: number;
}

const RAD = Math.PI / 180;

export function polar(from: Vec, angle: number, length: number): Vec {
  return { x: from.x + Math.cos(angle * RAD) * length, y: from.y + Math.sin(angle * RAD) * length };
}

function bone(from: Vec, angle: number, length: number): Bone {
  return { from, to: polar(from, angle, length), angle };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const acosDeg = (value: number) => Math.acos(clamp(value, -1, 1)) / RAD;

/** Maps an angle to (-180, 180]. */
export function normalize(angle: number): number {
  const a = ((angle % 360) + 360) % 360;
  return a > 180 ? a - 360 : a;
}

/** Two-bone inverse kinematics; the elbow always bends in its natural direction. */
export function solveArm(shoulder: Vec, target: Vec): { upperArm: number; elbow: number; reach: number } {
  const a = BONE.upperArm;
  const b = BONE.forearm + BONE.hand;
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const reach = Math.hypot(dx, dy);
  const d = clamp(reach, Math.abs(a - b) + 0.01, a + b);
  const direction = Math.atan2(dy, dx) / RAD;
  const elbow = 180 - acosDeg((a * a + b * b - d * d) / (2 * a * b));
  const upperArm = direction + acosDeg((a * a + d * d - b * b) / (2 * a * d));
  return { upperArm, elbow, reach };
}

/** Builds the skeleton so that the heel rests on `heel` and the hand grips `grip`. */
export function buildSkeleton(pose: Pose, heel: Vec, grip: Vec): Skeleton {
  const thighAngle = pose.torso + 180 - pose.hip;
  const shankAngle = thighAngle + pose.knee;
  const footAngle = shankAngle - 90 + pose.ankle;

  // Walk from the hip to the heel first, then shift everything onto the contact.
  const heelFromHip = polar(
    polar(polar({ x: 0, y: 0 }, thighAngle, BONE.thigh), shankAngle, BONE.shank),
    footAngle + 90,
    BONE.heel,
  );
  const hip = { x: heel.x - heelFromHip.x, y: heel.y - heelFromHip.y };

  const thigh = bone(hip, thighAngle, BONE.thigh);
  const shank = bone(thigh.to, shankAngle, BONE.shank);
  const foot = bone(shank.to, footAngle, BONE.foot);
  const torso = bone(hip, pose.torso, BONE.torso);
  const neckAngle = pose.torso + pose.neck;
  const neck = bone(torso.to, neckAngle, BONE.neck);
  const head = bone(neck.to, neckAngle, 1);

  const shoulder = polar(torso.to, pose.torso + 90, pose.scapula);
  const arm = solveArm(shoulder, grip);
  const upperArm = bone(shoulder, arm.upperArm, BONE.upperArm);
  const forearm = bone(upperArm.to, arm.upperArm - arm.elbow, BONE.forearm);
  const hand = bone(forearm.to, forearm.angle, BONE.hand);

  return {
    torso, neck, head, upperArm, forearm, hand, thigh, shank, foot, heel,
    shoulderAngle: normalize(pose.torso + 180 - arm.upperArm),
    elbowAngle: arm.elbow,
    reach: arm.reach,
  };
}

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const mix = (key: keyof Pose) => a[key] + (b[key] - a[key]) * t;
  return {
    torso: mix('torso'), hip: mix('hip'), knee: mix('knee'),
    ankle: mix('ankle'), neck: mix('neck'), scapula: mix('scapula'),
  };
}
