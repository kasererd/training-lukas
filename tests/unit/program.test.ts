import { describe, expect, test } from 'vitest';
import { EXERCISES, getExercise, levelOf } from '../../src/data/exercises.ts';
import { PHASES, SHORT_WARMUP_SECONDS, TEST_REST_SECONDS, WORKOUTS, WORKOUT_C } from '../../src/data/program.ts';
import { CHANGE_SECONDS, STATION_SECONDS, WARMUP } from '../../src/data/warmup.ts';
import {
  advance, allEasier, breakInfo, createExtraSession, createProgram, createSession, finishSession,
  isRoundFinished, nextOpenSet, phaseOf, plannedExercises, setLevel, startLevels, startNextRound,
} from '../../src/logic/program-engine.ts';
import type { ProgramState, Session } from '../../src/logic/types.ts';
import { BASE, day, perfect, session, set } from './helpers.ts';

const at = (nextSession: number): ProgramState => ({ ...BASE, nextSession });
const setCounts = (s: Session) => plannedExercises(s).map((p) => p.sets);

test('sessions alternate A and B, 18 is the test, then a new round from 4', () => {
  let state = BASE;
  const kinds: string[] = [];
  const done: Session[] = [];
  for (let i = 1; i <= 18; i++) {
    expect(state.nextSession).toBe(i);
    expect(isRoundFinished(state, done)).toBe(false);
    const current = createSession(state, { id: `s${i}`, now: day(i * 2), sessions: done });
    kinds.push(current.kind);
    const finished: Session = { ...current, status: 'completed' };
    done.push(finished);
    state = advance(state, finished);
  }
  expect(kinds.join(' ')).toBe('A B A B A B A B A B A B A B A B A test');
  expect(isRoundFinished(state, done)).toBe(true);
  const levels = { ...state.levels, plank: 3 };
  const next = startNextRound({ ...state, levels });
  expect(next).toMatchObject({ round: 2, nextSession: 4, levels });
  expect(isRoundFinished(next, done)).toBe(false);
  expect(createSession(next, { id: 'n', now: day(40), sessions: done }).kind).toBe('B');
});

test('aborted sessions, C and the start test do not move the program', () => {
  expect(advance(at(5), session({ sessionNumber: 5, status: 'aborted' })).nextSession).toBe(5);
  expect(advance(at(5), session({ sessionNumber: null })).nextSession).toBe(5);
  expect(advance(at(1), session({ sessionNumber: null, kind: 'test' })).nextSession).toBe(1);
  expect(advance({ ...at(5), round: 2 }, session({ sessionNumber: 5 })).nextSession).toBe(5);
  expect(advance(at(18), session({ sessionNumber: 18 })).nextSession).toBe(18);
  // Saving the same session again must not skip one.
  expect(advance(at(6), session({ sessionNumber: 5 })).nextSession).toBe(6);
});

test('phases', () => {
  const ids = Array.from({ length: 18 }, (_, i) => phaseOf(i + 1)?.id);
  expect(ids).toEqual([1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, undefined]);
});

describe('sets per phase (last value: wrist exercise)', () => {
  test.each([
    [1, [2, 2, 2, 2, 2, 2, 1]],
    [2, [2, 2, 2, 2, 2, 2, 1]],
    [4, [3, 3, 3, 3, 2, 2, 2]],
    [5, [3, 3, 3, 3, 3, 2, 2]],
    [15, [3, 3, 3, 3, 3, 2, 2]],
    [16, [2, 2, 2, 2, 1, 1, 1]],
    [17, [2, 2, 2, 2, 2, 1, 1]],
  ])('session %i', (sessionNumber, expected) => {
    expect(setCounts(session({ sessionNumber }))).toEqual(expected);
  });

  test.each([
    [9, false, false], [10, true, false], [20, true, false], [21, true, true],
  ])('after a break of %i days', (days, reduced, offerEasier) => {
    const sessions = [session({ sessionNumber: 4, startedAt: day(0).toISOString() })];
    expect(breakInfo(sessions, day(days))).toMatchObject({ days, reducedSets: reduced, offerEasier });
    const next = createSession(at(5), { id: 'n', now: day(days), sessions });
    expect(next.sessionNumber).toBe(5);
    expect(setCounts(next)).toEqual(reduced ? [2, 2, 2, 2, 2, 2, 1] : [3, 3, 3, 3, 3, 2, 2]);
  });
});

test('the final test is never reduced after a break', () => {
  const sessions = [session({ sessionNumber: 17 })];
  expect(createSession(at(18), { id: 't', now: day(12), sessions }).reducedSets).toBe(false);
});

test('rest day hint for today and yesterday, C is ignored', () => {
  const trained = [session({ startedAt: new Date(2026, 0, 5, 23, 50).toISOString() })];
  expect(breakInfo(trained, new Date(2026, 0, 6, 0, 10)).restDayHint).toBe(true);
  expect(breakInfo(trained, day(2)).restDayHint).toBe(false);
  const withC = [...trained, session({ sessionNumber: null, startedAt: day(9).toISOString() })];
  expect(breakInfo(withC, day(10))).toMatchObject({ restDayHint: false, reducedSets: true });
  expect(breakInfo([], day(0))).toMatchObject({ days: undefined, restDayHint: false, reducedSets: false });
});

test('a break is counted in calendar days across daylight saving time', () => {
  const sessions = [session({ startedAt: new Date(2026, 2, 20, 22).toISOString() })];
  expect(breakInfo(sessions, new Date(2026, 2, 30, 6)).days).toBe(10);
});

test('set totals per type match the plan', () => {
  const totals = (kind: 'A' | 'B') => {
    const sum: Record<string, number> = {};
    for (const { exercise, sets } of plannedExercises(session({ kind, sessionNumber: kind === 'A' ? 5 : 4 }))) {
      sum[exercise.role] = (sum[exercise.role] ?? 0) + sets;
    }
    return sum;
  };
  expect(totals('A')).toEqual({ pull: 9, push: 3, legs: 3, core: 2, extra: 2 });
  expect(totals('B')).toEqual({ pull: 3, push: 6, legs: 3, core: 4, extra: 2 });
});

describe('start levels at the limits', () => {
  const levels = (pullUps: number, pushUps: number, plankSeconds: number) => startLevels({ pullUps, pushUps, plankSeconds });
  test.each([[0, 1], [1, 4], [4, 4], [5, 5]])('%i pull-ups: level %i', (value, level) => {
    expect(levels(value, 0, 0)['ring-pull-up']).toBe(level);
  });
  test.each([[7, 1], [8, 2], [19, 2], [20, 3]])('%i push-ups: level %i', (value, level) => {
    expect(levels(0, value, 0)['feet-elevated-push-up']).toBe(level);
  });
  test.each([[39, 1], [40, 2]])('%i s plank: side plank level %i', (value, level) => {
    expect(levels(0, 0, value)).toMatchObject({ plank: 1, 'side-plank': level });
  });
  test('all others', () => {
    const special = ['ring-pull-up', 'feet-elevated-push-up', 'side-plank', 'hip-bridge'];
    const result = levels(9, 99, 99);
    expect(result['hip-bridge']).toBe(2);
    expect(Object.keys(result)).toHaveLength(EXERCISES.length);
    for (const [id, level] of Object.entries(result)) if (!special.includes(id)) expect(level, id).toBe(1);
  });
});

test('short version: exactly three exercises, 2 sets, 45 s rest', () => {
  const short = (n: number) => plannedExercises(session({ sessionNumber: n, mode: 'short' }));
  expect(short(5).map((p) => p.exercise.id)).toEqual(['ring-pull-up', 'feet-elevated-push-up', 'hip-bridge']);
  expect(short(6).map((p) => p.exercise.id)).toEqual(['pike-push-up', 'ring-row-underhand', 'bulgarian-split-squat']);
  for (const p of [...short(5), ...short(6), ...short(16)]) expect(p).toMatchObject({ sets: 2, restSeconds: 45 });
  expect(() => createSession(at(18), { id: 'x', now: day(0), mode: 'short', sessions: [] })).toThrow();
});

test('short version moves the program on', () => {
  const short = createSession(at(5), { id: 'x', now: day(0), mode: 'short', sessions: [] });
  const finished = finishSession(perfect(short, BASE), day(0));
  expect(finished.status).toBe('completed');
  expect(advance(at(5), finished).nextSession).toBe(6);
});

test('session C: all wrist and foot exercises with full sets', () => {
  const c = createExtraSession(at(1), 'C', { id: 'c', now: day(0), sessions: [] });
  expect(plannedExercises(c).map((p) => p.exercise.id)).toEqual([...WORKOUT_C.exercises]);
  expect(setCounts(c)).toEqual([2, 2, 2, 2, 2, 2, 2]);
});

test('ended early: counts from three exercises with a set, wrist exercise excluded', () => {
  const started = createSession(at(5), { id: 'x', now: day(0), sessions: [] });
  const withSets = (...ids: string[]) => finishSession({ ...started, sets: ids.map((id) => set(id, 0, 5, 1)) }, day(0)).status;
  expect(withSets('ring-pull-up', 'ring-row')).toBe('aborted');
  expect(withSets('ring-pull-up', 'ring-row', 'wrist-extension')).toBe('aborted');
  expect(withSets('ring-pull-up', 'ring-row', 'face-pull')).toBe('completed');
  const finalTest = createSession(at(18), { id: 't', now: day(0), sessions: [] });
  expect(finishSession(finalTest, day(0)).status).toBe('aborted');
  expect(finishSession(finalTest, day(0), true).status).toBe('completed');
});

test('next open set after an interruption', () => {
  const started = createSession(at(5), { id: 'x', now: day(0), sessions: [] });
  expect(nextOpenSet(started)).toEqual({ exerciseId: 'ring-pull-up', setIndex: 0 });
  const sets = [0, 1, 2].map((i) => set('ring-pull-up', i, 6, 1));
  expect(nextOpenSet({ ...started, sets: sets.slice(0, 2) })).toEqual({ exerciseId: 'ring-pull-up', setIndex: 2 });
  expect(nextOpenSet({ ...started, sets })).toEqual({ exerciseId: 'feet-elevated-push-up', setIndex: 0 });
  expect(nextOpenSet(perfect(started, BASE))).toBeUndefined();
});

test('levels: backpack weight follows the level, all easier stops at 1', () => {
  const loaded = setLevel(BASE, 'bulgarian-split-squat', 5);
  expect(loaded.extraLoadKg).toEqual({ 'bulgarian-split-squat': 10 });
  const easier = allEasier(loaded);
  expect(easier.levels).toMatchObject({ 'bulgarian-split-squat': 4, 'hip-bridge': 1, plank: 1 });
  expect(easier.extraLoadKg).toEqual({ 'bulgarian-split-squat': 5 });
  expect(allEasier(easier).extraLoadKg).toEqual({});
});

test('exercise data is complete', () => {
  expect(EXERCISES).toHaveLength(19);
  const used = [...WORKOUTS.A.main, ...WORKOUTS.B.main, ...WORKOUT_C.exercises];
  expect(new Set(used)).toEqual(new Set(EXERCISES.map((e) => e.id)));
  const levels = Object.fromEntries(EXERCISES.map((e) => [e.id, e.levels.length]));
  expect(levels).toMatchObject({
    'ring-pull-up': 6, 'feet-elevated-push-up': 6, 'ring-row': 5, 'hip-bridge': 5, 'face-pull': 4, 'prone-back-extension': 5,
    'pike-push-up': 4, 'ring-row-underhand': 5, 'slow-push-up': 4, 'bulgarian-split-squat': 5, 'side-plank': 4, plank: 4,
  });
  expect(WARMUP.map((s) => s.id)).toEqual(['jumping-jacks', 'arm-circles', 'cat-cow', 'air-squat', 'lunge-twist', 'jumping-jacks']);
});

test('sets, range, rest, sides and backpack weights match the plan', () => {
  const table = EXERCISES.map((e) => [
    e.id, e.sets, `${e.range.min}-${e.range.max}`, e.restSeconds, e.unit, e.perSide, e.levels.map((l) => l.loadKg ?? 0).join(' '),
  ]);
  expect(table).toEqual([
    ['ring-pull-up', 3, '6-10', 90, 'reps', false, '0 0 0 0 0 2.5'],
    ['feet-elevated-push-up', 3, '8-12', 90, 'reps', false, '0 0 0 0 0 5'],
    ['ring-row', 3, '8-12', 90, 'reps', false, '0 0 0 0 0'],
    ['hip-bridge', 3, '8-12', 75, 'reps', true, '0 0 0 0 0'],
    ['face-pull', 3, '15-20', 60, 'reps', false, '0 0 0 0'],
    ['prone-back-extension', 2, '10-15', 60, 'reps', false, '0 0 0 0 0'],
    ['pike-push-up', 3, '6-10', 90, 'reps', false, '0 0 0 0'],
    ['ring-row-underhand', 3, '8-12', 90, 'reps', false, '0 0 0 0 0'],
    ['slow-push-up', 3, '8-12', 90, 'reps', false, '0 0 0 0'],
    ['bulgarian-split-squat', 3, '8-12', 90, 'reps', true, '0 0 0 5 10'],
    ['side-plank', 2, '25-40', 45, 'seconds', true, '0 0 0 0'],
    ['plank', 2, '40-60', 45, 'seconds', false, '0 0 0 0'],
    ['wrist-extension', 2, '12-15', 45, 'reps', true, '0 0 0'],
    ['forearm-rotation', 2, '12-15', 45, 'reps', true, '0 0 0'],
    ['forefoot-dome', 2, '8-12', 30, 'reps', true, '0 0 0'],
    ['toe-spread', 2, '10-15', 30, 'reps', true, '0 0 0'],
    ['band-eversion', 2, '12-15', 30, 'reps', true, '0 0 0'],
    ['single-leg-stand', 2, '20-30', 30, 'seconds', true, '0 0 0'],
    ['calf-stretch', 2, '30-30', 15, 'seconds', true, '0'],
  ]);
  expect(PHASES.map((p) => p.reserve)).toEqual(['3 oder mehr', '2–3', '1–2', '3 oder mehr']);
  expect([TEST_REST_SECONDS, STATION_SECONDS, CHANGE_SECONDS, SHORT_WARMUP_SECONDS]).toEqual([180, 45, 5, 60]);
});

test('safety hints', () => {
  expect(getExercise('bulgarian-split-squat').harderHint).toContain('ruhig steht');
  const wrist = (level: number) => levelOf(getExercise('slow-push-up'), level).wrist;
  expect(wrist(2)).toContain('Fäusten');
  expect(wrist(3)).toBe(getExercise('ring-row').wrist);
  expect(WARMUP[5]!.quiet!.hint).toContain('schneller');
});

test('levels with their own range use it', () => {
  const range = (id: string, level: number) => levelOf(getExercise(id), level).range;
  expect(range('ring-pull-up', 3)).toEqual({ min: 6, max: 10 });
  expect(range('ring-pull-up', 4)).toEqual({ min: 3, max: 5 });
  expect(range('ring-pull-up', 5)).toEqual({ min: 3, max: 8 });
  expect(range('ring-pull-up', 6)).toEqual({ min: 3, max: 8 });
  expect(levelOf(getExercise('hip-bridge'), 1)).toMatchObject({ range: { min: 12, max: 15 }, perSide: false });
  expect(levelOf(getExercise('hip-bridge'), 2)).toMatchObject({ range: { min: 8, max: 12 }, perSide: true });
  expect(range('face-pull', 4)).toEqual({ min: 8, max: 12 });
});

test('a first program starts at session 1', () => {
  expect(createProgram({ pullUps: 0, pushUps: 0, plankSeconds: 0 })).toMatchObject({ round: 1, nextSession: 1, extraLoadKg: {} });
});
