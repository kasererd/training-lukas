import type { Pose } from '../skeleton.ts';
import type { AnimationData } from '../types.ts';

const TIMING = { rest: 600, up: 1100, hold: 700, down: 2200 };
const CAMERA = { x: -31, y: -9, width: 208, height: 186 };
const CEILING = 250;

/** Straight body from heel to head. */
const straight = (torso: number, scapula: number): Pose => ({ torso, hip: 0, knee: 0, ankle: 5, neck: 0, scapula });
/** Feet flat, shanks upright, hips stretched. */
const kneesBent = (torso: number, scapula: number): Pose => ({ ...straight(torso, scapula), knee: 90 - torso, ankle: 0 });

const ON_BOX: AnimationData = {
  poses: { start: straight(2, 3), end: straight(27.15, -2) },
  timing: TIMING,
  contacts: {
    heel: { x: 0, y: 30 },
    strap: { anchor: { x: 105.5, y: CEILING }, length: 151.4, startAngle: -80, endAngle: -91.4 },
  },
  props: { boxHeight: 30 },
  camera: CAMERA,
};

/** Index 0 is level 1. */
export const RING_ROW_LEVELS: readonly AnimationData[] = [
  {
    poses: { start: straight(45, 3), end: straight(74.28, -2) },
    timing: TIMING,
    contacts: {
      heel: { x: 0, y: 0 },
      strap: { anchor: { x: -53, y: CEILING }, length: 147.4, startAngle: -44, endAngle: -60.8 },
    },
    props: {},
    camera: CAMERA,
  },
  {
    poses: { start: kneesBent(3, 3), end: kneesBent(42.45, -2) },
    timing: TIMING,
    contacts: {
      heel: { x: 0, y: 0 },
      strap: { anchor: { x: 15.1, y: CEILING }, length: 143.9, startAngle: -68, endAngle: -78.5 },
    },
    props: {},
    camera: CAMERA,
  },
  {
    poses: { start: straight(12, 3), end: straight(38.95, -2) },
    timing: TIMING,
    contacts: {
      heel: { x: 0, y: 0 },
      strap: { anchor: { x: 76.9, y: CEILING }, length: 162.2, startAngle: -74, endAngle: -86.9 },
    },
    props: {},
    camera: CAMERA,
  },
  ON_BOX,
  { ...ON_BOX, timing: { ...TIMING, hold: 3000 } },
];
