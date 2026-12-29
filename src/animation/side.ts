// Skeleton for side views. The figure faces left when standing upright.
import {
  type Bone, type Vec, bone, normalize, polar, solveTwoBones,
} from './vec.ts';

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
export const LEG_REACH = BONE.thigh + BONE.shank;

/** Anatomical limits; flexion is positive. */
export const LIMITS = {
  hip: [-20, 130],
  knee: [0, 150],
  ankle: [-30, 60],
  shoulder: [-70, 185],
  elbow: [0, 150],
  neck: [-40, 45],
} as const;

export type LegPose =
  /** Joint angles; ankle is plantar flexion, 0 = foot at a right angle to the shank. */
  | { hip: number; knee: number; ankle: number }
  /** Solved from a fixed ankle; `foot` is the direction heel to toes, 180 = flat, facing left. */
  | { at: Vec; foot: number };

export type ArmPose =
  /** Joint angles. `reach` shortens the arm when it points towards or away from the viewer. */
  | { shoulder: number; elbow: number; reach: number }
  /** Hand closed around a point. */
  | { grip: Vec }
  /** Hand closed around a strap or ring hanging from `anchor`. */
  | { anchor: Vec; length: number; swing: number }
  /** Open hand lying on something; `hand` is the direction wrist to fingers. */
  | { wrist: Vec; hand: number };

/** The point that carries the figure; everything else follows from it. */
export type Root =
  | { hip: Vec }
  | { shoulder: Vec }
  /** Contact of the near foot; needs joint angles for the near leg. */
  | { heel: Vec }
  | { toe: Vec };

export interface SidePose {
  root: Root;
  /** Direction hip to shoulder: 90 = upright, 0 = lying with the head to the right. */
  torso: number;
  /** Rounded back (+) or arched back (-), in cm. */
  spine: number;
  neck: number;
  /** Shoulder blade: positive = pulled forward, negative = squeezed together (cm). */
  scapula: number;
  near: { arm: ArmPose; leg: LegPose };
  far: { arm: ArmPose; leg: LegPose };
}

export interface Arm {
  upperArm: Bone;
  forearm: Bone;
  hand: Bone;
  shoulderAngle: number;
  elbowAngle: number;
  /** Distance to the hand target relative to the longest possible; above 1 the hand would slip. */
  strain: number;
}

export interface Leg {
  thigh: Bone;
  shank: Bone;
  foot: Bone;
  heel: Vec;
  toe: Vec;
  hipAngle: number;
  kneeAngle: number;
  ankleAngle: number;
  strain: number;
}

export interface Skeleton {
  torso: Bone;
  neck: Bone;
  head: Bone;
  near: { arm: Arm; leg: Leg };
  far: { arm: Arm; leg: Leg };
}

function solveLeg(hip: Vec, torso: number, pose: LegPose): Leg {
  let thighAngle: number;
  let knee: number;
  let footAngle: number;
  let strain = 0;
  if ('at' in pose) {
    const solved = solveTwoBones(hip, pose.at, BONE.thigh, BONE.shank, -1);
    thighAngle = solved.first;
    knee = solved.bend;
    footAngle = pose.foot;
    strain = solved.reach / LEG_REACH;
  } else {
    thighAngle = torso + 180 - pose.hip;
    knee = pose.knee;
    footAngle = thighAngle + knee - 90 + pose.ankle;
  }
  const thigh = bone(hip, thighAngle, BONE.thigh);
  const shank = bone(thigh.to, thighAngle + knee, BONE.shank);
  const foot = bone(shank.to, footAngle, BONE.foot);
  const heel = polar(shank.to, footAngle + 90, BONE.heel);
  return {
    thigh, shank, foot, heel, strain,
    toe: polar(heel, footAngle, BONE.foot),
    hipAngle: normalize(torso + 180 - thighAngle),
    kneeAngle: knee,
    ankleAngle: normalize(footAngle - shank.angle + 90),
  };
}

function solveArm(shoulder: Vec, torso: number, pose: ArmPose): Arm {
  let upper: number;
  let elbow: number;
  let scale = 1;
  let handAngle: number | undefined;
  let strain = 0;
  if ('shoulder' in pose) {
    upper = torso + 180 - pose.shoulder;
    elbow = pose.elbow;
    scale = pose.reach;
  } else {
    const flat = 'wrist' in pose;
    const target = flat ? pose.wrist : 'grip' in pose ? pose.grip : polar(pose.anchor, pose.swing, pose.length);
    const lower = flat ? BONE.forearm : BONE.forearm + BONE.hand;
    const solved = solveTwoBones(shoulder, target, BONE.upperArm, lower, 1);
    upper = solved.first;
    elbow = solved.bend;
    strain = solved.reach / (BONE.upperArm + lower);
    if (flat) handAngle = pose.hand;
  }
  const upperArm = bone(shoulder, upper, BONE.upperArm * scale);
  const forearm = bone(upperArm.to, upper - elbow, BONE.forearm * scale);
  return {
    upperArm, forearm, strain,
    hand: bone(forearm.to, handAngle ?? forearm.angle, BONE.hand * (handAngle === undefined ? scale : 1)),
    shoulderAngle: normalize(torso + 180 - upper),
    elbowAngle: elbow,
  };
}

export function buildSkeleton(pose: SidePose): Skeleton {
  const { root } = pose;
  let hip: Vec;
  if ('hip' in root) hip = root.hip;
  else if ('shoulder' in root) hip = polar(root.shoulder, pose.torso + 180, BONE.torso);
  else {
    // Walk from the hip to the foot first, then shift everything onto the contact.
    const leg = solveLeg({ x: 0, y: 0 }, pose.torso, pose.near.leg);
    const [contact, reached] = 'heel' in root ? [root.heel, leg.heel] : [root.toe, leg.toe];
    hip = { x: contact.x - reached.x, y: contact.y - reached.y };
  }
  const torso: Bone = { ...bone(hip, pose.torso, BONE.torso), bend: pose.spine };
  const neck = bone(torso.to, pose.torso + pose.neck, BONE.neck);
  const shoulder = polar(torso.to, pose.torso + 90, pose.scapula);
  const side = ({ arm, leg }: SidePose['near']) => ({
    arm: solveArm(shoulder, pose.torso, arm), leg: solveLeg(hip, pose.torso, leg),
  });
  return { torso, neck, head: bone(neck.to, neck.angle, 1), near: side(pose.near), far: side(pose.far) };
}

/** Named points for bands and other props. */
export function sidePoints({ torso, near, far }: Skeleton): Record<string, Vec> {
  const limb = (name: string, { arm, leg }: Skeleton['near']) => ({
    [`${name}-hand`]: arm.hand.to, [`${name}-elbow`]: arm.forearm.from, [`${name}-knee`]: leg.shank.from,
    [`${name}-toe`]: leg.toe, [`${name}-heel`]: leg.heel, [`${name}-ankle`]: leg.foot.from,
    [`${name}-sole`]: { x: (leg.heel.x + leg.toe.x) / 2, y: (leg.heel.y + leg.toe.y) / 2 },
  });
  return { hip: torso.from, shoulder: torso.to, ...limb('near', near), ...limb('far', far) };
}

