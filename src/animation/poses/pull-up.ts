import type { FrontLeg, FrontPose } from '../front.ts';
import type { FrontAnimation, Key, Props } from '../types.ts';
import { key, symmetric } from './tools.ts';

const GRIP_X = 22;
/** Height of the hip below the hands: arms stretched, and chin at the rings. */
const LOW = 113;
const HIGH = 59;

const at = (gripY: number, below: number, leg: FrontLeg, other?: FrontLeg): FrontPose => {
  // At the top the elbows point down to the ribs and a little away from the viewer.
  const up = (LOW - below) / (LOW - HIGH);
  const arm = { grip: { x: -GRIP_X, y: gripY }, upperLength: 1 - 0.25 * up, foreLength: 1 - 0.1 * up };
  const pose = symmetric(gripY - below, { arm, leg });
  return other ? { ...pose, b: { ...pose.b, leg: other } } : pose;
};
const pullUp = (keys: readonly Key<FrontPose>[], height: number, props: Props = {}): FrontAnimation => ({
  view: 'back', keys, end: 1, camera: { x: -height / 2, y: -9, width: height, height },
  props: { rings: [{ x: -GRIP_X, y: 270 }, { x: GRIP_X, y: 270 }], ...props },
});
const reps = (gripY: number, low: FrontLeg, high: FrontLeg, others: [FrontLeg, FrontLeg] | [] = []) => [
  key(at(gripY, LOW, low, others[0]), 2200, 600), key(at(gripY, HIGH, high, others[1]), 1200, 500, 1),
];

const LOW_RINGS = 148;
const squat: FrontLeg = { knee: { x: -17, y: 47 }, ankle: { x: -12, y: 7 } };
const stand: FrontLeg = { knee: { x: -12, y: 47 }, ankle: { x: -12, y: 7 } };
const onBox = (kneeY: number): FrontLeg => ({ knee: { x: -10, y: kneeY }, ankle: { x: -9, y: 37 } });
const lifted = (hipY: number): FrontLeg => ({ knee: { x: 13, y: hipY - 22 }, ankle: { x: 11, y: hipY - 40 } });
/** Knees bent backwards, feet in the air. */
const feetUp = (hipY: number): FrontLeg => ({ knee: { x: -9, y: hipY - 40 }, ankle: { x: -7, y: hipY - 47 } });
const HIGH_RINGS = 218;
const hanging = (hipY: number): FrontLeg => ({ knee: { x: -8, y: hipY - 43 }, ankle: { x: -6, y: hipY - 84 } });
const free = reps(HIGH_RINGS, hanging(HIGH_RINGS - LOW), hanging(HIGH_RINGS - HIGH));

export const RING_PULL_UP_LEVELS: readonly FrontAnimation[] = [
  pullUp(reps(LOW_RINGS, squat, stand), 190),
  pullUp(reps(158, onBox(50), onBox(66)), 200, { boxes: [{ x: -25, width: 50, height: 30 }] }),
  pullUp(reps(LOW_RINGS, squat, stand, [lifted(LOW_RINGS - LOW + 26), lifted(LOW_RINGS - HIGH)]), 190),
  pullUp([
    key(at(168, LOW, { knee: { x: -14, y: 49 }, ankle: { x: -12, y: 7 } }), 500, 500),
    key(at(168, HIGH + 17, { knee: { x: -12, y: 49 }, ankle: { x: -12, y: 7 } }), 1200, 100, 1),
    key(at(168, HIGH, feetUp(168 - HIGH)), 500, 200, 1),
    key(at(168, LOW, feetUp(168 - LOW)), 5000, 0, 0.6),
  ], 205),
  pullUp(free, 250),
  pullUp(free, 250, { backpack: true }),
];
