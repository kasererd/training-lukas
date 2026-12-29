import type { FrontLeg, FrontPose } from '../front.ts';
import { type ArmPose, type LegPose, buildSkeleton } from '../side.ts';
import type { FrontAnimation, SideAnimation } from '../types.ts';
import { polar, solveTwoBones } from '../vec.ts';
import { STRAIGHT_LEG, key, onToes, plankShoulder, plankTorso, side } from './tools.ts';

// Hip bridge: lying on the back, head to the right. Shoulders and heels stay in place.
const SHOULDER = { x: 0, y: 13 };
const ARM_ON_MAT: ArmPose = { wrist: { x: -55.3, y: 5 }, hand: 180 };

function hipBridge(height: number, single: boolean, hold = 1000): SideAnimation {
  // Highest position: shoulder, hip and knee in one line.
  const tilt = height === 40 ? 34 : height ? 30 : 23;
  const knee = polar(SHOULDER, 180 - tilt, 93);
  const foot = height ? 140 : 180;
  const ankleY = height ? height + 4.6 : 7;
  const leg: LegPose = { at: { x: knee.x - Math.sqrt(43 ** 2 - (knee.y - ankleY) ** 2), y: ankleY }, foot };
  const pose = (torso: number, freeHip: number) => side({
    root: { shoulder: SHOULDER }, torso, neck: -torso, arm: ARM_ON_MAT, leg,
    ...(single && { farLeg: { hip: freeHip, knee: 8, ankle: 10 } }),
  });
  return {
    view: 'side', keys: [key(pose(0, 42), 1700, 500), key(pose(-tilt, 2), 1200, hold, 1)], end: 1,
    camera: { x: -165, y: -9, width: 215, height: 130 },
    props: { mat: { x: -75, width: 115 }, ...(height && { boxes: [{ x: -150, width: 50, height }] }) },
  };
}
export const HIP_BRIDGE_LEVELS: readonly SideAnimation[] =
  [hipBridge(30, false), hipBridge(0, true), hipBridge(30, true), hipBridge(40, true), hipBridge(40, true, 3000)];

// Lying face down, head to the left.
function backExtension(low: ArmPose, high: ArmPose, legs: boolean, hold = 2000): SideAnimation {
  const pose = (torso: number, spine: number, arm: ArmPose, lift: number) => side({
    root: { hip: { x: 0, y: 11 } }, torso, spine, neck: -4, arm, leg: { hip: torso - 180 - lift, knee: 0, ankle: 55 },
  });
  return {
    view: 'side', end: 1, camera: { x: -125, y: -9, width: 240, height: 90 }, props: { mat: { x: -105, width: 195 } },
    keys: [key(pose(177, 0, low, 0), 1500, 600), key(pose(168, -2, high, legs ? 7 : 0), 1200, hold, 1)],
  };
}
const BESIDE: ArmPose = { shoulder: 2, elbow: 0, reach: 1 };
const BESIDE_HIGH: ArmPose = { shoulder: -6, elbow: 0, reach: 1 };
const W: ArmPose = { shoulder: 27, elbow: 148, reach: 0.65 };
const Y_LOW: ArmPose = { shoulder: 169, elbow: 4, reach: 0.85 };
const Y_HIGH: ArmPose = { shoulder: 176, elbow: 4, reach: 0.85 };
export const PRONE_BACK_EXTENSION_LEVELS: readonly SideAnimation[] = [
  backExtension(BESIDE, BESIDE_HIGH, false), backExtension(W, W, false), backExtension(Y_LOW, Y_HIGH, false),
  backExtension(Y_LOW, Y_HIGH, true), backExtension(Y_LOW, Y_HIGH, true, 4000),
];

// Forearm plank: first from the knees into position, then hold and breathe.
function plank(feet: number, options: { lift?: true; forward?: number } = {}): SideAnimation {
  const { lift, forward = 0 } = options;
  const toe = { x: 0, y: feet };
  const shoulderY = 5 + Math.sqrt(30 ** 2 - forward ** 2);
  const torso = plankTorso(toe, shoulderY);
  const shoulder = plankShoulder(toe, torso);
  const arm: ArmPose = { wrist: { x: shoulder.x - forward - 26, y: 5 }, hand: 180 };
  /** Stretched leg on the toes, or lifted by some degrees. */
  const stretched = (raised: number) => {
    const { foot } = buildSkeleton(side({ root: { shoulder }, torso, arm, leg: { ...STRAIGHT_LEG, hip: -raised } })).near.leg;
    return { at: foot.from, foot: foot.angle };
  };
  const pose = (spine: number, near = 0, far = 0) =>
    side({ root: { shoulder }, torso, spine, arm, leg: stretched(near), farLeg: stretched(far) });
  // Before: knees on the floor with the toes in place; on the box the feet still move back.
  const straight = stretched(0);
  const kneeling = onToes(toe, 285);
  const knee = polar(kneeling.at, 180 + 15.5, 43);
  const before = feet
    ? side({ root: { shoulder }, torso: torso + 14, arm, leg: { ...straight, at: { x: straight.at.x - 12, y: straight.at.y } } })
    : side({ root: { shoulder }, torso: solveTwoBones(shoulder, knee, 50, 43, 1).first + 180, arm, leg: kneeling });
  const hold = lift
    ? [key(pose(1), 600, 500, 1), key(pose(1, 13), 600, 500, 1), key(pose(1), 600, 500, 1), key(pose(1, 0, 13), 600, 500, 1)]
    : [key(pose(0.4), 1800, 0, 0.8), key(pose(1.6), 1600, 0, 1)];
  return {
    view: 'side', keys: [key(before, 0, 600), ...hold], loopFrom: 1, end: 1, camera: { x: -200, y: -9, width: 240, height: 105 },
    props: { mat: { x: -190, width: 145 }, ...(feet && { boxes: [{ x: -18, width: 40, height: feet }] }) },
  };
}
export const PLANK_LEVELS: readonly SideAnimation[] = [plank(0), plank(30), plank(0, { lift: true }), plank(0, { forward: 10 })];

// Side plank from the front, head to the left; "a" is the lower side.
function sidePlank(torso: number, [a, b]: readonly [FrontLeg, FrontLeg], box?: number): FrontAnimation {
  const pose = (angle: number): FrontPose => ({
    root: { elbow: { x: 0, y: 5 }, upper: 270 }, torso: angle, neck: 0, turn: 0,
    a: { arm: { upper: 270, upperLength: 1, fore: 192, foreLength: 0.3 }, leg: a },
    b: { arm: { upper: 25, upperLength: 0.95, fore: 283, foreLength: 0.75 }, leg: b },
  });
  return {
    view: 'front', loopFrom: 1, end: 1, camera: { x: -50, y: -9, width: 215, height: 120 },
    keys: [key(pose(box ? 160 : 138), 0, 700), key(pose(torso), 1500, 0, 0.8), key(pose(torso + 0.8), 1700, 0, 1)],
    props: { mat: { x: -35, width: box ? 105 : 190 }, ...(box && { boxes: [{ x: 118, width: 40, height: box }] }) },
  };
}
const stacked = (x: number, low: number, high: number): [FrontLeg, FrontLeg] => [{ ankle: { x, y: low } }, { ankle: { x, y: high } }];
export const SIDE_PLANK_LEVELS: readonly FrontAnimation[] = [
  sidePlank(152, [
    { knee: { x: 90, y: 6 }, ankle: { x: 102, y: 6 } }, { knee: { x: 91, y: 14 }, ankle: { x: 104, y: 13 } },
  ]),
  sidePlank(162, stacked(134, 5, 13)), sidePlank(162, stacked(134, 5, 44)), sidePlank(174, stacked(138, 35, 43), 30),
];

const allFours = (spine: number, neck: number) => side({
  root: { hip: { x: 0, y: 49 } }, torso: 169, spine, neck,
  arm: { wrist: { x: -54, y: 5 }, hand: 180 }, leg: { hip: 79, knee: 90, ankle: 55 },
});
export const CAT_COW: SideAnimation = {
  view: 'side', keys: [key(allFours(-5, -28), 2400, 400, 1), key(allFours(8, 38), 2400, 400, 1)], end: 1,
  props: { mat: { x: -95, width: 165 } }, camera: { x: -115, y: -9, width: 200, height: 115 },
};

