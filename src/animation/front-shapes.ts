// Outlines and muscles seen from the front and from behind.
import type { MuscleId } from '../data/muscles.ts';
import type { FrontSide, FrontSkeleton } from './front.ts';
import { type Limb, type MuscleArea, type Profile, closedCurve, limbPath, pointOn } from './shapes.ts';
import { type Bone, type Vec, polar } from './vec.ts';

export type FrontLimb = 'upperArm' | 'forearm' | 'thigh' | 'shank';

/** [position along the bone, width outwards, width inwards] in cm. */
const PROFILES: Record<FrontLimb, Profile> = {
  upperArm: [[-0.2, 2, 2], [-0.12, 5.4, 4.2], [0.05, 6.4, 5], [0.25, 5.8, 5], [0.55, 5, 4.8], [0.85, 4, 4], [1.04, 3.7, 3.7]],
  forearm: [[-0.04, 3.8, 3.8], [0.22, 4.9, 4.2], [0.5, 4.1, 3.6], [0.8, 3, 2.8], [1.03, 2.7, 2.6]],
  thigh: [[-0.12, 6.5, 5.5], [0.05, 9, 8], [0.3, 9, 8], [0.6, 7.4, 7], [0.9, 5.6, 5.6], [1.02, 5.2, 5.2]],
  shank: [[-0.03, 5, 5], [0.12, 5.4, 5], [0.32, 6, 5.6], [0.6, 4.6, 4.2], [0.88, 3.3, 3.3], [1.02, 3.4, 3.4]],
};
const TORSO: Profile = [
  [-0.24, 4, 4], [-0.16, 11, 11], [-0.04, 16.5, 16.5], [0.1, 16.5, 16.5], [0.36, 13.5, 13.5], [0.6, 15.5, 15.5],
  [0.82, 18.5, 18.5], [0.97, 17.5, 17.5], [1.05, 9, 9],
];

export const torsoLimb = (bone: Bone, sign: 1 | -1 = 1): Limb => ({ bone, profile: TORSO, side: 90 * sign });
export const frontLimb = (name: FrontLimb, side: FrontSide, sign: 1 | -1): Limb => ({
  bone: side[name], profile: PROFILES[name], side: -90 * sign,
});

interface Areas {
  /** Edges count from the middle (0) to the outline (1); drawn on both sides. */
  torso: readonly MuscleArea[];
  limbs: Record<FrontLimb, readonly MuscleArea[]>;
}

const area = (id: MuscleId, span: readonly [number, number], edges: readonly [number, number]): MuscleArea => ({ id, span, edges });

export const AREAS: Record<'front' | 'back', Areas> = {
  front: {
    torso: [
      area('obliques', [0.02, 0.56], [0.5, 0.96]), area('abs', [-0.08, 0.6], [0.03, 0.44]),
      area('chest', [0.58, 0.95], [0.04, 0.86]), area('traps', [0.94, 1.07], [0.2, 0.8]),
    ],
    limbs: {
      upperArm: [area('front-delts', [-0.14, 0.42], [-0.9, 0.96]), area('biceps', [0.36, 0.98], [-0.9, 0.92])],
      forearm: [area('forearms', [0, 0.78], [-0.9, 0.9])],
      thigh: [
        area('abductors', [-0.1, 0.24], [0.5, 0.97]), area('quads', [0.08, 0.95], [-0.42, 0.95]),
        area('adductors', [0, 0.6], [-0.97, -0.46]),
      ],
      shank: [area('calves', [0.05, 0.62], [-0.95, -0.35])],
    },
  },
  back: {
    torso: [
      area('glutes', [-0.22, 0.12], [0.04, 0.94]), area('lower-back', [0.1, 0.4], [0.04, 0.5]),
      area('lats', [0.28, 0.76], [0.2, 0.97]), area('upper-back', [0.6, 0.93], [0.3, 0.88]),
      area('traps', [0.62, 1.08], [0.03, 0.42]),
    ],
    limbs: {
      upperArm: [area('rear-delts', [-0.14, 0.42], [-0.9, 0.96]), area('triceps', [0.34, 0.96], [-0.92, 0.94])],
      forearm: [area('forearms', [0, 0.78], [-0.9, 0.9])],
      thigh: [area('abductors', [-0.1, 0.2], [0.55, 0.97]), area('hamstrings', [0.1, 0.95], [-0.9, 0.92])],
      shank: [area('calves', [0.03, 0.62], [-0.93, 0.93])],
    },
  },
};

export const frontTorsoPath = ({ torso }: FrontSkeleton): string => limbPath(torsoLimb(torso));

const HEAD: readonly (readonly [number, number])[] = [
  [-3, 4], [1, 6.4], [6, 7.6], [11, 8], [16, 6.6], [19, 0], [16, -6.6], [11, -8], [6, -7.6], [1, -6.4], [-3, -4],
];

/** The head shifts a little towards the side it looks to. */
export function frontHeadPath({ head, turn }: FrontSkeleton): string {
  return closedCurve(HEAD.map(([up, across]) => polar(polar(head.from, head.angle, up), head.angle + 90, across - turn * 2.5)));
}

/** Nose, only visible when the head is turned. */
export function nosePath({ head, turn }: FrontSkeleton): string {
  const at = (up: number, across: number) => polar(polar(head.from, head.angle, up), head.angle + 90, across - turn * 10.5);
  return closedCurve([at(10, 1.5), at(7.5, -turn * 2.6), at(5.5, -1.5)]);
}

export function frontNeckPath({ torso, neck }: FrontSkeleton): string {
  const limb = torsoLimb(torso);
  const side = (across: number) => polar(neck.to, neck.angle + 90, across);
  return closedCurve([pointOn(limb, 0.94, 10), side(5.5), side(-5.5), pointOn(limb, 0.94, -10)]);
}

/** Foot pointing towards the viewer. */
export function frontFootPath({ shank }: FrontSide): string {
  const at = (along: number, across: number): Vec => polar(polar(shank.to, shank.angle, along), shank.angle + 90, across);
  return closedCurve([at(-2, 3.4), at(3, 4.6), at(6.5, 5), at(7, 0), at(6.5, -5), at(3, -4.6), at(-2, -3.4)]);
}

export function frontBackpackPath({ torso }: FrontSkeleton): string {
  const limb = torsoLimb(torso);
  return closedCurve([
    pointOn(limb, 0.18, 11), pointOn(limb, 0.5, 13), pointOn(limb, 0.9, 11), pointOn(limb, 0.98, 0),
    pointOn(limb, 0.9, -11), pointOn(limb, 0.5, -13), pointOn(limb, 0.18, -11),
  ]);
}
