// Calendar days and weeks in the time zone of the device.
import { WEEKLY_C_GOAL, WEEKLY_MAIN_GOAL } from '../data/program.ts';
import type { Session } from './types.ts';

const DAY_MS = 86_400_000;

/** Running number of the local calendar day; independent of daylight saving time. */
export function dayNumber(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** Running number of the local week, Monday to Sunday. */
export function weekNumber(date: Date): number {
  return Math.floor((dayNumber(date) + 3) / 7); // 1 January 1970 was a Thursday.
}

/** When a session was trained: its last set, because it may have been continued on another day. */
export function trainedAt({ sets, startedAt, finishedAt, kind }: Session): Date {
  const last = sets.map((s) => s.completedAt).sort().at(-1);
  return new Date(last ?? (kind === 'test' ? finishedAt : undefined) ?? startedAt);
}

export interface WeekStatus {
  /** Finished sessions of A, B and final test, at most the goal. */
  main: number;
  c: number;
  reached: boolean;
}

function statusOf(sessions: readonly Session[], week: number): WeekStatus {
  const done = sessions.filter((s) => s.status === 'completed' && weekNumber(trainedAt(s)) === week);
  // The start test has no session number and is not a training session.
  const main = Math.min(WEEKLY_MAIN_GOAL, done.filter((s) => s.sessionNumber !== null).length);
  const c = Math.min(WEEKLY_C_GOAL, done.filter((s) => s.kind === 'C').length);
  return { main, c, reached: main === WEEKLY_MAIN_GOAL && c === WEEKLY_C_GOAL };
}

export function weekStatus(sessions: readonly Session[], now: Date): WeekStatus {
  return statusOf(sessions, weekNumber(now));
}

/** Weeks in a row with the goal reached; the running week counts only once it is reached. */
export function weekStreak(sessions: readonly Session[], now: Date): number {
  const current = weekNumber(now);
  let streak = statusOf(sessions, current).reached ? 1 : 0;
  for (let week = current - 1; statusOf(sessions, week).reached; week--) streak++;
  return streak;
}
