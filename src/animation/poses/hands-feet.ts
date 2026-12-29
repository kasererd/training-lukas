import type { CloseupView } from '../closeups.ts';
import type { CloseupAnimation, Props, SideAnimation } from '../types.ts';
import { key, side } from './tools.ts';

// Sitting on the box, forearm on the thigh, band from the hand to the foot.
const WRIST = { x: -47, y: 63 };
const seated = (hand: number, helping: boolean) => side({
  root: { hip: { x: 0, y: 51 } }, torso: 128, neck: 8, arm: { wrist: WRIST, hand },
  farArm: { grip: helping ? { x: -53, y: 60 - (hand - 180) * 0.12 } : { x: -58, y: 50 } }, leg: { at: { x: -43, y: 7 }, foot: 180 },
});
const wristExtension = (bands: Props['bands']): SideAnimation => ({
  view: 'side', end: 1, camera: { x: -100, y: -9, width: 150, height: 138 },
  props: { boxes: [{ x: -14, width: 40, height: 40 }], bands: bands! },
  // The other hand helps up; the way down is slow and without help.
  keys: [
    key(seated(222, false), 3500, 300), key(seated(222, true), 500, 100), key(seated(142, true), 900, 200, 1), key(seated(142, false), 500, 200, 1),
  ],
});
const SINGLE_BAND = [['near-hand', { x: -52, y: 1 }]] as const;
const DOUBLE_BAND = [...SINGLE_BAND, ['near-hand', { x: -56, y: 1 }]] as const;
export const WRIST_EXTENSION_LEVELS: readonly SideAnimation[] =
  [wristExtension(SINGLE_BAND), wristExtension(SINGLE_BAND), wristExtension(DOUBLE_BAND)];

const closeup = (
  view: CloseupView, value: number, layers: 1 | 2, times: { go: number; hold: number; back: number }, camera: CloseupAnimation['camera'],
): CloseupAnimation => ({
  view, end: 1, props: {}, camera,
  keys: [key({ value: 0, layers }, times.back, 700), key({ value, layers }, times.go, times.hold, 1)],
});

/** Single band on level 1 and 2, doubled on level 3. */
const BAND_LAYERS = [1, 1, 2] as const;
export const FOREARM_ROTATION_LEVELS = BAND_LAYERS.map((layers) =>
  closeup('hand-top', 180, layers, { go: 1800, hold: 400, back: 1800 }, { x: -130, y: -170, width: 260, height: 316 }));
export const FOREFOOT_DOME = closeup('forefoot', 1, 1, { go: 1200, hold: 5000, back: 1500 }, { x: -72, y: -9, width: 144, height: 120 });
export const TOE_SPREAD = closeup('foot-top', 1, 1, { go: 900, hold: 3000, back: 900 }, { x: -112, y: -60, width: 224, height: 280 });
export const BAND_EVERSION_LEVELS = BAND_LAYERS.map((layers) =>
  closeup('feet-top', 28, layers, { go: 1100, hold: 1000, back: 3000 }, { x: -140, y: -70, width: 320, height: 300 }));
