import { describe, expect, test } from 'vitest';
import { getExercise, levelOf } from '../../src/data/exercises.ts';
import { dayNumber } from '../../src/logic/calendar.ts';
import { estimateMinutes } from '../../src/logic/duration.ts';
import { dayMarks, exercisePoints, monthDays, sessionsWithoutBackup } from '../../src/logic/history.ts';
import { plannedExercises } from '../../src/logic/program-engine.ts';
import { readSettings } from '../../src/logic/settings.ts';
import { tempoCues } from '../../src/logic/tempo.ts';
import { BASE, day, session, set } from './helpers.ts';

const on = (offset: number, overrides: Parameters<typeof session>[0] = {}) =>
  session({ startedAt: day(offset).toISOString(), finishedAt: day(offset).toISOString(), ...overrides });
const at = (offset: number) => ({ completedAt: day(offset).toISOString() });

describe('progress of one exercise', () => {
  test('best set per session in order of training, active sessions are left out', () => {
    const points = exercisePoints([
      on(4, { sets: [set('ring-row', 0, 9, 2, at(4)), set('ring-row', 1, 8, 2, at(4))] }),
      on(0, { sets: [set('ring-row', 0, 10, 1), set('ring-row', 1, 12, 1), set('plank', 0, 60, 1)] }),
      on(6, { status: 'active', sets: [set('ring-row', 0, 20, 2, at(6))] }),
    ], 'ring-row');
    expect(points).toMatchObject([{ level: 1, value: 12, loadKg: 0 }, { level: 2, value: 9 }]);
    expect(points[1]!.date).toEqual(day(4));
  });

  test('level changed during the session: the last level counts; weaker side; weight', () => {
    const changed = on(0, { sets: [set('ring-row', 0, 12, 1), set('ring-row', 1, 6, 2)] });
    expect(exercisePoints([changed], 'ring-row')).toMatchObject([{ level: 2, value: 6 }]);
    const oneSided = on(0, { sets: [set('bulgarian-split-squat', 0, 10, 4, { repsRight: 7, extraLoadKg: 5 })] });
    expect(exercisePoints([oneSided], 'bulgarian-split-squat')).toMatchObject([{ value: 7, loadKg: 5 }]);
  });
});

test('calendar: most important mark of the day', () => {
  const marks = dayMarks([
    on(0, { sessionNumber: null }), on(0, { mode: 'short' }), on(1, { status: 'aborted' }), on(2, { status: 'active' }),
    on(3, { sessionNumber: null, kind: 'test' }), on(3),
  ]);
  const mark = (offset: number) => marks.get(dayNumber(day(offset)));
  expect([0, 1, 2, 3].map(mark)).toEqual(['short', 'aborted', undefined, 'test']);
});

test('month in weeks from Monday', () => {
  const february = monthDays(2026, 1); // Begins on a Sunday.
  expect(february).toHaveLength(35);
  expect(february.findIndex(Boolean)).toBe(6);
  expect(february.filter(Boolean)).toHaveLength(28);
  expect(monthDays(2027, 1)).toHaveLength(28); // Exactly four weeks.
});

test('sessions that are in no backup yet', () => {
  const sessions = [on(0), on(2), on(4, { status: 'aborted' }), on(5, { sessionNumber: null })];
  expect(sessionsWithoutBackup(sessions, '')).toBe(3);
  expect(sessionsWithoutBackup(sessions, day(2).toISOString())).toBe(1);
  expect(sessionsWithoutBackup(sessions, day(6).toISOString())).toBe(0);
});

test('own rests apply to full sessions and C, not to the short version', () => {
  const rests = { 'ring-row': 200, 'toe-spread': 5 };
  const restOf = (s: ReturnType<typeof session>, id: string) => plannedExercises(s, rests).find((p) => p.exercise.id === id)?.restSeconds;
  expect(restOf(session({ sessionNumber: 5 }), 'ring-row')).toBe(200);
  expect(restOf(session({ sessionNumber: 5 }), 'hip-bridge')).toBe(getExercise('hip-bridge').restSeconds);
  expect(restOf(session({ sessionNumber: null }), 'toe-spread')).toBe(5);
  expect(plannedExercises(session({ sessionNumber: 5, mode: 'short' }), { 'ring-pull-up': 200 })[0]!.restSeconds).toBe(45);
  expect(estimateMinutes(session(), BASE, { 'ring-pull-up': 600 })).toBeGreaterThan(estimateMinutes(session(), BASE));
});

test('stored rests: unknown exercises and wrong values are ignored', () => {
  expect(readSettings({ rests: { 'ring-row': 60, unknown: 60, plank: '60' } }).rests).toEqual({ 'ring-row': 60 });
  expect(readSettings({ rests: null }).rests).toEqual({});
  expect(readSettings({ rests: 5 }).rests).toEqual({});
});

test('stored settings outside the allowed values fall back to the default', () => {
  expect(readSettings({ volume: 500, weakerSide: 'x', lastBackupAt: 'zzz' })).toMatchObject({ volume: 0.6, weakerSide: 'left', lastBackupAt: '' });
  expect(readSettings({ volume: 0, weakerSide: 'right' })).toMatchObject({ volume: 0, weakerSide: 'right' });
});

test('tempo tones: three seconds down, optional hold, then up', () => {
  const { tempo } = levelOf(getExercise('slow-push-up'), 2);
  const cues = tempoCues(tempo!, 2, 0);
  expect(cues.slice(0, 6).map(({ at: time, kind }) => [time / 1000, kind])).toEqual([
    [5, 'beat'], [6, 'beat'], [7, 'beat'], [8, 'beat'], [9, 'up'], [11, 'beat'],
  ]);
  expect(cues).toHaveLength(10);
  expect(levelOf(getExercise('ring-row'), 1).tempo).toBeUndefined();
});
