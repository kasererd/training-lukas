// Helpers to write poses down. They run once when the app starts.
import type { FrontPose } from '../front.ts';
import { type ArmPose, BONE, type LegPose, type Root, type SidePose, buildSkeleton } from '../side.ts';
import type { Key } from '../types.ts';
import { type Vec, distance, polar } from '../vec.ts';

export const key = <P>(pose: P, move: number, hold: number, tension = 0): Key<P> => ({ pose, move, hold, tension });

interface SideInput {
  root: Root;
  torso: number;
  arm: ArmPose;
  leg: LegPose;
  farArm?: ArmPose;
  farLeg?: LegPose;
  spine?: number;
  neck?: number;
  scapula?: number;
}

/** Side pose; the far limbs do the same as the near ones unless given. */
export const side = ({ root, torso, arm, leg, farArm = arm, farLeg = leg, spine = 0, neck = 0, scapula = 0 }: SideInput): SidePose =>
  ({ root, torso, spine, neck, scapula, near: { arm, leg }, far: { arm: farArm, leg: farLeg } });

/** Leg standing on the toes; `foot` is the direction heel to toes. */
export function onToes(toe: Vec, foot: number): { at: Vec; foot: number } {
  const offset = polar(polar({ x: 0, y: 0 }, foot + 90, BONE.heel), foot, BONE.foot);
  return { at: { x: toe.x - offset.x, y: toe.y - offset.y }, foot };
}

/** Finds x between low and high where the rising function reaches the target. */
export function solve(f: (x: number) => number, target: number, low: number, high: number): number {
  let [a, b] = [low, high];
  for (let i = 0; i < 50; i++) {
    const middle = (a + b) / 2;
    if (f(middle) < target) a = middle;
    else b = middle;
  }
  return (a + b) / 2;
}

/** Straight body on the toes, facing the floor. */
export const STRAIGHT_LEG: LegPose = { hip: 0, knee: 0, ankle: 0 };
const ANY_ARM: ArmPose = { shoulder: 90, elbow: 0, reach: 1 };

const plankSkeleton = (toe: Vec, torso: number) =>
  buildSkeleton(side({ root: { toe }, torso, arm: ANY_ARM, leg: STRAIGHT_LEG }));

export const plankShoulder = (toe: Vec, torso: number): Vec => plankSkeleton(toe, torso).torso.to;

/** Direction of a straight body on the toes whose shoulders are at the given height. */
export const plankTorso = (toe: Vec, shoulderHeight: number): number =>
  -solve((x) => plankShoulder(toe, -x).y, shoulderHeight, -230, -100);

/** Same, but with the shoulders at a given distance from the hands. */
export const plankTorsoNear = (toe: Vec, grip: Vec, gap: number, from: number): number =>
  solve((x) => -distance(plankShoulder(toe, x), grip), -gap, from, from + 20);

const mirrorX = ({ x, y }: Vec): Vec => ({ x: -x, y });
function mirrorSide({ arm, leg }: FrontPose['a']): FrontPose['a'] {
  return {
    arm: 'grip' in arm ? { ...arm, grip: mirrorX(arm.grip) } : { ...arm, upper: 180 - arm.upper, fore: 180 - arm.fore },
    leg: 'knee' in leg ? { knee: mirrorX(leg.knee), ankle: mirrorX(leg.ankle) } : { ankle: mirrorX(leg.ankle) },
  };
}

/** Left and right swapped. */
export function mirrored(pose: FrontPose): FrontPose {
  if (!('hip' in pose.root)) throw new Error('Only standing poses can be mirrored');
  return {
    root: { hip: mirrorX(pose.root.hip) }, torso: 180 - pose.torso, neck: -pose.neck, turn: -pose.turn,
    a: mirrorSide(pose.b), b: mirrorSide(pose.a),
  };
}

/** Upright, both sides the same; described for the side on the left of the picture. */
export const symmetric = (hipY: number, a: FrontPose['a']): FrontPose =>
  ({ root: { hip: { x: 0, y: hipY } }, torso: 90, neck: 0, turn: 0, a, b: mirrorSide(a) });
