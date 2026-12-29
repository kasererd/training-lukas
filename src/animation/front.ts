// Skeleton for views from the front or from behind. "a" is the side on the left of the picture.
import { BONE } from './side.ts';
import { type Bone, type Vec, bone, boneBetween, polar, solveTwoBones } from './vec.ts';

export const HALF_SHOULDERS = 17;
export const HALF_HIPS = 8.5;

export type FrontArm =
  /** Directions of the bones; the lengths (0..1) shrink when they point towards the viewer. */
  | { upper: number; upperLength: number; fore: number; foreLength: number }
  /** Hand closed around a point; the elbow points outwards and down. Lengths as above. */
  | { grip: Vec; upperLength: number; foreLength: number };

export type FrontLeg =
  /** Straight leg to a fixed ankle; shorter when it points towards the viewer. */
  | { ankle: Vec }
  | { knee: Vec; ankle: Vec };

export interface FrontPose {
  root: { hip: Vec } | { elbow: Vec; upper: number };
  /** Direction hip to neck, 90 = upright. */
  torso: number;
  neck: number;
  /** Head turned to the left (-1) or right (1) of the picture. */
  turn: number;
  a: { arm: FrontArm; leg: FrontLeg };
  b: { arm: FrontArm; leg: FrontLeg };
}

export interface FrontSide {
  upperArm: Bone;
  forearm: Bone;
  hand: Bone;
  thigh: Bone;
  shank: Bone;
  strain: number;
}

export interface FrontSkeleton {
  torso: Bone;
  neck: Bone;
  head: Bone;
  turn: number;
  a: FrontSide;
  b: FrontSide;
}

function solveSide(torso: Bone, { arm, leg }: FrontPose['a'], sign: 1 | -1): FrontSide {
  const across = torso.angle + 90 * sign;
  const shoulder = polar(torso.to, across, HALF_SHOULDERS);
  const hip = polar(torso.from, across, HALF_HIPS);
  let upperArm: Bone;
  let forearm: Bone;
  let handLength: number = BONE.hand;
  let strain = 0;
  if ('grip' in arm) {
    const upperLength = BONE.upperArm * arm.upperLength;
    const foreLength = (BONE.forearm + BONE.hand) * arm.foreLength;
    const solved = solveTwoBones(shoulder, arm.grip, upperLength, foreLength, sign);
    upperArm = bone(shoulder, solved.first, upperLength);
    forearm = bone(upperArm.to, solved.first - sign * solved.bend, BONE.forearm * arm.foreLength);
    handLength *= arm.foreLength;
    strain = solved.reach / (upperLength + foreLength);
  } else {
    upperArm = bone(shoulder, arm.upper, BONE.upperArm * arm.upperLength);
    forearm = bone(upperArm.to, arm.fore, BONE.forearm * arm.foreLength);
    handLength *= Math.max(0.6, arm.foreLength);
  }
  const knee = 'knee' in leg ? leg.knee : { x: (hip.x + leg.ankle.x) / 2, y: (hip.y + leg.ankle.y) / 2 };
  return {
    upperArm, forearm, strain, hand: bone(forearm.to, forearm.angle, handLength),
    thigh: boneBetween(hip, knee), shank: boneBetween(knee, leg.ankle),
  };
}

export function buildFront(pose: FrontPose): FrontSkeleton {
  let hip: Vec;
  if ('hip' in pose.root) hip = pose.root.hip;
  else {
    const shoulder = polar(pose.root.elbow, pose.root.upper + 180, BONE.upperArm);
    hip = polar(polar(shoulder, pose.torso - 90, HALF_SHOULDERS), pose.torso + 180, BONE.torso);
  }
  const torso = bone(hip, pose.torso, BONE.torso);
  const neck = bone(torso.to, pose.torso + pose.neck, BONE.neck);
  return {
    torso, neck, head: bone(neck.to, neck.angle, 1), turn: pose.turn,
    a: solveSide(torso, pose.a, 1), b: solveSide(torso, pose.b, -1),
  };
}

export function frontPoints({ a, b, torso }: FrontSkeleton): Record<string, Vec> {
  return { 'a-hand': a.hand.to, 'b-hand': b.hand.to, shoulder: torso.to, hip: torso.from };
}
