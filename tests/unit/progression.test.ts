import { describe, expect, test } from 'vitest';
import { setLevel } from '../../src/logic/program-engine.ts';
import { suggestions } from '../../src/logic/progression.ts';
import { newBests, personalBests } from '../../src/logic/records.ts';
import type { ProgramState, Session } from '../../src/logic/types.ts';
import { BASE, day, perfect, session, set } from './helpers.ts';

const find = (s: Session, state: ProgramState, id: string, earlier: Session[] = []) =>
  suggestions(s, state, earlier).find((x) => x.exerciseId === id);

/** Session A in phase 2 with these values for one exercise. */
const rows = (id: string, level: number, values: number[], overrides: Partial<Session> = {}) =>
  session({ sets: values.map((v, i) => set(id, i, v, level)), reserve: { [id]: 2 }, ...overrides });

describe('harder', () => {
  test('all sets at the top and reserve from 1', () => {
    expect(find(rows('ring-row', 1, [12, 12, 12]), BASE, 'ring-row')).toEqual({ exerciseId: 'ring-row', kind: 'harder', level: 2 });
    expect(find(rows('ring-row', 1, [12, 12, 12], { reserve: { 'ring-row': 1 } }), BASE, 'ring-row')).toBeDefined();
    expect(find(rows('ring-row', 1, [12, 12, 12], { reserve: { 'ring-row': 0 } }), BASE, 'ring-row')).toBeUndefined();
    expect(find(rows('ring-row', 1, [12, 12, 12], { reserve: {} }), BASE, 'ring-row')).toBeUndefined();
    expect(find(rows('ring-row', 1, [12, 12, 11]), BASE, 'ring-row')).toBeUndefined();
    expect(find(rows('ring-row', 1, [12, 12]), BASE, 'ring-row')).toBeUndefined();
  });

  test('only full sessions of phase 2 and 3', () => {
    const count = (o: Partial<Session>) => suggestions(perfect(session(o), BASE), BASE, []).length;
    expect(count({ sessionNumber: 5 })).toBeGreaterThan(0);
    expect(count({ sessionNumber: 15 })).toBeGreaterThan(0);
    expect(count({ sessionNumber: 3 })).toBe(0);
    expect(count({ sessionNumber: 16 })).toBe(0);
    expect(count({ sessionNumber: 18 })).toBe(0);
    expect(count({ sessionNumber: 5, mode: 'short' })).toBe(0);
    expect(count({ sessionNumber: 5, reducedSets: true })).toBe(0);
    expect(count({ sessionNumber: 5, status: 'aborted' })).toBe(0);
  });

  test('C follows the phase of the program, stretching is never suggested', () => {
    const c = perfect(session({ sessionNumber: null }), BASE);
    expect(suggestions(c, { ...BASE, nextSession: 2 }, [])).toEqual([]);
    const found = suggestions(c, { ...BASE, nextSession: 5 }, []).map((s) => s.exerciseId);
    expect(found).toContain('forefoot-dome');
    expect(found).not.toContain('calf-stretch');
  });

  test('no suggestion when the level was changed during the session', () => {
    const mixed = rows('ring-row', 1, [12, 12, 12]);
    mixed.sets[2] = set('ring-row', 2, 12, 2);
    expect(find(mixed, BASE, 'ring-row')).toBeUndefined();
  });

  test('levels with their own range', () => {
    const state = setLevel(BASE, 'ring-pull-up', 4);
    expect(find(rows('ring-pull-up', 4, [5, 5, 5]), state, 'ring-pull-up')).toMatchObject({ kind: 'harder', level: 5 });
    expect(find(rows('ring-pull-up', 4, [5, 5, 4]), state, 'ring-pull-up')).toBeUndefined();
  });

  test('one-sided: the weaker side decides', () => {
    const id = 'hip-bridge';
    const uneven = rows(id, 2, [12, 12, 12]);
    uneven.sets[1] = { ...uneven.sets[1]!, repsRight: 11 };
    expect(find(uneven, BASE, id)).toBeUndefined();
    expect(find(rows(id, 2, [12, 12, 12]), BASE, id)).toMatchObject({ kind: 'harder', level: 3 });
  });

  test('highest level: 2.5 kg more with a backpack, otherwise nothing', () => {
    const id = 'feet-elevated-push-up';
    const state = setLevel(BASE, id, 6);
    expect(find(rows(id, 6, [12, 12, 12]), state, id)).toEqual({ exerciseId: id, kind: 'more-load', level: 6, loadKg: 7.5 });
    const heavier = setLevel(state, id, 6, 7.5);
    expect(find(rows(id, 6, [12, 12, 12]), heavier, id)).toMatchObject({ loadKg: 10 });
    expect(find(rows('ring-row', 5, [12, 12, 12]), setLevel(BASE, 'ring-row', 5), 'ring-row')).toBeUndefined();
  });

  test('the next level brings its backpack weight', () => {
    expect(find(rows('feet-elevated-push-up', 5, [12, 12, 12]), setLevel(BASE, 'feet-elevated-push-up', 5), 'feet-elevated-push-up'))
      .toEqual({ exerciseId: 'feet-elevated-push-up', kind: 'harder', level: 6, loadKg: 5 });
  });
});

describe('easier', () => {
  const id = 'ring-row';
  const state = setLevel(BASE, id, 3);
  const on = (d: number, level: number, first: number) => rows(id, level, [first, 8, 8], { startedAt: day(d).toISOString() });

  test('first set below the range twice in a row on the same level', () => {
    expect(find(on(4, 3, 7), state, id, [on(0, 3, 7)])).toEqual({ exerciseId: id, kind: 'easier', level: 2 });
    expect(find(on(4, 3, 7), state, id, [])).toBeUndefined();
    expect(find(on(4, 3, 8), state, id, [on(0, 3, 7)])).toBeUndefined();
    expect(find(on(4, 3, 7), state, id, [on(0, 2, 7)])).toBeUndefined();
    // A good session in between breaks the row; sessions without the exercise do not.
    expect(find(on(4, 3, 7), state, id, [on(0, 3, 7), on(2, 3, 9)])).toBeUndefined();
    expect(find(on(4, 3, 7), state, id, [on(0, 3, 7), rows('plank', 1, [40], { startedAt: day(2).toISOString() })])).toBeDefined();
  });

  test('aborted sessions do not count', () => {
    expect(find(on(4, 3, 7), state, id, [{ ...on(0, 3, 7), status: 'aborted' }])).toBeUndefined();
  });

  test('nothing below level 1', () => {
    expect(find(on(4, 1, 5), BASE, id, [on(0, 1, 5)])).toBeUndefined();
  });

  test('one-sided: the weaker side decides', () => {
    const uneven = (d: number) => {
      const s = rows('hip-bridge', 2, [10], { startedAt: day(d).toISOString() });
      s.sets[0] = { ...s.sets[0]!, repsLeft: 7 };
      return s;
    };
    expect(find(uneven(4), BASE, 'hip-bridge', [uneven(0)])).toMatchObject({ kind: 'easier', level: 1 });
  });
});

describe('records', () => {
  test('per exercise and level, weight first, weaker side, short version counts', () => {
    const bests = personalBests([
      rows('ring-row', 1, [9, 11]),
      rows('ring-row', 2, [8], { mode: 'short' }),
      session({ sets: [set('hip-bridge', 0, 12, 2, { repsRight: 9 })] }),
      session({ sets: [set('ring-pull-up', 0, 8, 6, { extraLoadKg: 2.5 }), set('ring-pull-up', 1, 3, 6, { extraLoadKg: 5 })] }),
      session({ sessionNumber: null, sets: [set('calf-stretch', 0, 30, 1)] }),
    ]);
    expect(bests.get('ring-row#1')?.value).toBe(11);
    expect(bests.get('ring-row#2')?.value).toBe(8);
    expect(bests.get('hip-bridge#2')?.value).toBe(9);
    expect(bests.get('ring-pull-up#6')).toMatchObject({ value: 3, loadKg: 5 });
    expect(bests.has('calf-stretch#1')).toBe(false);
  });

  test('new bests need an earlier value on the same level', () => {
    const before = [rows('ring-row', 1, [10])];
    expect(newBests(rows('ring-row', 1, [11]), before)).toMatchObject([{ exerciseId: 'ring-row', value: 11 }]);
    expect(newBests(rows('ring-row', 1, [10]), before)).toEqual([]);
    expect(newBests(rows('ring-row', 2, [12]), before)).toEqual([]);
  });
});
