import { describe, expect, test } from 'vitest';
import { type FrontSkeleton, buildFront } from '../../src/animation/front.ts';
import { ANIMATIONS, animationOf } from '../../src/animation/poses/index.ts';
import { ribs } from '../../src/animation/poses/rows.ts';
import { buildScene } from '../../src/animation/scene.ts';
import { LIMITS, type SidePose, type Skeleton, buildSkeleton } from '../../src/animation/side.ts';
import { cycleLength, momentAt } from '../../src/animation/timeline.ts';
import type { AnimationData, SideAnimation } from '../../src/animation/types.ts';
import { distance } from '../../src/animation/vec.ts';
import { EXERCISES } from '../../src/data/exercises.ts';
import { WARMUP } from '../../src/data/warmup.ts';

const all = Object.entries(ANIMATIONS).flatMap(([id, value]) => {
  const list: readonly AnimationData[] = 'view' in value ? [value] : value;
  return list.map((data, i) => ({ name: `${id} ${i + 1}`, data }));
});
const NONE = { primary: [], secondary: [] };

/** Poses over the whole animation, including the way into position. */
function samples<P>(data: { keys: AnimationData['keys']; loopFrom?: number }): P[] {
  const keys = data.keys as unknown as Parameters<typeof momentAt<P>>[0];
  const length = cycleLength({ keys: data.keys });
  return Array.from({ length: 91 }, (_, i) => momentAt(keys, data.loopFrom ?? 0, (i / 90) * (length - 1)).pose);
}

test('every exercise level and warm-up station has an animation', () => {
  for (const { id, levels } of EXERCISES) {
    levels.forEach((_, i) => expect(animationOf(id, i + 1), `${id} ${i + 1}`).toBeDefined());
    const found = ANIMATIONS[id]!;
    if (!('view' in found)) expect(found, id).toHaveLength(levels.length);
  }
  for (const { id, quiet } of WARMUP) {
    expect(animationOf(id, 1)).toBeDefined();
    if (quiet) expect(animationOf(quiet.id, 1)).toBeDefined();
  }
});

describe.each(all)('$name', ({ data }) => {
  test('draws valid paths at every moment, including the way into position', () => {
    const scene = buildScene(data, NONE);
    const total = data.keys.reduce((sum, { move, hold }) => sum + move + hold, 0);
    expect(new Set(scene.parts.map(({ key }) => key)).size).toBe(scene.parts.length);
    for (let i = 0; i <= 80; i++) {
      const broken = scene.pathsAt((i / 40) * total).filter((d) => !/^M[-\d. MLCaZ]+$/.test(d));
      expect(broken).toEqual([]);
    }
    expect(data.keys[data.end]).toBeDefined();
  });

  test('has no jump between two pictures', () => {
    // 16 ms apart, at every key and evenly in between: at most the step of a fast jumping jack.
    const scene = buildScene(data, NONE);
    const total = data.keys.reduce((sum, { move, hold }) => sum + move + hold, 0);
    let time = 0;
    const times = data.keys.flatMap(({ move, hold }) => [(time += hold), (time += move)]);
    for (let i = 0; i < 100; i++) times.push(((i + 0.5) / 100) * total * 1.3);
    const numbers = (at: number) =>
      scene.pathsAt(at).filter((_, i) => scene.parts[i]!.key !== 'pads').flatMap((d) => d.match(/-?[\d.]+/g)!.map(Number));
    const steps = times.map((at) => {
      const before = numbers(Math.max(0, at - 8));
      return Math.max(...numbers(at + 8).map((value, i) => Math.abs(value - before[i]!)));
    });
    expect(Math.max(...steps)).toBeLessThan(26);
  });
});

const sides = all.filter((a): a is { name: string; data: SideAnimation } => a.data.view === 'side');

describe.each(sides)('$name (side)', ({ data }) => {
  const frames = samples<SidePose>(data).map((pose) => ({ pose, skeleton: buildSkeleton(pose) }));

  test('hands and feet reach their contacts', () => {
    for (const { skeleton } of frames) {
      for (const { arm, leg } of [skeleton.near, skeleton.far]) {
        expect(arm.strain).toBeLessThanOrEqual(1.0001);
        expect(leg.strain).toBeLessThanOrEqual(1.0001);
      }
    }
  });

  test('joints stay within anatomical limits', () => {
    for (const { pose, skeleton } of frames) {
      for (const layer of ['near', 'far'] as const) {
        const { arm, leg } = skeleton[layer];
        const angles = {
          hip: leg.hipAngle, knee: leg.kneeAngle, ankle: leg.ankleAngle,
          shoulder: arm.shoulderAngle, elbow: arm.elbowAngle, neck: pose.neck,
        };
        for (const [joint, [min, max]] of Object.entries(LIMITS)) {
          const value = angles[joint as keyof typeof LIMITS];
          expect(value, `${layer} ${joint}`).toBeGreaterThanOrEqual(min - 0.01);
          expect(value, `${layer} ${joint}`).toBeLessThanOrEqual(max + 0.01);
        }
      }
    }
  });

  test('nothing goes through the floor', () => {
    for (const { skeleton } of frames) {
      for (const { arm, leg } of [skeleton.near, skeleton.far]) {
        for (const point of [arm.hand.to, arm.forearm.from, leg.heel, leg.toe, leg.shank.from]) expect(point.y).toBeGreaterThan(-0.6);
      }
      expect(skeleton.torso.from.y).toBeGreaterThan(9);
      expect(skeleton.torso.to.y).toBeGreaterThan(9);
    }
  });

  test('stays inside the picture', () => {
    const { x, y, width, height } = data.camera;
    for (const { skeleton: { near, far, head } } of frames) {
      for (const point of [head.to, ...[near, far].flatMap(({ arm, leg }) => [arm.hand.to, leg.toe, leg.heel])]) {
        expect(point.x).toBeGreaterThan(x + 3);
        expect(point.x).toBeLessThan(x + width - 3);
        expect(point.y).toBeGreaterThan(y);
        expect(point.y).toBeLessThan(y + height);
      }
    }
  });
});

/** Largest movement of a point over the cycle. */
const travel = (data: SideAnimation, point: (s: Skeleton) => { x: number; y: number }) => {
  const points = samples<SidePose>(data).map((pose) => point(buildSkeleton(pose)));
  return Math.max(...points.map((p) => distance(p, points[0]!)));
};
const levels = (id: string) => sides.filter(({ name }) => name.startsWith(`${id} `)).map(({ data }) => data);

test('feet and hands do not slide', () => {
  for (const id of ['feet-elevated-push-up', 'pike-push-up', 'slow-push-up']) {
    for (const data of levels(id)) {
      expect(travel(data, ({ near }) => near.leg.toe)).toBeLessThan(0.01);
      expect(travel(data, ({ near }) => near.arm.forearm.to)).toBeLessThan(id === 'slow-push-up' ? 40 : 0.01);
      expect(travel(data, ({ near }) => near.arm.hand.to)).toBeLessThan(0.01);
    }
  }
  for (const id of ['ring-row', 'ring-row-underhand', 'hip-bridge', 'air-squat', 'calf-stretch', 'cat-cow', 'bulgarian-split-squat']) {
    expect(levels(id).length).toBeGreaterThan(0);
    for (const data of levels(id)) expect(travel(data, ({ near }) => near.leg.heel), id).toBeLessThan(0.01);
  }
  for (const data of levels('plank')) expect(travel(data, ({ near }) => near.arm.forearm.from)).toBeLessThan(0.01);
});

describe('rowing', () => {
  const incline = [[42, 48], [27, 33], [5, 15], [0, 8], [0, 8]] as const;
  test.each([['ring-row', 21], ['ring-row-underhand', 27]] as const)('%s: straight arms, rings to the ribs, incline as described', (id, below) => {
    levels(id).forEach((data, i) => {
      const [start, end] = data.keys.map(({ pose }) => buildSkeleton(pose)) as [Skeleton, Skeleton];
      expect(start.near.arm.elbowAngle).toBeLessThan(25);
      expect(distance(ribs(end, below), end.near.arm.hand.to)).toBeLessThan(0.1);
      const { heel } = start.near.leg;
      const angle = (Math.atan2(start.torso.to.y - heel.y, start.torso.to.x - heel.x) * 180) / Math.PI;
      expect(angle).toBeGreaterThanOrEqual(incline[i]![0]);
      expect(angle).toBeLessThanOrEqual(incline[i]![1]);
    });
  });
});

test('push-ups: straight arms at the top, chest just above the floor at the bottom', () => {
  for (const id of ['feet-elevated-push-up', 'slow-push-up']) {
    for (const data of levels(id)) {
      const [top, bottom] = data.keys.map(({ pose }) => buildSkeleton(pose)) as [Skeleton, Skeleton];
      expect(top.near.arm.elbowAngle).toBeLessThan(35);
      expect(bottom.near.arm.elbowAngle).toBeGreaterThan(85);
    }
  }
  for (const data of levels('feet-elevated-push-up').slice(1)) {
    expect(buildSkeleton(data.keys[1]!.pose).torso.to.y - 12.5).toBeLessThan(6);
  }
});

test('hip bridge ends in a straight line from shoulder to knee', () => {
  for (const data of levels('hip-bridge')) {
    expect(Math.abs(buildSkeleton(data.keys[1]!.pose).near.leg.hipAngle)).toBeLessThan(2);
  }
});

test('views from the front and from behind: arms reach the rings, standing feet stay', () => {
  for (const { name, data } of all) {
    if (data.view !== 'front' && data.view !== 'back') continue;
    const frames: FrontSkeleton[] = samples<Parameters<typeof buildFront>[0]>(data).map(buildFront);
    for (const { a, b } of frames) for (const { strain } of [a, b]) expect(strain, name).toBeLessThanOrEqual(1);
    const feet = frames.map(({ a, b }) => Math.min(a.shank.to.y, b.shank.to.y));
    expect(Math.min(...feet), name).toBeGreaterThan(4);
  }
});

test('pull-up: chin at the rings, elbows down to the ribs', () => {
  for (let level = 1; level <= 6; level++) {
    const data = animationOf('ring-pull-up', level) as Extract<AnimationData, { view: 'front' | 'back' }>;
    const top = Math.max(...samples<Parameters<typeof buildFront>[0]>(data).map((pose) => buildFront(pose).neck.to.y));
    const { a, torso, neck } = samples<Parameters<typeof buildFront>[0]>(data).map(buildFront).find((s) => s.neck.to.y === top)!;
    expect(Math.abs(neck.to.y - a.hand.to.y)).toBeLessThan(2);
    expect(a.forearm.from.y).toBeLessThan(torso.to.y - 15);
  }
});

test('timeline: way into position once, then the loop', () => {
  const keys = [0, 1, 2].map((pose) => ({ pose: { v: pose }, move: 100, hold: 50, tension: 0 }));
  const at = (ms: number) => momentAt(keys, 1, ms).pose.v;
  expect(at(0)).toBe(0);
  expect(at(149)).toBeCloseTo(1, 3);
  expect(at(150)).toBe(1);
  expect(at(320)).toBe(2);
  // Back to key 1, never to key 0 again.
  expect(at(460)).toBe(1);
  expect(Math.min(...Array.from({ length: 100 }, (_, i) => at(150 + i * 13)))).toBe(1);
});

test('described tempo', () => {
  const hold = (id: string, level: number) => animationOf(id, level).keys[1]!.hold;
  expect(hold('ring-row', 5)).toBe(3000);
  expect(hold('hip-bridge', 5)).toBe(3000);
  expect(hold('prone-back-extension', 1)).toBe(2000);
  expect(hold('prone-back-extension', 5)).toBe(4000);
  expect(hold('forefoot-dome', 1)).toBe(5000);
  for (let level = 1; level <= 4; level++) expect(animationOf('slow-push-up', level).keys[1]!.move).toBe(3000);
  expect(hold('slow-push-up', 2)).toBe(1000);
  expect(animationOf('ring-pull-up', 4).keys[3]!.move).toBe(5000);
});
