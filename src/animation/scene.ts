// Turns animation data into a list of paths, from back to front, for every kind of view.
import { type MuscleUse, highlightOf } from '../data/muscles.ts';
import { CLOSEUPS } from './closeups.ts';
import {
  AREAS, type FrontLimb, frontBackpackPath, frontFootPath, frontHeadPath, frontLimb, frontNeckPath, frontTorsoPath, nosePath, torsoLimb,
} from './front-shapes.ts';
import { type FrontSkeleton, buildFront, frontPoints } from './front.ts';
import {
  type LimbName, SIDE_MUSCLES, backpackPath, footPath, handPath, headPath, limbPath, musclePath, n, neckPath, sideLimb,
} from './shapes.ts';
import { type Skeleton, buildSkeleton, sidePoints } from './side.ts';
import { type Moment, momentAt } from './timeline.ts';
import type { AnimationData, CloseupAnimation, FrontAnimation, Props, SideAnimation } from './types.ts';
import { type Vec, direction, polar } from './vec.ts';

export interface Part {
  key: string;
  className: string;
  /** Far limbs of the side view, shifted a little so that they peek out. */
  far?: boolean;
}

export interface Scene {
  parts: readonly Part[];
  /** Path data of all parts at a point in time. */
  pathsAt: (elapsedMs: number) => string[];
  /** Path data at one key, for still pictures. */
  pathsOf: (key: number) => string[];
}

interface Drawn<F> extends Part {
  d: (frame: F, tension: number) => string;
}

export const RING_RADIUS = 11;

const strapPath = (anchor: Vec, grip: Vec) => {
  const top = polar(grip, direction(grip, anchor), 2 * RING_RADIUS);
  return `M${n(anchor.x)} ${n(-anchor.y)}L${n(top.x)} ${n(-top.y)}`;
};
const ringPath = (anchor: Vec, grip: Vec) => {
  const c = polar(grip, direction(grip, anchor), RING_RADIUS);
  const r = RING_RADIUS;
  return `M${n(c.x - r)} ${n(-c.y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
};

function toScene<P, F>(data: { keys: readonly { pose: P; tension: number; move: number; hold: number; linear?: true }[]; loopFrom?: number },
  build: (pose: P) => F, drawn: readonly Drawn<F>[]): Scene {
  const draw = ({ pose, tension }: Moment<P>) => {
    const frame = build(pose);
    return drawn.map((part) => part.d(frame, tension));
  };
  return {
    parts: drawn,
    pathsAt: (elapsedMs) => draw(momentAt(data.keys, data.loopFrom ?? 0, elapsedMs)),
    pathsOf: (key) => draw(data.keys[key]!),
  };
}

function bandParts<F>(props: Props, points: (frame: F) => Record<string, Vec>): Drawn<F>[] {
  const straps = (props.freeRings ?? []).flatMap(({ anchor, grip }, i): Drawn<F>[] => [
    { key: `free-strap-${i}`, className: 'strap near', d: () => strapPath(anchor, grip) },
    { key: `free-ring-${i}`, className: 'ring near', d: () => ringPath(anchor, grip) },
  ]);
  const bands = (props.bands ?? []).map((band, i): Drawn<F> => ({
    key: `band-${i}`, className: 'band',
    d: (frame) => {
      const named = points(frame);
      return `M${band.map((p) => (typeof p === 'string' ? named[p]! : p)).map((p) => `${n(p.x)} ${n(-p.y)}`).join('L')}`;
    },
  }));
  return [...straps, ...bands];
}

function sideScene(data: SideAnimation, use: MuscleUse): Scene {
  const { rings, backpack } = data.props;
  type Part = Drawn<Skeleton>;
  const limb = (layer: 'near' | 'far', name: LimbName, bone: (s: Skeleton) => Parameters<typeof sideLimb>[1]): Part[] => [
    { key: `${layer}-${name}`, className: `body ${layer}`, d: (s) => limbPath(sideLimb(name, bone(s))) },
    ...SIDE_MUSCLES.filter((patch) => patch.limb === name).map((patch): Part => {
      const highlight = highlightOf(use, patch.id);
      return {
        key: `${layer}-${patch.id}`, className: `muscle ${layer} ${highlight ?? ''}`,
        d: (s, tension) => musclePath(patch, sideLimb(name, bone(s)), highlight ? tension : 0),
      };
    }),
  ];
  const leg = (layer: 'near' | 'far'): Part[] => [
    { key: `${layer}-foot`, className: `body ${layer}`, d: (s) => footPath(s[layer].leg) },
    ...limb(layer, 'shank', (s) => s[layer].leg.shank),
    ...limb(layer, 'thigh', (s) => s[layer].leg.thigh),
  ];
  const arm = (layer: 'near' | 'far'): Part[] => [
    ...(rings ? [
      { key: `${layer}-strap`, className: `strap ${layer}`, d: (s: Skeleton) => strapPath(rings[0]!, s[layer].arm.hand.to) },
      { key: `${layer}-ring`, className: `ring ${layer}`, d: (s: Skeleton) => ringPath(rings[0]!, s[layer].arm.hand.to) },
    ] : []),
    {
      // Dark rim so that the arm stands out from the torso behind it.
      key: `${layer}-arm-rim`, className: 'rim',
      d: (s) => limbPath(sideLimb('upperArm', s[layer].arm.upperArm)) + limbPath(sideLimb('forearm', s[layer].arm.forearm)) + handPath(s[layer].arm.hand),
    },
    ...limb(layer, 'forearm', (s) => s[layer].arm.forearm),
    ...limb(layer, 'upperArm', (s) => s[layer].arm.upperArm),
    { key: `${layer}-hand`, className: `body ${layer}`, d: (s) => handPath(s[layer].arm.hand) },
  ];
  const far = [...leg('far'), ...arm('far')].map((part) => ({ ...part, far: true }));
  return toScene(data, buildSkeleton, [
    ...far,
    { key: 'neck', className: 'body near', d: neckPath },
    { key: 'head', className: 'body near', d: headPath },
    ...leg('near'),
    ...(backpack ? [{ key: 'backpack', className: 'backpack', d: backpackPath }] : []),
    ...limb('near', 'torso', (s) => s.torso),
    ...bandParts(data.props, sidePoints),
    ...arm('near'),
  ]);
}

function frontScene(data: FrontAnimation, use: MuscleUse): Scene {
  const { rings, backpack } = data.props;
  type Part = Drawn<FrontSkeleton>;
  const areas = AREAS[data.view];
  const sides = [['a', 1], ['b', -1]] as const;
  const muscle = (id: Parameters<typeof highlightOf>[1]) => {
    const highlight = highlightOf(use, id);
    return { className: `muscle near ${highlight ?? ''}`, tense: (tension: number) => (highlight ? tension : 0) };
  };
  const limb = (side: 'a' | 'b', sign: 1 | -1, name: FrontLimb): Part[] => [
    { key: `${side}-${name}`, className: 'body near', d: (s) => limbPath(frontLimb(name, s[side], sign)) },
    ...areas.limbs[name].map((patch): Part => {
      const { className, tense } = muscle(patch.id);
      return { key: `${side}-${patch.id}`, className, d: (s, tension) => musclePath(patch, frontLimb(name, s[side], sign), tense(tension)) };
    }),
  ];
  const legs = sides.flatMap(([side, sign]): Part[] => [
    { key: `${side}-foot`, className: 'body near', d: (s) => frontFootPath(s[side]) },
    ...limb(side, sign, 'shank'), ...limb(side, sign, 'thigh'),
  ]);
  const arms = sides.flatMap(([side, sign], i): Part[] => [
    ...(rings ? [
      { key: `${side}-strap`, className: 'strap near', d: (s: FrontSkeleton) => strapPath(rings[i]!, s[side].hand.to) },
      { key: `${side}-ring`, className: 'ring near', d: (s: FrontSkeleton) => ringPath(rings[i]!, s[side].hand.to) },
    ] : []),
    {
      key: `${side}-arm-rim`, className: 'rim',
      d: (s) => limbPath(frontLimb('upperArm', s[side], sign)) + limbPath(frontLimb('forearm', s[side], sign)) + handPath(s[side].hand),
    },
    ...limb(side, sign, 'forearm'), ...limb(side, sign, 'upperArm'),
    { key: `${side}-hand`, className: 'body near', d: (s) => handPath(s[side].hand) },
  ]);
  const body: Part[] = [
    { key: 'near-torso', className: 'body near', d: frontTorsoPath },
    ...areas.torso.flatMap((patch) => sides.map(([side, sign]): Part => {
      const { className, tense } = muscle(patch.id);
      return { key: `${side}-${patch.id}`, className, d: (s, tension) => musclePath(patch, torsoLimb(s.torso, sign), tense(tension)) };
    })),
    ...(backpack ? [{ key: 'backpack', className: 'backpack', d: frontBackpackPath }] : []),
    { key: 'neck', className: 'body near', d: frontNeckPath },
    { key: 'nose', className: 'body near', d: nosePath },
    { key: 'head', className: 'body near', d: frontHeadPath },
  ];
  const bands = bandParts(data.props, frontPoints);
  // Seen from behind, band and arms are in front of the person, so the body covers them.
  return toScene(data, buildFront, data.view === 'back' && bands.length > 0
    ? [...bands, ...legs, ...arms, ...body]
    : [...bands, ...legs, ...body, ...arms]);
}

function closeupScene(data: CloseupAnimation): Scene {
  return toScene(data, (pose) => pose, CLOSEUPS[data.view]);
}

export function buildScene(data: AnimationData, use: MuscleUse): Scene {
  if (data.view === 'side') return sideScene(data, use);
  if (data.view === 'front' || data.view === 'back') return frontScene(data as FrontAnimation, use);
  return closeupScene(data as CloseupAnimation);
}
