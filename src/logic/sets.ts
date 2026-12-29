// Building and reading logged sets during a workout.
import { getExercise, levelOf } from '../data/exercises.ts';
import { setsOf } from './progression.ts';
import type { ProgramState, Session, SetLog } from './types.ts';

export const VALUE_FIELDS = ['reps', 'repsLeft', 'repsRight', 'seconds', 'secondsLeft', 'secondsRight'] as const;
export type ValueField = (typeof VALUE_FIELDS)[number];
export type SetValues = Partial<Record<ValueField, number>>;
export type Side = 'left' | 'right';

/** The fields a set on this level has to fill: one, or left and right. */
export function valueFields(exerciseId: string, level: number): ValueField[] {
  const exercise = getExercise(exerciseId);
  return levelOf(exercise, level).perSide ? [`${exercise.unit}Left`, `${exercise.unit}Right`] : [exercise.unit];
}

/** Order of the sides: the weaker one first; undefined when both work together. */
export function sideOrder(exerciseId: string, level: number, weaker: Side): Side[] | undefined {
  if (!levelOf(getExercise(exerciseId), level).perSide) return undefined;
  return weaker === 'left' ? ['left', 'right'] : ['right', 'left'];
}

/** One-sided sets always get both sides; a side that was not trained counts 0. */
export function buildSet(
  state: ProgramState, exerciseId: string, setIndex: number, values: SetValues, now: Date,
): SetLog {
  const level = state.levels[exerciseId] ?? 1;
  const { loadKg, bandLayers } = levelOf(getExercise(exerciseId), level);
  const extraLoadKg = loadKg === undefined ? undefined : (state.extraLoadKg[exerciseId] ?? loadKg);
  return {
    exerciseId,
    level,
    setIndex,
    ...Object.fromEntries(valueFields(exerciseId, level).map((field) => [field, values[field] ?? 0])),
    ...(extraLoadKg !== undefined && { extraLoadKg }),
    ...(bandLayers !== undefined && { bandLayers }),
    completedAt: now.toISOString(),
  };
}

/** Adds the set or replaces the earlier entry of the same set. */
export function putSet(session: Session, set: SetLog): Session {
  const others = session.sets.filter((s) => s.exerciseId !== set.exerciseId || s.setIndex !== set.setIndex);
  return { ...session, sets: [...others, set] };
}

/** Sets of the latest earlier session with this exercise on this level. */
export function lastSets(session: Session, sessions: readonly Session[], exerciseId: string, level: number): SetLog[] {
  return sessions
    .filter((s) => s.id !== session.id && s.startedAt < session.startedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((s) => setsOf(s, exerciseId).filter((set) => set.level === level))
    .find((sets) => sets.length > 0) ?? [];
}

/** Values to begin with: the same set last time, else the latest known set, else the lower end of the range. */
export function suggestedValues(
  session: Session, sessions: readonly Session[], exerciseId: string, level: number, setIndex: number,
): SetValues {
  const last = lastSets(session, sessions, exerciseId, level);
  const today = setsOf(session, exerciseId).filter((s) => s.level === level);
  const source = last.find((s) => s.setIndex === setIndex) ?? today.at(-1) ?? last.at(-1);
  const { min } = levelOf(getExercise(exerciseId), level).range;
  return Object.fromEntries(valueFields(exerciseId, level).map((field) => [field, source?.[field] ?? min]));
}

/** "8" or, left and right, "8/7"; seconds with unit. */
export function formatSet(set: SetLog): string {
  const fields = valueFields(set.exerciseId, set.level);
  return fields.map((field) => set[field] ?? 0).join('/') + (getExercise(set.exerciseId).unit === 'seconds' ? ' s' : '');
}

/** Equipment for the next exercise that is not already in place. */
export function setupChange(from: readonly string[], to: readonly string[]): string[] {
  return to.filter((item) => !from.includes(item));
}
