import { describe, expect, test } from 'vitest';
import { frameAt } from '../../src/animation/frame.ts';
import { RING_ROW_LEVELS } from '../../src/animation/poses/ring-row.ts';
import { ARM_REACH, LIMITS, type Vec, mixPose, polar } from '../../src/animation/skeleton.ts';
import { cycleLength, progressAt } from '../../src/animation/timeline.ts';
import { RING_ROW } from '../../src/data/exercises.ts';

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const steps = Array.from({ length: 41 }, (_, i) => i / 40);

test('one animation per level', () => {
  expect(RING_ROW_LEVELS).toHaveLength(RING_ROW.levels.length);
});

describe.each(RING_ROW_LEVELS.map((data, i) => ({ level: i + 1, data })))('ring-row level $level', ({ level, data }) => {
  test('hand stays on the ring and heel on its support', () => {
    for (const p of steps) {
      const { skeleton, strap } = frameAt(data, p);
      expect(skeleton.reach).toBeLessThanOrEqual(ARM_REACH);
      expect(distance(skeleton.hand.to, strap.grip)).toBeLessThan(0.01);
      const heel = polar(skeleton.shank.to, skeleton.foot.angle + 90, 7);
      expect(distance(heel, data.contacts.heel)).toBeLessThan(0.01);
    }
  });

  test('joints stay within anatomical limits', () => {
    for (const p of steps) {
      const { skeleton } = frameAt(data, p);
      const pose = mixPose(data.poses.start, data.poses.end, p);
      const angles = { ...pose, shoulder: skeleton.shoulderAngle, elbow: skeleton.elbowAngle };
      for (const [joint, [min, max]] of Object.entries(LIMITS)) {
        const value = angles[joint as keyof typeof LIMITS];
        expect(value, `${joint} at ${p}`).toBeGreaterThanOrEqual(min);
        expect(value, `${joint} at ${p}`).toBeLessThanOrEqual(max);
      }
    }
  });

  test('arms are stretched at the start, rings touch the ribs at the end', () => {
    expect(frameAt(data, 0).skeleton.elbowAngle).toBeLessThan(25);
    const { skeleton, strap } = frameAt(data, 1);
    const ribs = polar(polar(skeleton.torso.to, skeleton.torso.angle, -21), skeleton.torso.angle + 90, 14);
    expect(distance(ribs, strap.grip)).toBeLessThan(1.5);
  });

  test('back stays clear of the floor, shoulders move up steadily', () => {
    const heights = steps.map((p) => frameAt(data, p).skeleton.torso.to.y);
    expect(heights[0]).toBeGreaterThan(15);
    heights.slice(1).forEach((y, i) => expect(y).toBeGreaterThan(heights[i]!));
  });

  test('body incline matches the description', () => {
    const { skeleton } = frameAt(data, 0);
    const { heel } = data.contacts;
    const incline = (Math.atan2(skeleton.torso.to.y - heel.y, skeleton.torso.to.x - heel.x) * 180) / Math.PI;
    const [min, max] = ([[42, 48], [27, 33], [5, 15], [0, 8], [0, 8]] as const)[level - 1]!;
    expect(incline).toBeGreaterThanOrEqual(min);
    expect(incline).toBeLessThanOrEqual(max);
  });
});

test('timeline loops and holds level 5 for 3 s at the top', () => {
  const data = RING_ROW_LEVELS[4]!;
  const { rest, up, hold } = data.timing;
  expect(hold).toBe(3000);
  expect(progressAt(data, 0)).toBe(0);
  expect(progressAt(data, rest + up + 1)).toBe(1);
  expect(progressAt(data, rest + up + hold - 1)).toBe(1);
  expect(progressAt(data, cycleLength(data))).toBe(0);
});
