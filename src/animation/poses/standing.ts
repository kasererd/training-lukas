import type { FrontPose } from '../front.ts';
import type { ArmPose, SidePose } from '../side.ts';
import type { FrontAnimation, Key, Props, SideAnimation } from '../types.ts';
import { key, mirrored, onToes, side, symmetric } from './tools.ts';

type FrontArm = Extract<FrontPose['a']['arm'], { upper: number }>;
const arm = (upper: number, fore: number, upperLength = 1, foreLength = 1): FrontArm => ({ upper, upperLength, fore, foreLength });
const FRONT_CAMERA = { x: -115, y: -9, width: 230, height: 222 };
const HIP = 92.5;

// Face pull, seen from behind: the rings are in front of the person.
const STAND = { ankle: { x: -10, y: 7 } };
const reachOut = symmetric(HIP, { arm: arm(130, 70, 0.4, 0.4), leg: STAND });
const pulled = symmetric(HIP, { arm: arm(176, 72, 0.95, 0.85), leg: STAND });
const PULL = [key(reachOut, 1800, 500), key(pulled, 900, 1000, 1)];
const ringsAt = [-16, 16].map((x) => ({ anchor: { x, y: 250 }, grip: { x, y: 160 } }));
const band = (offset: number) =>
  ['a-hand', { x: -16, y: 160 - offset }, { x: 16, y: 160 - offset }, 'b-hand'] as const;
const facePull = (keys: readonly Key<FrontPose>[], props: Props): FrontAnimation =>
  ({ view: 'back', keys, end: 1, props, camera: FRONT_CAMERA });
const SINGLE: Props = { freeRings: ringsAt, bands: [band(0)] };

export const FACE_PULL_LEVELS: readonly FrontAnimation[] = [
  facePull(PULL, SINGLE), facePull(PULL, SINGLE), facePull(PULL, { freeRings: ringsAt, bands: [band(0), band(3)] }),
  facePull([
    { ...PULL[0]!, pose: { ...reachOut, root: { hip: { x: 0, y: HIP - 3 } } } }, PULL[1]!,
  ], { rings: [{ x: -22, y: 250 }, { x: 22, y: 250 }] }),
];

// Split squat: the near leg works in front, the far foot is behind.
const REAR_TOE = { x: 42, y: 0 };
function splitSquat(height: number, backpack?: true): SideAnimation {
  const hang: ArmPose = { shoulder: 8, elbow: 12, reach: 1 };
  const front = { at: { x: -34, y: 7 }, foot: 180 };
  const pose = (hipX: number, hipY: number, torso: number, foot: number, ankleY: number) => side({
    root: { hip: { x: hipX, y: hipY } }, torso, arm: hang, leg: front, farLeg: height ? { at: { x: 58, y: ankleY }, foot } : onToes(REAR_TOE, foot),
  });
  const keys = height
    ? [key(pose(-2, 84, 95, 318, height + 9), 1000, 400), key(pose(6, 52, 102, 350, height + 5), 1900, 300, 1)]
    : [key(pose(0, 83, 93, 245, 0), 1000, 400), key(pose(2, 50, 95, 264, 0), 1900, 300, 1)];
  return {
    view: 'side', keys, end: 1, camera: { x: -100, y: -9, width: 215, height: 185 },
    props: { ...(height && { boxes: [{ x: 50, width: height === 40 ? 30 : 40, height }] }), ...(backpack && { backpack }) },
  };
}
export const BULGARIAN_SPLIT_SQUAT_LEVELS: readonly SideAnimation[] =
  [splitSquat(0), splitSquat(30), splitSquat(40), splitSquat(40, true), splitSquat(40, true)];

const squatPose = (x: number, y: number, torso: number, shoulder: number, neck: number): SidePose => side({
  root: { hip: { x, y } }, torso, neck, arm: { shoulder, elbow: 6, reach: 1 }, leg: { at: { x: 6, y: 7 }, foot: 180 },
});
export const AIR_SQUAT: SideAnimation = {
  view: 'side', keys: [key(squatPose(5, 92, 90, 6, 0), 1500, 300), key(squatPose(35, 50, 128, 126, -20), 2000, 300, 1)],
  end: 1, props: {}, camera: { x: -100, y: -9, width: 205, height: 190 },
};

// Jumping jacks: together, in the air, apart, in the air.
const DOWN = arm(256, 263);
const UP = arm(118, 82);
const jack = (hipY: number, x: number, ankleY: number, arms: FrontArm) =>
  symmetric(hipY, { arm: arms, leg: { ankle: { x: -x, y: ankleY } } });
export const JUMPING_JACKS: FrontAnimation = {
  view: 'front', end: 2, props: {}, camera: FRONT_CAMERA,
  keys: [
    key(jack(91, 8, 7, DOWN), 200, 120), key(jack(98, 22, 14, arm(187, 172)), 220, 0, 1),
    key(jack(86, 38, 7, UP), 200, 120, 1), key(jack(97, 22, 14, arm(187, 172)), 220, 0, 1),
  ],
};
const together = jack(HIP, 8, 7, DOWN);
/** One foot taps to the side, both arms go up. */
const tap: FrontPose = {
  root: { hip: { x: 3, y: 91 } }, torso: 90, neck: 0, turn: 0,
  a: { arm: UP, leg: { ankle: { x: -36, y: 9 } } }, b: { arm: arm(62, 98), leg: { ankle: { x: 8, y: 7 } } },
};
export const STEP_JACKS: FrontAnimation = {
  view: 'front', end: 1, props: {}, camera: FRONT_CAMERA,
  keys: [key(together, 450, 100), key(tap, 450, 120, 1), key(together, 450, 100), key(mirrored(tap), 450, 120, 1)],
};

// Arm circles from the front: in front of and behind the body the arms look shorter.
const circle = (upper: number, length: number): Key<FrontPose> =>
  ({ pose: symmetric(HIP, { arm: arm(upper, upper - 4, length, length), leg: STAND }), move: 550, hold: 0, tension: 1, linear: true });
const [bottom, before, top, behind] = [circle(262, 1), circle(205, 0.5), circle(100, 1), circle(155, 0.62)];
/** Two rounds forwards, two backwards. */
const ROUND = [bottom!, behind!, top!, before!];
const BACK = [bottom!, before!, top!, behind!];
export const ARM_CIRCLES: FrontAnimation = {
  view: 'front', end: 2, props: {}, camera: FRONT_CAMERA, keys: [...ROUND, ...ROUND, ...BACK, ...BACK],
};

// Lunge seen slightly from the front: the front foot is lower in the picture than the rear one.
const REST_LEG = { knee: { x: -9, y: 50 }, ankle: { x: -9, y: 7 } };
const upright = symmetric(HIP, { arm: arm(258, 266), leg: REST_LEG });
const lunge: FrontPose = {
  root: { hip: { x: 0, y: 58 } }, torso: 90, neck: 0, turn: 0,
  a: { arm: arm(250, 180, 0.9, 0.5), leg: { knee: { x: -18, y: 48 }, ankle: { x: -18, y: 5 } } },
  b: { arm: arm(-70, 0, 0.9, 0.5), leg: { knee: { x: 16, y: 20 }, ankle: { x: 27, y: 25 } } },
};
const twist: FrontPose = {
  ...lunge, turn: -1,
  a: { ...lunge.a, arm: arm(183, 178) }, b: { ...lunge.b, arm: arm(-165, -178, 0.75, 0.9) },
};
export const LUNGE_TWIST: FrontAnimation = {
  view: 'front', end: 2, props: { floorDepth: 30 }, camera: FRONT_CAMERA,
  keys: [
    key(upright, 900, 200), key(lunge, 1100, 100, 1), key(twist, 800, 400, 1), key(lunge, 700, 0, 1),
    key(upright, 900, 200), key(mirrored(lunge), 1100, 100, 1), key(mirrored(twist), 800, 400, 1), key(mirrored(lunge), 700, 0, 1),
  ],
};

// Standing on one leg (right in the picture).
function oneLeg(armA: FrontPose['a']['arm'], armB: FrontArm, turning: boolean, props: Props): FrontAnimation {
  const pose = (turn: number, x: number): FrontPose => ({
    root: { hip: { x, y: 91 } }, torso: 90, neck: 0, turn,
    a: { arm: armA, leg: { knee: { x: -11, y: 62 }, ankle: { x: -10, y: 27 } } },
    b: { arm: armB, leg: { ankle: { x: 5, y: 7 } } },
  });
  return {
    view: 'front', end: turning ? 1 : 0, props, camera: FRONT_CAMERA,
    keys: turning
      ? [key(pose(0, -4), 1500, 300, 1), key(pose(-1, -4), 1500, 500, 1), key(pose(0, -4), 1500, 300, 1), key(pose(1, -4), 1500, 500, 1)]
      : [key(pose(0, -4.6), 1700, 0, 1), key(pose(0, -3.4), 1700, 0, 1)],
  };
}
const OUT_A = arm(228, 222);
const OUT_B = arm(-48, -42);
export const SINGLE_LEG_STAND_LEVELS: readonly FrontAnimation[] = [
  oneLeg({ grip: { x: -72, y: 138 }, upperLength: 1, foreLength: 1 }, OUT_B, false, { wall: -76 }), oneLeg(OUT_A, OUT_B, false, {}), oneLeg(OUT_A, OUT_B, true, {}),
];

// Calf stretch: the near leg is behind, stretched, with the heel on the floor.
const lean = (hipX: number, hipY: number, torso: number, tension: number, move: number) => key(side({
  root: { hip: { x: hipX, y: hipY } }, torso, arm: { wrist: { x: -51, y: 122 }, hand: 92 },
  leg: { at: { x: 32, y: 7 }, foot: 180 }, farLeg: { at: { x: -18, y: 7 }, foot: 180 },
}), move, tension ? 2500 : 500, tension);
export const CALF_STRETCH: SideAnimation = {
  view: 'side', end: 1, props: { wall: -56 }, camera: { x: -90, y: -9, width: 200, height: 190 },
  keys: [lean(6, 88.8, 95, 0, 1500), lean(-3, 85.3, 100, 1, 1800)],
};

