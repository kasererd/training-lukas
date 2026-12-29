// Level suggestions. The app suggests, the person decides.
import { getExercise, levelOf } from '../data/exercises.ts';
import { phaseOf, plannedExercises } from './program-engine.ts';
import type { ProgramState, Session, SetLog } from './types.ts';

export interface Suggestion {
  exerciseId: string;
  kind: 'harder' | 'easier' | 'more-load';
  level: number;
  loadKg?: number;
}

const LOAD_STEP_KG = 2.5;

/** Repetitions or seconds of a set; the weaker side decides. */
export function setValue(set: SetLog): number {
  const values = [set.reps, set.repsLeft, set.repsRight, set.seconds, set.secondsLeft, set.secondsRight];
  const present = values.filter((v) => v !== undefined);
  return present.length > 0 ? Math.min(...present) : 0;
}

export function setsOf(session: Session, exerciseId: string): SetLog[] {
  return session.sets.filter((s) => s.exerciseId === exerciseId).sort((a, b) => a.setIndex - b.setIndex);
}

/** Only full sessions of phase 2 and 3; C has no phase of its own and follows the program. */
function allowsSuggestions(session: Session, state: ProgramState): boolean {
  if (session.status !== 'completed' || session.kind === 'test' || session.mode !== 'full' || session.reducedSets) return false;
  const phase = phaseOf(session.sessionNumber ?? state.nextSession)?.id;
  return phase === 2 || phase === 3;
}

function suggestHarder(exerciseId: string, level: number, loadKg: number | undefined): Suggestion | undefined {
  const exercise = getExercise(exerciseId);
  if (level < exercise.levels.length) {
    const next = levelOf(exercise, level + 1).loadKg;
    return { exerciseId, kind: 'harder', level: level + 1, ...(next !== undefined && { loadKg: next }) };
  }
  // Highest level: only exercises with a backpack get heavier.
  const base = levelOf(exercise, level).loadKg;
  if (base === undefined) return undefined;
  return { exerciseId, kind: 'more-load', level, loadKg: (loadKg ?? base) + LOAD_STEP_KG };
}

/**
 * Suggestions after `session`. `state` is the program the session was trained with,
 * `earlier` are all other sessions. A declined suggestion returns only when a later
 * session fulfils the condition again, because each session is judged on its own end.
 */
export function suggestions(session: Session, state: ProgramState, earlier: readonly Session[]): Suggestion[] {
  if (!allowsSuggestions(session, state)) return [];
  const result: Suggestion[] = [];
  for (const { exercise, sets: planned } of plannedExercises(session)) {
    const sets = setsOf(session, exercise.id);
    const level = state.levels[exercise.id] ?? 1;
    // Changed to another level during the session: no clear basis for a suggestion.
    if (!exercise.progression || sets.length === 0 || sets.some((s) => s.level !== level)) continue;
    const { range } = levelOf(exercise, level);

    const allAtTop = sets.length >= planned && sets.every((s) => setValue(s) >= range.max);
    if (allAtTop && (session.reserve[exercise.id] ?? 0) >= 1) {
      const harder = suggestHarder(exercise.id, level, state.extraLoadKg[exercise.id]);
      if (harder) result.push(harder);
      continue;
    }

    const firstBelow = (list: SetLog[]) =>
      list[0] !== undefined && list[0].setIndex === 0 && list[0].level === level && setValue(list[0]) < range.min;
    if (level > 1 && firstBelow(sets)) {
      const previous = earlier
        .filter((s) => s.id !== session.id && s.status === 'completed' && s.startedAt < session.startedAt)
        .filter((s) => setsOf(s, exercise.id).length > 0)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
      if (previous && firstBelow(setsOf(previous, exercise.id))) {
        const loadKg = levelOf(exercise, level - 1).loadKg;
        result.push({ exerciseId: exercise.id, kind: 'easier', level: level - 1, ...(loadKg !== undefined && { loadKg }) });
      }
    }
  }
  return result;
}
