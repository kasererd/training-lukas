import type { CloseupPose, CloseupView } from './closeups.ts';
import type { FrontPose } from './front.ts';
import type { SidePose } from './side.ts';
import type { Vec } from './vec.ts';

/** One position. The figure moves here in `move` ms and then stays for `hold` ms. */
export interface Key<P> {
  pose: P;
  move: number;
  hold: number;
  /** 0 = relaxed, 1 = working; thickens the highlighted muscles. */
  tension: number;
  /** Even speed instead of slow start and end, for circles. */
  linear?: true;
}

export interface Box {
  /** Left edge. */
  x: number;
  width: number;
  height: number;
}

/** Things that do not move, and things held by or fixed to the figure. */
export interface Props {
  boxes?: readonly Box[];
  mat?: { x: number; width: number };
  /** Height at which the floor ends in the back, for views slightly from above. */
  floorDepth?: number;
  /** Wall to the left of x. */
  wall?: number;
  /** Ceiling points of the two straps; the rings are in the hands. */
  rings?: readonly Vec[];
  /** Rings that hang free, e.g. to hold the band. */
  freeRings?: readonly { anchor: Vec; grip: Vec }[];
  /** Lines between named points of the figure or fixed points. */
  bands?: readonly (readonly (string | Vec)[])[];
  backpack?: true;
}

interface Common<P> {
  keys: readonly Key<P>[];
  /** Keys before this one are shown only once, e.g. getting into a plank. */
  loopFrom?: number;
  /** Key shown as "Ende" with reduced motion. */
  end: number;
  props: Props;
  /** Visible area in cm: left edge, bottom edge, width, height. */
  camera: { x: number; y: number; width: number; height: number };
}

export interface SideAnimation extends Common<SidePose> { view: 'side' }
export interface FrontAnimation extends Common<FrontPose> { view: 'front' | 'back' }
export interface CloseupAnimation extends Common<CloseupPose> { view: CloseupView }

/** Pure data: one exercise level as it is animated. */
export type AnimationData = SideAnimation | FrontAnimation | CloseupAnimation;
