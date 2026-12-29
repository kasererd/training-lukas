// Turns the side skeleton into SVG path data: body outline and muscle surfaces.
// The front view (front-shapes.ts) uses the same limb and muscle functions with its own outlines.
import type { MuscleId } from '../data/muscles.ts';
import type { Leg, Skeleton } from './side.ts';
import { type Bone, type Vec, polar } from './vec.ts';

export const n = (value: number) => (Math.round(value * 10) / 10).toString();
// SVG y points down, the skeleton's y points up.
const pt = (p: Vec) => `${n(p.x)} ${n(-p.y)}`;

/** Smooth closed curve through all points (Catmull-Rom as Bezier). */
export function closedCurve(points: Vec[]): string {
  const at = (i: number) => points[(i + points.length) % points.length]!;
  let d = `M${pt(at(0))}`;
  for (let i = 0; i < points.length; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return `${d}Z`;
}

/** [position along the bone 0..1, width towards the front, width towards the back] in cm. */
export type Profile = readonly (readonly [number, number, number])[];

export type LimbName = 'torso' | 'upperArm' | 'forearm' | 'thigh' | 'shank';

const PROFILES: Record<LimbName, Profile> = {
  torso: [
    [-0.16, 5, 7], [-0.04, 8.5, 11.5], [0.12, 9.5, 11], [0.34, 9.5, 8], [0.55, 11, 9],
    [0.76, 12.5, 11], [0.93, 10.5, 11], [1.04, 6.5, 8],
  ],
  upperArm: [[-0.18, 2.2, 2.2], [-0.1, 4.9, 4.7], [0.05, 6, 5.8], [0.25, 5.4, 5.4], [0.55, 5.2, 5], [0.85, 4, 4.2], [1.04, 3.6, 3.8]],
  forearm: [[-0.04, 3.8, 3.8], [0.22, 4.7, 4.4], [0.5, 4, 3.8], [0.8, 2.9, 2.8], [1.03, 2.6, 2.5]],
  thigh: [[-0.1, 7, 9], [0.08, 9, 10], [0.35, 9.2, 8.6], [0.65, 7.6, 6.8], [0.9, 6, 5.4], [1.02, 5.4, 5]],
  shank: [[-0.03, 5.2, 4.8], [0.12, 5, 6.2], [0.32, 4.6, 7.2], [0.6, 3.9, 5], [0.85, 3.3, 3.4], [1.02, 3.4, 3.6]],
};

/** Outline of one limb. `side` is the direction of "front" relative to the bone. */
export interface Limb {
  bone: Bone;
  profile: Profile;
  side: number;
}

export const sideLimb = (name: LimbName, bone: Bone): Limb => ({
  // The torso bone runs upwards, limb bones run downwards, so "front" flips.
  bone, profile: PROFILES[name], side: name === 'torso' ? 90 : -90,
});

export function pointOn({ bone, side }: Limb, t: number, front: number): Vec {
  const bulge = bone.bend ? bone.bend * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) : 0;
  return polar(polar(bone.from, bone.angle, t * bone.length), bone.angle + side, front - bulge);
}

function widthAt(profile: Profile, t: number): { front: number; back: number } {
  const found = profile.findIndex((row) => row[0] >= t);
  const next = found === -1 ? profile.length - 1 : found;
  const b = profile[next]!;
  const a = profile[Math.max(0, next - 1)]!;
  const f = b[0] === a[0] ? 0 : Math.min(1, (t - a[0]) / (b[0] - a[0]));
  return { front: a[1] + (b[1] - a[1]) * f, back: a[2] + (b[2] - a[2]) * f };
}

export function limbPath(limb: Limb): string {
  const { profile } = limb;
  return closedCurve([
    ...profile.map(([t, front]) => pointOn(limb, t, front)),
    ...[...profile].reverse().map(([t, , back]) => pointOn(limb, t, -back)),
  ]);
}

export interface MuscleArea {
  id: MuscleId;
  /** Start and end along the bone. */
  span: readonly [number, number];
  /** Edges across the limb: -1 = back outline, 1 = front outline. */
  edges: readonly [number, number];
}

export interface MusclePatch extends MuscleArea {
  limb: LimbName;
}

/** Muscles visible from the side, attached to their bone. */
export const SIDE_MUSCLES: readonly MusclePatch[] = [
  { id: 'glutes', limb: 'torso', span: [-0.16, 0.22], edges: [-0.97, -0.05] },
  { id: 'lower-back', limb: 'torso', span: [0.18, 0.5], edges: [-0.97, -0.5] },
  { id: 'abs', limb: 'torso', span: [0.05, 0.62], edges: [0.55, 0.96] },
  { id: 'obliques', limb: 'torso', span: [0.12, 0.55], edges: [-0.2, 0.5] },
  { id: 'lats', limb: 'torso', span: [0.34, 0.92], edges: [-0.55, 0.15] },
  { id: 'upper-back', limb: 'torso', span: [0.6, 1.0], edges: [-0.98, -0.52] },
  { id: 'chest', limb: 'torso', span: [0.6, 0.98], edges: [0.3, 0.97] },
  { id: 'traps', limb: 'torso', span: [0.92, 1.06], edges: [-0.95, -0.2] },
  { id: 'front-delts', limb: 'upperArm', span: [-0.1, 0.42], edges: [0.08, 0.96] },
  { id: 'rear-delts', limb: 'upperArm', span: [-0.1, 0.42], edges: [-0.96, 0.0] },
  { id: 'biceps', limb: 'upperArm', span: [0.36, 0.98], edges: [0.08, 0.97] },
  { id: 'triceps', limb: 'upperArm', span: [0.34, 0.96], edges: [-0.97, -0.02] },
  { id: 'forearms', limb: 'forearm', span: [0.0, 0.78], edges: [-0.85, 0.9] },
  { id: 'quads', limb: 'thigh', span: [0.02, 0.95], edges: [0.05, 0.96] },
  { id: 'hamstrings', limb: 'thigh', span: [0.12, 0.95], edges: [-0.96, -0.1] },
  { id: 'calves', limb: 'shank', span: [0.02, 0.62], edges: [-0.97, -0.05] },
];

/** `tension` 0..1 makes a working muscle slightly thicker. */
export function musclePath(patch: MuscleArea, limb: Limb, tension: number): string {
  const steps = 7;
  const [start, end] = patch.span;
  const [back, front] = patch.edges;
  const frontEdge: Vec[] = [];
  const backEdge: Vec[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const t = start + (end - start) * s;
    const width = widthAt(limb.profile, t);
    const cm = (edge: number) => edge * (edge > 0 ? width.front : width.back);
    const middle = (cm(back) + cm(front)) / 2;
    const belly = Math.sin(Math.PI * (0.06 + 0.88 * s)) ** 0.6 * (1 + 0.13 * tension);
    const half = ((cm(front) - cm(back)) / 2) * belly;
    frontEdge.push(pointOn(limb, t, middle + half));
    backEdge.push(pointOn(limb, t, middle - half));
  }
  return closedCurve([...frontEdge, ...backEdge.reverse()]);
}

/** Head in profile: [along the neck axis, towards the face] in cm, from the top of the neck. */
const HEAD: readonly (readonly [number, number])[] = [
  [-1, -5.5], [4, -8.6], [10, -9.6], [16, -7.5], [19, -1.5], [18, 4.5], [14.5, 8.2],
  [10.5, 8.8], [7.2, 11], [6, 9.2], [3.6, 9.4], [0.6, 9], [-2, 7.6], [-3, 3.5], [-4, 0],
];

export function headPath({ head }: Skeleton): string {
  return closedCurve(HEAD.map(([up, front]) => polar(polar(head.from, head.angle, up), head.angle + 90, front)));
}

export function neckPath({ torso, neck }: Skeleton): string {
  const base = polar(torso.from, torso.angle, 46);
  const top = polar(neck.to, neck.angle, 3);
  const side = (p: Vec, angle: number, width: number) => polar(p, angle + 90, width);
  return closedCurve([
    side(base, torso.angle, 6), side(neck.from, neck.angle, 5), side(top, neck.angle, 5.2),
    side(top, neck.angle, -5.5), side(neck.from, neck.angle, -6), side(base, torso.angle, -8),
  ]);
}

export function footPath({ foot, heel }: Leg): string {
  const at = (along: number, height: number) => polar(polar(heel, foot.angle, along), foot.angle - 90, height);
  return closedCurve([
    at(-4.5, 1.5), at(-1, 0), at(9, 0.6), at(18, 0), at(21.5, 1.2),
    at(20.5, 3.4), at(13, 5.4), at(5, 9.5), at(-3, 9), at(-5, 5),
  ]);
}

export function handPath(hand: Bone): string {
  const at = (along: number, front: number) => polar(polar(hand.from, hand.angle, (along * hand.length) / 8), hand.angle - 90, front);
  return closedCurve([
    at(-1, 2.4), at(3, 3.6), at(8, 4), at(11, 2.4), at(11.3, -1.5), at(8.5, -3.7), at(3, -3.3), at(-1, -2.4),
  ]);
}

/** Backpack on the back of the torso. */
export function backpackPath({ torso }: Skeleton): string {
  const limb = sideLimb('torso', torso);
  const at = (t: number, back: number) => pointOn(limb, t, -back);
  return closedCurve([
    at(0.2, 9), at(0.22, 20), at(0.4, 26), at(0.7, 27), at(0.92, 22), at(1.0, 12), at(0.8, 9.5), at(0.5, 7.5),
  ]);
}
