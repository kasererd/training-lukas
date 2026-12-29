import type { AnimationData } from '../types.ts';
import * as floor from './floor.ts';
import * as small from './hands-feet.ts';
import { RING_PULL_UP_LEVELS } from './pull-up.ts';
import * as push from './push.ts';
import { RING_ROW_LEVELS, RING_ROW_UNDERHAND_LEVELS } from './rows.ts';
import * as standing from './standing.ts';

/** One entry per level, or a single one that fits all levels. */
export const ANIMATIONS: Record<string, readonly AnimationData[] | AnimationData> = {
  'ring-pull-up': RING_PULL_UP_LEVELS,
  'feet-elevated-push-up': push.FEET_ELEVATED_PUSH_UP_LEVELS,
  'ring-row': RING_ROW_LEVELS,
  'hip-bridge': floor.HIP_BRIDGE_LEVELS,
  'face-pull': standing.FACE_PULL_LEVELS,
  'prone-back-extension': floor.PRONE_BACK_EXTENSION_LEVELS,
  'pike-push-up': push.PIKE_PUSH_UP_LEVELS,
  'ring-row-underhand': RING_ROW_UNDERHAND_LEVELS,
  'slow-push-up': push.SLOW_PUSH_UP_LEVELS,
  'bulgarian-split-squat': standing.BULGARIAN_SPLIT_SQUAT_LEVELS,
  'side-plank': floor.SIDE_PLANK_LEVELS,
  plank: floor.PLANK_LEVELS,
  'wrist-extension': small.WRIST_EXTENSION_LEVELS,
  'forearm-rotation': small.FOREARM_ROTATION_LEVELS,
  'forefoot-dome': small.FOREFOOT_DOME,
  'toe-spread': small.TOE_SPREAD,
  'band-eversion': small.BAND_EVERSION_LEVELS,
  'single-leg-stand': standing.SINGLE_LEG_STAND_LEVELS,
  'calf-stretch': standing.CALF_STRETCH,
  'jumping-jacks': standing.JUMPING_JACKS,
  'step-jacks': standing.STEP_JACKS,
  'arm-circles': standing.ARM_CIRCLES,
  'cat-cow': floor.CAT_COW,
  'air-squat': standing.AIR_SQUAT,
  'lunge-twist': standing.LUNGE_TWIST,
};

export function animationOf(id: string, level: number): AnimationData {
  const found = ANIMATIONS[id];
  const data = found && 'view' in found ? found : found?.[level - 1];
  if (!data) throw new Error(`No animation for ${id}, level ${level}`);
  return data;
}
