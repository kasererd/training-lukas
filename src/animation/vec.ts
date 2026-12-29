// Geometry shared by all views. Units: centimetres, y points up, angles in degrees.
export interface Vec {
  x: number;
  y: number;
}

export interface Bone {
  from: Vec;
  to: Vec;
  /** Direction from -> to. */
  angle: number;
  length: number;
  /** How far the middle bulges towards the back (spine only). */
  bend?: number;
}

const RAD = Math.PI / 180;

export function polar(from: Vec, angle: number, length: number): Vec {
  return { x: from.x + Math.cos(angle * RAD) * length, y: from.y + Math.sin(angle * RAD) * length };
}

export function bone(from: Vec, angle: number, length: number): Bone {
  return { from, to: polar(from, angle, length), angle, length };
}

export const distance = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.y - a.y);
export const direction = (a: Vec, b: Vec) => Math.atan2(b.y - a.y, b.x - a.x) / RAD;
export const boneBetween = (from: Vec, to: Vec): Bone => ({
  from, to, angle: direction(from, to), length: distance(from, to),
});

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const acosDeg = (value: number) => Math.acos(clamp(value, -1, 1)) / RAD;

/** Maps an angle to (-180, 180]. */
export function normalize(angle: number): number {
  const a = ((angle % 360) + 360) % 360;
  return a > 180 ? a - 360 : a;
}

/**
 * Two bones of length a and b reaching from `from` to `to`. Returns the direction of the first
 * bone and the bend of the joint; `turn` 1 or -1 decides to which side the joint moves.
 */
export function solveTwoBones(from: Vec, to: Vec, a: number, b: number, turn: 1 | -1) {
  const reach = distance(from, to);
  const d = clamp(reach, Math.abs(a - b) + 0.01, a + b);
  const bend = 180 - acosDeg((a * a + b * b - d * d) / (2 * a * b));
  const first = direction(from, to) + turn * acosDeg((a * a + d * d - b * b) / (2 * a * d));
  return { first, bend, reach };
}

/** Blends two poses of the same shape, number by number. */
export function mix<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number') return (a + ((b as number) - a) * t) as T;
  if (typeof a !== 'object' || a === null) return a;
  return Object.fromEntries(
    Object.entries(a).map(([key, value]) => [key, mix(value, (b as Record<string, unknown>)[key], t)]),
  ) as T;
}
