import { ARM_REACH, type ArmPose } from '../side.ts';
import type { Key, Props, SideAnimation } from '../types.ts';
import type { SidePose } from '../side.ts';
import { type Vec, polar } from '../vec.ts';
import { STRAIGHT_LEG, key, onToes, plankShoulder, plankTorso, plankTorsoNear, side } from './tools.ts';

const PALM = 3; // height of the wrist above the surface
const box = (height: number, x: number) => ({ x, width: 40, height });
const CAMERA = { x: -188, y: -9, width: 226, height: 140 };

interface Tempo {
  down: number;
  bottom: number;
}
const NORMAL: Tempo = { down: 1500, bottom: 200 };
const slow = (bottom: number): Tempo => ({ down: 3000, bottom });

const press = (top: SidePose, bottom: SidePose, tempo: Tempo): readonly Key<SidePose>[] =>
  [key(top, 1000, 500, 0.3), key(bottom, tempo.down, tempo.bottom, 1)];

/** Push-up with the hands on the floor or a box; `feet` and `hands` are heights. */
function pushUp(feet: number, hands: number, tempo: Tempo, backpack?: true): SideAnimation {
  const toe = { x: 0, y: feet };
  const top = plankTorso(toe, hands + 60);
  const bottom = plankTorso(toe, hands + (hands > 0 ? 22 : 17));
  // Beside the chest at the bottom, but still in reach with stretched arms at the top.
  const high = plankShoulder(toe, top).x;
  const wrist = { x: Math.min(high + 8, Math.max(high - 8, plankShoulder(toe, bottom).x + 8)), y: hands + PALM };
  const pose = (torso: number, scapula: number) =>
    side({ root: { toe }, torso, scapula, arm: { wrist, hand: 180 }, leg: STRAIGHT_LEG });
  const boxes = [...(feet ? [box(feet, -8)] : []), ...(hands ? [box(hands, wrist.x - 28)] : [])];
  return {
    view: 'side', keys: press(pose(top, 2), pose(bottom, -1), tempo), end: 1,
    props: { boxes, ...(backpack && { backpack }) }, camera: CAMERA,
  };
}

/** Push-up in the rings; `torso` is the direction of the body with stretched arms. */
function ringPushUp(torso: number, armAngle: number, camera: SideAnimation['camera']): SideAnimation {
  const toe = { x: 0, y: 0 };
  const grip = polar(plankShoulder(toe, torso), armAngle, ARM_REACH * 0.99);
  const pose = (angle: number, scapula: number) =>
    side({ root: { toe }, torso: angle, scapula, arm: { grip }, leg: STRAIGHT_LEG });
  return {
    view: 'side', keys: press(pose(torso, 2), pose(plankTorsoNear(toe, grip, 21, torso), -1), slow(200)), end: 1,
    props: { rings: [{ x: grip.x, y: 250 }] }, camera,
  };
}

export const FEET_ELEVATED_PUSH_UP_LEVELS: readonly SideAnimation[] = [
  pushUp(0, 40, NORMAL), pushUp(0, 0, NORMAL), pushUp(30, 0, NORMAL), pushUp(40, 0, NORMAL), pushUp(50, 0, NORMAL),
  pushUp(50, 0, NORMAL, true),
];

const low = plankTorso({ x: 0, y: 0 }, 75);
export const SLOW_PUSH_UP_LEVELS: readonly SideAnimation[] = [
  pushUp(0, 0, slow(200)), pushUp(0, 0, slow(1000)),
  ringPushUp(120, 228, { x: -150, y: -9, width: 200, height: 180 }), ringPushUp(low, 262, CAMERA),
];

/** Pike: the hip stays high, the head goes down in front of the hands. */
function pike(feet: number, foot: number, startTorso: number, endTorso: number): SideAnimation {
  const leg = onToes({ x: -12, y: feet }, foot);
  const ankle = leg.at;
  const hipAt = (shoulderY: number, torso: number): Vec => {
    const y = shoulderY - polar({ x: 0, y: 0 }, torso, 50).y;
    return { x: ankle.x - Math.sqrt(Math.max(0, 85 ** 2 - (y - ankle.y) ** 2)), y };
  };
  const startHip = hipAt(56, startTorso);
  const wrist = { x: polar(startHip, startTorso, 50).x - 11, y: PALM };
  const arm: ArmPose = { wrist, hand: 180 };
  const pose = (shoulderY: number, torso: number) =>
    side({ root: { hip: hipAt(shoulderY, torso) }, torso, arm, leg, neck: -5 });
  const props: Props = feet ? { boxes: [box(feet, -24)] } : {};
  return {
    view: 'side', keys: press(pose(56, startTorso), pose(35, endTorso), NORMAL), end: 1, props,
    camera: { x: -150, y: -9, width: 190, height: 145 },
  };
}

export const PIKE_PUSH_UP_LEVELS: readonly SideAnimation[] = 
  [pike(0, 215, 228, 243), pike(30, 226, 238, 250), pike(40, 234, 242, 252), pike(50, 240, 245, 254)];
