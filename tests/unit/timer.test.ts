import { expect, test } from 'vitest';
import {
  displaySeconds, extendCountdown, formatTime, remainingMs, startCountdown, upcomingCues,
} from '../../src/logic/timer.ts';

const T0 = 1_000_000;

test('remaining time is right after 60 s in the background', () => {
  const countdown = startCountdown(T0, 90);
  expect(displaySeconds(remainingMs(countdown, T0 + 1000))).toBe(89);
  // No calls in between: the page was asleep.
  expect(displaySeconds(remainingMs(countdown, T0 + 61_000))).toBe(29);
  expect(remainingMs(countdown, T0 + 200_000)).toBe(0);
});

test('display reaches 0 only at the end', () => {
  const countdown = startCountdown(T0, 10);
  expect(displaySeconds(remainingMs(countdown, T0))).toBe(10);
  expect(displaySeconds(remainingMs(countdown, T0 + 9_999))).toBe(1);
  expect(displaySeconds(remainingMs(countdown, T0 + 10_000))).toBe(0);
});

test('+15 s moves the end time', () => {
  expect(remainingMs(extendCountdown(startCountdown(T0, 90), 15), T0 + 5000)).toBe(100_000);
});

test('cues: three ticks, then the end tone', () => {
  const cues = upcomingCues(startCountdown(T0, 45), T0);
  expect(cues.map((c) => [c.kind, c.at - T0])).toEqual([
    ['tick', 42_000], ['tick', 43_000], ['tick', 44_000], ['end', 45_000],
  ]);
});

test('half-time cue only on request, missed cues are dropped', () => {
  const countdown = startCountdown(T0, 40);
  expect(upcomingCues(countdown, T0, true)[0]).toEqual({ kind: 'half', at: T0 + 20_000 });
  expect(upcomingCues(countdown, T0 + 38_500, true).map((c) => c.kind)).toEqual(['tick', 'end']);
  expect(upcomingCues(countdown, T0 + 60_000, true)).toEqual([]);
});

test('no second half-time cue after +15 s', () => {
  const countdown = extendCountdown(startCountdown(T0, 45), 15);
  expect(upcomingCues(countdown, T0 + 24_000, true).map((c) => c.kind)).toEqual(['tick', 'tick', 'tick', 'end']);
});

test('time format', () => {
  expect([0, 9, 59, 60, 105].map(formatTime)).toEqual(['0', '9', '59', '1:00', '1:45']);
});
