// Best values are always calculated from the sessions, never stored.
import { getExercise } from '../data/exercises.ts';
import { setValue } from './progression.ts';
import type { Session, SetLog } from './types.ts';

export interface PersonalBest {
  exerciseId: string;
  level: number;
  /** Repetitions or seconds, for one-sided exercises of the weaker side. */
  value: number;
  loadKg: number;
  achievedAt: string;
}

/** More weight beats more repetitions. */
const isBetter = (set: SetLog, best: PersonalBest) => {
  const load = set.extraLoadKg ?? 0;
  return load > best.loadKg || (load === best.loadKg && setValue(set) > best.value);
};

const keyOf = (exerciseId: string, level: number) => `${exerciseId}#${level}`;

/** Best set per exercise and level. Short and aborted sessions count, their sets were done. */
export function personalBests(sessions: readonly Session[]): Map<string, PersonalBest> {
  const bests = new Map<string, PersonalBest>();
  const sets = sessions.flatMap((s) => s.sets).sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  for (const set of sets) {
    if (!getExercise(set.exerciseId).progression || setValue(set) <= 0) continue;
    const key = keyOf(set.exerciseId, set.level);
    const best = bests.get(key);
    if (best && !isBetter(set, best)) continue;
    bests.set(key, {
      exerciseId: set.exerciseId,
      level: set.level,
      value: setValue(set),
      loadKg: set.extraLoadKg ?? 0,
      achievedAt: set.completedAt,
    });
  }
  return bests;
}

/** Bests of `session` that beat an earlier value on the same level; a first attempt is no record. */
export function newBests(session: Session, earlier: readonly Session[]): PersonalBest[] {
  const before = personalBests(earlier.filter((s) => s.id !== session.id));
  return [...personalBests([session]).values()].filter((best) => {
    const old = before.get(keyOf(best.exerciseId, best.level));
    return old !== undefined && (best.loadKg > old.loadKg || (best.loadKg === old.loadKg && best.value > old.value));
  });
}
