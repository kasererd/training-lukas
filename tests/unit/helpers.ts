import { getExercise, levelOf } from '../../src/data/exercises.ts';
import { createProgram, kindOf, plannedExercises } from '../../src/logic/program-engine.ts';
import type { ProgramState, Session, SetLog } from '../../src/logic/types.ts';

export const BASE = createProgram({ pullUps: 0, pushUps: 0, plankSeconds: 0 });

/** Noon local time, `day` days after Monday, 5 January 2026. */
export const day = (offset: number) => new Date(2026, 0, 5 + offset, 12);

let counter = 0;

export function session(overrides: Partial<Session> = {}): Session {
  const sessionNumber = overrides.sessionNumber === undefined ? 5 : overrides.sessionNumber;
  const startedAt = overrides.startedAt ?? day(0).toISOString();
  return {
    id: `session-${++counter}`,
    round: 1,
    sessionNumber,
    kind: sessionNumber === null ? 'C' : kindOf(sessionNumber),
    mode: 'full',
    status: 'completed',
    reducedSets: false,
    startedAt,
    finishedAt: startedAt,
    sets: [],
    reserve: {},
    ...overrides,
  };
}

/** A set with the right fields for the exercise; `value` for both sides if one-sided. */
export function set(exerciseId: string, setIndex: number, value: number, level: number, extra: Partial<SetLog> = {}): SetLog {
  const exercise = getExercise(exerciseId);
  const { perSide } = levelOf(exercise, level);
  const values =
    exercise.unit === 'reps'
      ? perSide ? { repsLeft: value, repsRight: value } : { reps: value }
      : perSide ? { secondsLeft: value, secondsRight: value } : { seconds: value };
  return { exerciseId, level, setIndex, completedAt: day(0).toISOString(), ...values, ...extra };
}

/** All planned sets of every exercise at the top of the range. */
export function perfect(base: Session, state: ProgramState): Session {
  const planned = plannedExercises(base);
  return {
    ...base,
    sets: planned.flatMap(({ exercise, sets }) => {
      const level = state.levels[exercise.id]!;
      return Array.from({ length: sets }, (_, i) => set(exercise.id, i, levelOf(exercise, level).range.max, level));
    }),
    reserve: Object.fromEntries(planned.map(({ exercise }) => [exercise.id, 1 as const])),
  };
}
