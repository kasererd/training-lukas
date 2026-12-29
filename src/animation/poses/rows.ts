import { type Skeleton, buildSkeleton } from '../side.ts';
import type { Props, SideAnimation } from '../types.ts';
import { distance, direction, polar } from '../vec.ts';
import { key, side, solve } from './tools.ts';

const CAMERA = { x: -31, y: -9, width: 208, height: 186 };
const CEILING = 250;

interface Row {
  /** Body direction at the start: 90 = upright, 0 = level. */
  torso: number;
  /** Feet flat, shanks upright, hips stretched. */
  kneesBent?: true;
  heelY?: number;
  anchorX: number;
  strap: number;
  /** Direction of the strap at the start. */
  swing: number;
  hold?: number;
}

const LEVELS: readonly Row[] = [
  { torso: 45, anchorX: -53, strap: 147.4, swing: -44 },
  { torso: 3, kneesBent: true, anchorX: 15.1, strap: 143.9, swing: -68 },
  { torso: 12, anchorX: 76.9, strap: 162.2, swing: -74 },
  { torso: 2, heelY: 30, anchorX: 105.5, strap: 151.4, swing: -80 },
  { torso: 2, heelY: 30, anchorX: 105.5, strap: 151.4, swing: -80, hold: 3000 },
];

/** Where the rings touch the ribs, `below` cm from the shoulder. */
export const ribs = ({ torso }: Skeleton, below: number) =>
  polar(polar(torso.to, torso.angle, -below), torso.angle + 90, 14);

function row({ torso, kneesBent, heelY = 0, anchorX, strap, swing, hold = 700 }: Row, below: number): SideAnimation {
  const anchor = { x: anchorX, y: CEILING };
  const pose = (angle: number, scapula: number, armSwing: number) => side({
    root: { heel: { x: 0, y: heelY } }, torso: angle, scapula,
    arm: { anchor, length: strap, swing: armSwing },
    leg: kneesBent ? { hip: 0, knee: 90 - angle, ankle: 0 } : { hip: 0, knee: 0, ankle: 5 },
  });
  const target = (angle: number) => ribs(buildSkeleton(pose(angle, -2, swing)), below);
  // The body rises until the ribs reach the circle on which the rings swing.
  const end = solve((angle) => -distance(target(angle), anchor), -strap, torso, torso + 45);
  const props: Props = {
    rings: [anchor], ...(heelY > 0 && { boxes: [{ x: -30, width: 40, height: heelY }] }),
  };
  return {
    view: 'side',
    keys: [key(pose(torso, 3, swing), 2200, 600), key(pose(end, -2, direction(anchor, target(end))), 1100, hold, 1)],
    end: 1, props, camera: CAMERA,
  };
}

export const RING_ROW_LEVELS = LEVELS.map((level) => row(level, 21));
/** Underhand: elbows close to the body, rings to the lowest ribs. */
export const RING_ROW_UNDERHAND_LEVELS = LEVELS.map((level) => row(level, 27));
