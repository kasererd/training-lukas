// Close-ups of feet and hands. Drawn in units of 1/8 cm so that lines keep their usual width.
import { closedCurve, n } from './shapes.ts';
import { type Vec, polar } from './vec.ts';

export type CloseupView = 'foot-top' | 'feet-top' | 'forefoot' | 'hand-top';

export interface CloseupPose {
  /** The movement itself: toes spread, foot turned outwards (degrees), forefoot raised (cm), hand turned (degrees). */
  value: number;
  /** Layers of the band, 1 or 2. */
  layers: number;
}

export interface CloseupPart {
  key: string;
  className: string;
  d: (pose: CloseupPose) => string;
}

const SCALE = 8;
const curve = (points: Vec[]) => closedCurve(points.map(({ x, y }) => ({ x: x * SCALE, y: y * SCALE })));
const line = (points: Vec[]) => `M${points.map(({ x, y }) => `${n(x * SCALE)} ${n(-y * SCALE)}`).join('L')}`;

const SOLE: readonly (readonly [number, number])[] = [
  [0, -0.9], [-2.9, 0.6], [-3.4, 4], [-3.2, 9], [-4.2, 14], [-4.7, 17.4], [-3, 19.6], [0.5, 19.9], [3.4, 18.4], [4.6, 15.4],
  [4.2, 10], [3.3, 4], [2.7, 0.6],
];
/** Big toe first: base, length, half width, share of the spreading. */
const TOES = [
  { x: -3, y: 18.4, length: 6.4, width: 1.45, spread: 15 },
  { x: -0.7, y: 19, length: 5.8, width: 1.05, spread: 4 },
  { x: 1.2, y: 18.6, length: 5.2, width: 1, spread: -4 },
  { x: 2.8, y: 17.7, length: 4.5, width: 0.95, spread: -13 },
  { x: 4.1, y: 16.2, length: 3.9, width: 0.9, spread: -24 },
] as const;

/** Foot seen from above, toes up, big toe on the left; `mirror` -1 gives the other foot. */
function foot(heel: Vec, turn: number, mirror: 1 | -1) {
  const place = (x: number, y: number): Vec => {
    const across = polar(heel, turn, x * mirror);
    return polar(across, turn + 90, y);
  };
  return {
    sole: () => curve(SOLE.map(([x, y]) => place(x, y))),
    toe: (index: number, spread: number) => {
      const { x, y, length, width, spread: share } = TOES[index]!;
      const angle = 90 + share * spread;
      const at = (along: number, side: number) => {
        const p = polar(polar({ x, y }, angle, along), angle + 90, side);
        return place(p.x, p.y);
      };
      return curve([at(-1, width), at(length * 0.5, width), at(length - 0.6, width), at(length, 0), at(length - 0.6, -width), at(length * 0.5, -width), at(-1, -width)]);
    },
    place,
  };
}

const shank = (x: number) => curve([{ x: x - 3, y: 2 }, { x: x - 4, y: -8 }, { x: x - 4.6, y: -20 }, { x: x + 4.6, y: -20 }, { x: x + 4, y: -8 }, { x: x + 3, y: 2 }]);

const FEET = { near: 8, far: -8 };
/** The far foot (left in the picture) stays, the near one turns outwards. */
const nearFoot = (turn: number) => foot({ x: FEET.near, y: 0 }, -turn, 1);
const farFoot = () => foot({ x: FEET.far, y: 0 }, 0, -1);

/** Hand from above, fingers up; 0 = back of the hand, 180 = palm. */
const turned = (x: number, value: number) => x * Math.cos((value * Math.PI) / 180);
const halfPalm = (value: number) => Math.hypot(turned(4.3, value), 1.6 * Math.sin((value * Math.PI) / 180));
function palm(value: number): string {
  const half = halfPalm(value);
  return curve([
    { x: -half * 0.65, y: -0.4 }, { x: -half, y: 3 }, { x: -half, y: 7.4 }, { x: 0, y: 8.8 }, { x: half, y: 7.4 }, { x: half, y: 3 }, { x: half * 0.65, y: -0.4 },
  ]);
}

export const CLOSEUPS: Record<CloseupView, readonly CloseupPart[]> = {
  'foot-top': [
    { key: 'shank', className: 'body far', d: () => shank(0) },
    ...TOES.map((_, i): CloseupPart => ({
      key: `toe-${i}`, className: 'muscle near secondary outlined', d: ({ value }) => foot({ x: 0, y: 0 }, 0, 1).toe(i, value),
    })),
    { key: 'sole', className: 'body near', d: () => foot({ x: 0, y: 0 }, 0, 1).sole() },
  ],
  'feet-top': [
    { key: 'far-shank', className: 'body far', d: () => shank(FEET.far) },
    { key: 'near-shank', className: 'body far', d: () => shank(FEET.near) },
    ...TOES.map((_, i): CloseupPart => ({ key: `far-toe-${i}`, className: 'body far outlined', d: () => farFoot().toe(i, 0) })),
    { key: 'far-sole', className: 'body far', d: () => farFoot().sole() },
    ...TOES.map((_, i): CloseupPart => ({ key: `near-toe-${i}`, className: 'body near outlined', d: ({ value }) => nearFoot(value).toe(i, 0) })),
    { key: 'near-sole', className: 'body near', d: ({ value }) => nearFoot(value).sole() },
    {
      key: 'band', className: 'band',
      d: ({ value, layers }) => {
        const near = nearFoot(value).place;
        const far = farFoot().place;
        const loop = (inner: number) =>
          `${line([far(5.2, 13 + inner), far(5.4, 16 - inner), near(5.4, 16 - inner), near(5.2, 13 + inner), far(5.2, 13 + inner)])}Z`;
        return layers > 1 ? loop(0) + loop(0.9) : loop(0);
      },
    },
  ],
  forefoot: [
    { key: 'shank', className: 'body far', d: () => curve([{ x: -3.4, y: 5 }, { x: -4, y: 14 }, { x: -4.4, y: 26 }, { x: 4.4, y: 26 }, { x: 4, y: 14 }, { x: 3.4, y: 5 }]) },
    {
      key: 'sole', className: 'body near',
      d: ({ value }) => {
        const half = 5.4 - value * 0.45;
        return curve([
          { x: -half, y: 0.7 }, { x: -half + 1.2, y: 0 }, { x: -half + 2.8, y: 0.15 + value * 0.5 }, { x: 0, y: 0.2 + value },
          { x: half - 2.6, y: 0.15 + value * 0.5 }, { x: half - 1.1, y: 0 }, { x: half, y: 0.7 }, { x: half - 0.4, y: 2.8 },
          { x: half - 2, y: 4.6 + value * 0.5 }, { x: -0.4, y: 7 + value * 0.9 }, { x: -half + 1.2, y: 5 + value * 0.5 }, { x: -half - 0.1, y: 3 },
        ]);
      },
    },
    {
      // The arch behind the toes, drawn as a line because the toes stay in front of it.
      key: 'arch', className: 'arch',
      d: ({ value }) => {
        const half = 4.4 - value * 0.45;
        const points = Array.from({ length: 13 }, (_, i) => {
          const s = i / 6 - 1;
          return { x: s * half, y: 2.7 + (value * 1.6 + 0.2) * (1 - s * s) };
        });
        return line(points);
      },
    },
    ...[[-3.9, 1.5], [-1.5, 1.05], [0.6, 1], [2.5, 0.95], [4.2, 0.85]].map(([x, r], i): CloseupPart => ({
      key: `toe-${i}`, className: 'body near outlined',
      d: ({ value }) => {
        const cx = x! * (1 - value * 0.05);
        return curve([{ x: cx - r!, y: r! * 0.9 }, { x: cx, y: 0 }, { x: cx + r!, y: r! * 0.9 }, { x: cx, y: 2 * r! }]);
      },
    })),
  ],
  'hand-top': [
    { key: 'thigh', className: 'body far', d: () => curve([{ x: -7, y: -1 }, { x: -9, y: -10 }, { x: -9.5, y: -24 }, { x: 9.5, y: -24 }, { x: 9, y: -10 }, { x: 7, y: -1 }, { x: 0, y: 1.2 }]) },
    { key: 'forearm', className: 'muscle near primary outlined', d: () => curve([{ x: -2.7, y: 0.6 }, { x: -3.4, y: -6 }, { x: -4.6, y: -14 }, { x: -4.4, y: -24 }, { x: 4.4, y: -24 }, { x: 4.6, y: -14 }, { x: 3.4, y: -6 }, { x: 2.7, y: 0.6 }]) },
    { key: 'band', className: 'band', d: ({ value, layers }) => {
      const strand = (shift: number) => line([{ x: halfPalm(value), y: 5.4 - shift }, { x: 13 - shift, y: -24 }]);
      return layers > 1 ? strand(0) + strand(1.1) : strand(0);
    } },
    { key: 'thumb', className: 'body near outlined', d: ({ value }) => {
      const at = (x: number, y: number) => ({ x: turned(x, value), y });
      return curve([at(-2.6, 1.5), at(-5.4, 4.6), at(-7.2, 8), { ...at(-6.4, 9.4), x: turned(-6.4, value) + 0.6 }, at(-4.8, 8), at(-3, 6)]);
    } },
    ...[-3, -1, 1, 2.9].map((x, i): CloseupPart => ({
      key: `finger-${i}`, className: 'body near outlined',
      d: ({ value }) => {
        const cx = turned(x, value);
        const tip = [15.4, 16.8, 16, 13.8][i]!;
        return curve([{ x: cx - 0.95, y: 7 }, { x: cx - 0.95, y: tip - 1 }, { x: cx, y: tip }, { x: cx + 0.95, y: tip - 1 }, { x: cx + 0.95, y: 7 }]);
      },
    })),
    { key: 'palm', className: 'body near outlined', d: ({ value }) => palm(value) },
    // Only the inside of the hand has these pads.
    { key: 'pads', className: 'arch', d: ({ value }) => (value > 90
      ? line([{ x: turned(-3, value), y: 6.6 }, { x: turned(3, value), y: 7.4 }]) + line([{ x: turned(-1.2, value), y: 1.2 }, { x: turned(-0.4, value), y: 4 }, { x: turned(-3, value), y: 5.6 }])
      : 'M0 0') },
    { key: 'band-wrap', className: 'band', d: ({ value }) => line([{ x: -halfPalm(value), y: 4.4 }, { x: halfPalm(value), y: 5.4 }]) },
  ],
};
