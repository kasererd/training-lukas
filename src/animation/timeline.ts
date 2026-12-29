import type { AnimationData } from './types.ts';

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function cycleLength({ timing }: AnimationData): number {
  return timing.rest + timing.up + timing.hold + timing.down;
}

/** Progress 0 (start pose) to 1 (end pose) at a point in time; loops. */
export function progressAt(data: AnimationData, elapsedMs: number): number {
  const { up, hold, down, rest } = data.timing;
  let t = elapsedMs % cycleLength(data);
  if (t < rest) return 0;
  t -= rest;
  if (t < up) return easeInOut(t / up);
  t -= up;
  if (t < hold) return 1;
  t -= hold;
  return 1 - easeInOut(t / down);
}
