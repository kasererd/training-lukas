import type { AnimationData } from '../types.ts';
import { RING_ROW_LEVELS } from './ring-row.ts';

const LEVELS: Record<string, readonly AnimationData[]> = { 'ring-row': RING_ROW_LEVELS };

/** Undefined while an animation is still missing. */
export const animationOf = (exerciseId: string, level: number): AnimationData | undefined =>
  LEVELS[exerciseId]?.[level - 1];
