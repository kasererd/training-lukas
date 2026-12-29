import { expect, test } from 'vitest';
import { weekStatus, weekStreak } from '../../src/logic/calendar.ts';
import type { Session } from '../../src/logic/types.ts';
import { session } from './helpers.ts';

const main = (...dates: Date[]) => dates.map((d) => session({ startedAt: d.toISOString() }));
const c = (date: Date): Session => session({ sessionNumber: null, startedAt: date.toISOString() });

test('Sunday night and Monday morning are different weeks', () => {
  const sunday = new Date(2026, 0, 11, 23, 59);
  const monday = new Date(2026, 0, 12, 0, 1);
  expect(weekStatus(main(sunday), sunday).main).toBe(1);
  expect(weekStatus(main(sunday), monday).main).toBe(0);
  expect(weekStatus(main(monday), monday).main).toBe(1);
});

test('a week across the turn of the year stays one week', () => {
  // Monday, 28 December 2026 to Sunday, 3 January 2027.
  const sessions = [...main(new Date(2026, 11, 28, 0, 5), new Date(2026, 11, 31, 20), new Date(2027, 0, 3, 23, 50)), c(new Date(2027, 0, 1, 9))];
  expect(weekStatus(sessions, new Date(2027, 0, 2))).toEqual({ main: 3, c: 1, reached: true });
  expect(weekStatus(sessions, new Date(2027, 0, 4)).main).toBe(0);
});

test('goal: three sessions and one C; short counts, aborted and start test do not', () => {
  const at = (d: number) => new Date(2026, 0, d, 18);
  const three = main(at(5), at(7), at(9));
  three[1] = { ...three[1]!, mode: 'short' };
  expect(weekStatus(three, at(10))).toEqual({ main: 3, c: 0, reached: false });
  expect(weekStatus([...three, c(at(6))], at(10)).reached).toBe(true);
  expect(weekStatus([...three.slice(1), c(at(6)), { ...three[0]!, status: 'aborted' }], at(10)).main).toBe(2);
  expect(weekStatus([session({ sessionNumber: null, kind: 'test', startedAt: at(5).toISOString() })], at(10))).toEqual({ main: 0, c: 0, reached: false });
});

test('streak counts full weeks and does not break during the running week', () => {
  const week = (monday: number) => [
    ...main(new Date(2026, 0, monday, 18), new Date(2026, 0, monday + 2, 18), new Date(2026, 0, monday + 4, 18)),
    c(new Date(2026, 0, monday + 5, 18)),
  ];
  const sessions = [...week(5), ...week(12)];
  expect(weekStreak(sessions, new Date(2026, 0, 18))).toBe(2);
  expect(weekStreak(sessions, new Date(2026, 0, 21))).toBe(2);
  expect(weekStreak(sessions, new Date(2026, 0, 26))).toBe(0);
});
