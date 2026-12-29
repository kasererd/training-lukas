import type { AnimationData, Key } from './types.ts';
import { mix } from './vec.ts';

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export interface Moment<P> {
  pose: P;
  tension: number;
}

/** Length of the repeated part in ms. */
export function cycleLength({ keys, loopFrom = 0 }: Pick<AnimationData, 'keys' | 'loopFrom'>): number {
  return keys.slice(loopFrom).reduce((sum, key) => sum + key.move + key.hold, 0);
}

/**
 * Position at a point in time. It begins with the hold of the first key; after the last key
 * it moves on to `loopFrom`.
 */
export function momentAt<P>(keys: readonly Key<P>[], loopFrom: number, elapsedMs: number): Moment<P> {
  let index = 0;
  let t = elapsedMs;
  const before = keys.slice(0, loopFrom).reduce((sum, key, i) => sum + key.hold + (i > 0 ? key.move : 0), 0);
  const cycle = cycleLength({ keys, loopFrom } as Pick<AnimationData, 'keys' | 'loopFrom'>);
  // The first pass through `loopFrom` includes the way into it only when there is an intro.
  const intro = before + (loopFrom > 0 ? keys[loopFrom]!.move : 0);
  if (t >= intro) {
    t = (t - intro) % cycle;
    index = loopFrom;
  }
  for (;;) {
    const from = keys[index]!;
    if (t < from.hold) return { pose: from.pose, tension: from.tension };
    t -= from.hold;
    const next = index + 1 < keys.length ? index + 1 : loopFrom;
    const to = keys[next]!;
    if (t < to.move) {
      const p = to.linear ? t / to.move : easeInOut(t / to.move);
      return { pose: mix(from.pose, to.pose, p), tension: mix(from.tension, to.tension, p) };
    }
    t -= to.move;
    index = next;
  }
}
