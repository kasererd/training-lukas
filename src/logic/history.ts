// Views on past sessions for the history screen. Nothing here is stored.
import { dayNumber, trainedAt } from './calendar.ts';
import { personalBests } from './records.ts';
import type { Session } from './types.ts';

export interface HistoryPoint {
  sessionId: string;
  date: Date;
  level: number;
  /** Best repetitions or seconds of the session on this level. */
  value: number;
  loadKg: number;
}

/** Ended sessions, oldest first by training day. */
export function pastSessions(sessions: readonly Session[]): Session[] {
  return sessions.filter((s) => s.status !== 'active').sort((a, b) => trainedAt(a).getTime() - trainedAt(b).getTime());
}

/** Best set of an exercise in every session; with several levels in one session the last one counts. */
export function exercisePoints(sessions: readonly Session[], exerciseId: string): HistoryPoint[] {
  return pastSessions(sessions).flatMap((session) => {
    const sets = session.sets.filter((s) => s.exerciseId === exerciseId);
    const level = [...sets].sort((a, b) => a.setIndex - b.setIndex).at(-1)?.level;
    const best = [...personalBests([{ ...session, sets }]).values()].find((b) => b.level === level);
    return best ? [{ sessionId: session.id, date: trainedAt(session), level: best.level, value: best.value, loadKg: best.loadKg }] : [];
  });
}

export type DayMark = 'test' | 'full' | 'short' | 'C' | 'aborted';
const IMPORTANCE: readonly DayMark[] = ['test', 'full', 'short', 'C', 'aborted'];

export function markOf({ status, kind, mode }: Session): DayMark {
  if (status === 'aborted') return 'aborted';
  if (kind === 'test' || kind === 'C') return kind;
  return mode;
}

/** Day number -> most important mark of that day. */
export function dayMarks(sessions: readonly Session[]): Map<number, DayMark> {
  const marks = new Map<number, DayMark>();
  for (const session of pastSessions(sessions)) {
    const day = dayNumber(trainedAt(session));
    const mark = markOf(session);
    const old = marks.get(day);
    if (!old || IMPORTANCE.indexOf(mark) < IMPORTANCE.indexOf(old)) marks.set(day, mark);
  }
  return marks;
}

/** Days of a month in weeks from Monday; undefined before the first and after the last day. */
export function monthDays(year: number, month: number): (Date | undefined)[] {
  const before = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const length = Math.ceil((before + count) / 7) * 7;
  return Array.from({ length }, (_, i) => {
    const day = i - before + 1;
    return day >= 1 && day <= count ? new Date(year, month, day) : undefined;
  });
}

export const BACKUP_EVERY = 6;

/** Finished sessions that are in no backup yet; `lastBackupAt` is empty before the first one. */
export function sessionsWithoutBackup(sessions: readonly Session[], lastBackupAt: string): number {
  return sessions.filter((s) => s.status === 'completed' && (s.finishedAt ?? s.startedAt) > lastBackupAt).length;
}
