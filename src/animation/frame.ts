import { type Skeleton, type Vec, buildSkeleton, mixPose, polar } from './skeleton.ts';
import type { AnimationData } from './types.ts';

export interface Frame {
  skeleton: Skeleton;
  strap: { anchor: Vec; grip: Vec; angle: number };
}

/** Everything that moves, for a progress between 0 (start pose) and 1 (end pose). */
export function frameAt(data: AnimationData, progress: number): Frame {
  const { heel, strap } = data.contacts;
  const angle = strap.startAngle + (strap.endAngle - strap.startAngle) * progress;
  const grip = polar(strap.anchor, angle, strap.length);
  const skeleton = buildSkeleton(mixPose(data.poses.start, data.poses.end, progress), heel, grip);
  return { skeleton, strap: { anchor: strap.anchor, grip, angle } };
}
