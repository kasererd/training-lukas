import type { Pose, Vec } from './skeleton.ts';

/** Pure data: one exercise level as it is animated. */
export interface AnimationData {
  poses: { start: Pose; end: Pose };
  /** Durations in ms: start -> end, hold, end -> start, rest. */
  timing: { up: number; hold: number; down: number; rest: number };
  contacts: {
    heel: Vec;
    /** The hand hangs on a strap: fixed ceiling point, length and direction at start and end. */
    strap: { anchor: Vec; length: number; startAngle: number; endAngle: number };
  };
  props: { boxHeight?: 30 | 40 | 50 };
  /** Visible area in cm: left edge, bottom edge, width, height. */
  camera: { x: number; y: number; width: number; height: number };
}
