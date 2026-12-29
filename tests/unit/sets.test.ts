import { expect, test } from 'vitest';
import { estimateMinutes } from '../../src/logic/duration.ts';
import { breakInfo, nextOpenSet, plannedSets, sessionPhase, setLevel } from '../../src/logic/program-engine.ts';
import { buildSet, formatSet, lastSets, putSet, setupChange, sideOrder, suggestedValues } from '../../src/logic/sets.ts';
import { DEFAULT_SETTINGS, readSettings, readTestDraft } from '../../src/logic/settings.ts';
import { createBackup, parseBackup } from '../../src/storage/backup.ts';
import { BASE, day, perfect, session, set } from './helpers.ts';

const now = day(3);

test('a one-sided set always has both sides', () => {
  const left = buildSet(BASE, 'side-plank', 0, { secondsLeft: 30 }, now);
  expect(left).toEqual({ exerciseId: 'side-plank', level: 1, setIndex: 0, secondsLeft: 30, secondsRight: 0, completedAt: now.toISOString() });
  expect(formatSet(left)).toBe('30/0 s');
});

test('backpack weight and band layers are logged', () => {
  const loaded = setLevel(BASE, 'bulgarian-split-squat', 5, 12.5);
  expect(buildSet(loaded, 'bulgarian-split-squat', 0, {}, now)).toMatchObject({ extraLoadKg: 12.5 });
  expect(buildSet(setLevel(BASE, 'face-pull', 3), 'face-pull', 0, { reps: 15 }, now)).toMatchObject({ bandLayers: 2 });
  expect(buildSet(setLevel(BASE, 'face-pull', 4), 'face-pull', 0, { reps: 8 }, now)).not.toHaveProperty('bandLayers');
});

test('sets built during training survive backup and import', () => {
  const planned = plannedSets(session());
  const full = planned.reduce((s, p) => putSet(s, buildSet(BASE, p.exerciseId, p.setIndex, {}, now)), session());
  const backup = createBackup({ program: BASE, sessions: [full], tests: [], settings: {} }, now);
  expect(parseBackup(JSON.stringify(backup)).ok).toBe(true);
});

test('a backup that could not be read back is not created', () => {
  const broken = { ...session(), sets: [{ exerciseId: 'side-plank', level: 1, setIndex: 0, secondsLeft: 5, completedAt: now.toISOString() }] };
  expect(() => createBackup({ program: BASE, sessions: [broken], tests: [], settings: {} }, now)).toThrow();
});

test('correcting a set replaces it', () => {
  const once = putSet(session(), set('ring-row', 0, 8, 1));
  expect(putSet(once, set('ring-row', 0, 10, 1)).sets.map((s) => s.reps)).toEqual([10]);
});

test('values begin with the same set last time on this level', () => {
  const old = session({ startedAt: day(0).toISOString(), sets: [set('ring-row', 0, 9, 1), set('ring-row', 1, 7, 1)] });
  const other = session({ startedAt: day(1).toISOString(), sets: [set('ring-row', 0, 12, 2)] });
  const today = session({ startedAt: day(3).toISOString() });
  const all = [old, other, today];
  expect(lastSets(today, all, 'ring-row', 1).map(formatSet)).toEqual(['9', '7']);
  expect(suggestedValues(today, all, 'ring-row', 1, 1)).toEqual({ reps: 7 });
  // Nothing known on level 3: lower end of the range.
  expect(suggestedValues(today, all, 'ring-row', 3, 0)).toEqual({ reps: 8 });
  const begun = putSet(today, set('ring-row', 0, 11, 3));
  expect(suggestedValues(begun, all, 'ring-row', 3, 1)).toEqual({ reps: 11 });
  expect(suggestedValues(today, all, 'bulgarian-split-squat', 1, 0)).toEqual({ repsLeft: 8, repsRight: 8 });
});

test('the weaker side begins; exercises for both sides have no order', () => {
  expect(sideOrder('side-plank', 1, 'left')).toEqual(['left', 'right']);
  expect(sideOrder('side-plank', 1, 'right')).toEqual(['right', 'left']);
  expect(sideOrder('hip-bridge', 1, 'left')).toBeUndefined();
});

test('a skipped exercise does not come back after a restart', () => {
  const started = session({ status: 'active', sets: [set('feet-elevated-push-up', 0, 8, 1)] });
  expect(nextOpenSet(started)).toEqual({ exerciseId: 'feet-elevated-push-up', setIndex: 1 });
  expect(nextOpenSet({ ...started, sets: [set('wrist-extension', 1, 12, 1)] })).toBeUndefined();
});

test('rebuilding names only what is not in place yet', () => {
  expect(setupChange(['Matte'], ['Matte', 'Box 30 cm'])).toEqual(['Box 30 cm']);
  expect(setupChange(['Box 30 cm'], ['Box 40 cm'])).toEqual(['Box 40 cm']);
});

test('a session continued later counts on the day of its last set', () => {
  const late = set('ring-row', 0, 8, 1, { completedAt: day(12).toISOString() });
  const continued = session({ startedAt: day(0).toISOString(), finishedAt: day(14).toISOString(), sets: [late] });
  expect(breakInfo([continued], day(13))).toMatchObject({ days: 1, restDayHint: true, reducedSets: false });
});

test('phase of a session', () => {
  expect(sessionPhase(session({ sessionNumber: 5 }))?.id).toBe(2);
  expect(sessionPhase(session({ sessionNumber: 5, reducedSets: true }))?.id).toBe(1);
  expect(sessionPhase(session({ sessionNumber: 5, mode: 'short' }))).toBeUndefined();
  expect(sessionPhase(session({ sessionNumber: null }))).toBeUndefined();
});

test('estimated length matches the plan', () => {
  const state = { ...BASE, levels: { ...BASE.levels, 'side-plank': 2 } };
  expect(estimateMinutes(session({ sessionNumber: 5 }), state)).toBe(45);
  expect(estimateMinutes(session({ sessionNumber: 6 }), state)).toBe(45);
  expect(estimateMinutes(session({ sessionNumber: 5, mode: 'short' }), state)).toBe(10);
  expect(estimateMinutes(session({ sessionNumber: null }), state)).toBe(25);
});

test('settings: defaults, stored values, wrong types', () => {
  expect(readSettings({})).toEqual(DEFAULT_SETTINGS);
  expect(readSettings({ volume: 0.2, sound: 'yes' })).toEqual({ ...DEFAULT_SETTINGS, volume: 0.2 });
});

test('test values are only used for their own session', () => {
  const stored = { testDraft: { sessionId: 'one', values: { pullUps: 2 } } };
  expect(readTestDraft(stored, 'one')).toEqual({ pullUps: 2 });
  expect(readTestDraft(stored, 'two')).toEqual({});
  expect(readTestDraft({}, 'one')).toEqual({});
});

test('perfect sessions leave nothing open', () => {
  expect(nextOpenSet(perfect(session(), BASE))).toBeUndefined();
});
