// Rough length of a session for the start screen.
import { levelOf } from '../data/exercises.ts';
import { SHORT_WARMUP_SECONDS, TEST_REST_SECONDS, TEST_STEPS } from '../data/program.ts';
import { CHANGE_SECONDS, LEAD_SECONDS, STATION_SECONDS, WARMUP } from '../data/warmup.ts';
import { plannedExercises } from './program-engine.ts';
import type { ProgramState, Session } from './types.ts';

const SECONDS_PER_REP = 3;
const SECONDS_PER_TEST = 60;
const FULL_WARMUP = WARMUP.length * (STATION_SECONDS + CHANGE_SECONDS);

/** Minutes, rounded to 5. */
export function estimateMinutes(
  session: Pick<Session, 'kind' | 'mode' | 'sessionNumber' | 'reducedSets'>,
  state: ProgramState,
  rests: Readonly<Record<string, number>> = {},
): number {
  let seconds = session.kind === 'C' ? 0 : session.mode === 'short' ? SHORT_WARMUP_SECONDS : FULL_WARMUP;
  if (session.kind === 'test') seconds += TEST_STEPS.length * SECONDS_PER_TEST + (TEST_STEPS.length - 1) * TEST_REST_SECONDS;
  for (const { exercise, sets, restSeconds } of plannedExercises(session, rests)) {
    const { range, perSide } = levelOf(exercise, state.levels[exercise.id] ?? 1);
    const work = exercise.unit === 'reps' ? range.max * SECONDS_PER_REP : LEAD_SECONDS + range.max;
    seconds += sets * (work * (perSide ? 2 : 1) + restSeconds);
  }
  return Math.max(5, Math.round(seconds / 300) * 5);
}
