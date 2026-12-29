import { EXERCISES, type Exercise, getExercise, levelOf } from '../data/exercises.ts';
import {
  LAST_SESSION, NEW_ROUND_SESSION, PHASES, type Phase, SHORT_REST_SECONDS, SHORT_SETS, WORKOUTS, WORKOUT_C,
} from '../data/program.ts';
import { dayNumber, trainedAt } from './calendar.ts';
import type { ProgramState, Session, SessionKind, SessionMode, TestResult } from './types.ts';

type TestValues = Pick<TestResult, 'pullUps' | 'pushUps' | 'plankSeconds'>;

const BREAK_REDUCED_DAYS = 10;
const BREAK_EASIER_DAYS = 21;
/** A session ended early counts from this many exercises with at least one set. */
const MIN_EXERCISES = 3;

// --- Program position ---

export function kindOf(sessionNumber: number): SessionKind {
  if (sessionNumber === LAST_SESSION) return 'test';
  return sessionNumber % 2 === 1 ? 'A' : 'B';
}

/** Undefined for the final test. */
export function phaseOf(sessionNumber: number): Phase | undefined {
  return PHASES.find((phase) => sessionNumber >= phase.from && sessionNumber <= phase.to);
}

export function startLevels(test: TestValues): Record<string, number> {
  const levels = Object.fromEntries(EXERCISES.map((exercise) => [exercise.id, 1]));
  levels['ring-pull-up'] = test.pullUps >= 5 ? 5 : test.pullUps >= 1 ? 4 : 1;
  levels['feet-elevated-push-up'] = test.pushUps >= 20 ? 3 : test.pushUps >= 8 ? 2 : 1;
  levels['side-plank'] = test.plankSeconds >= 40 ? 2 : 1;
  levels['hip-bridge'] = 2;
  return levels;
}

export function createProgram(test: TestValues): ProgramState {
  return { round: 1, nextSession: 1, levels: startLevels(test), extraLoadKg: {} };
}

/** Changes a level by hand or by suggestion and sets the matching backpack weight. */
export function setLevel(state: ProgramState, exerciseId: string, level: number, loadKg?: number): ProgramState {
  const load = loadKg ?? levelOf(getExercise(exerciseId), level).loadKg;
  const { [exerciseId]: _previous, ...extraLoadKg } = state.extraLoadKg;
  if (load !== undefined) extraLoadKg[exerciseId] = load;
  return { ...state, levels: { ...state.levels, [exerciseId]: level }, extraLoadKg };
}

/** Offered after a break of 21 days or more. */
export function allEasier(state: ProgramState): ProgramState {
  return Object.entries(state.levels).reduce(
    (next, [id, level]) => (level > 1 ? setLevel(next, id, level - 1) : next),
    state,
  );
}

/** Position after a session has ended. Aborted sessions, C and the start test change nothing. */
export function advance(state: ProgramState, session: Session): ProgramState {
  if (session.status !== 'completed' || session.round !== state.round) return state;
  if (session.sessionNumber !== state.nextSession || state.nextSession === LAST_SESSION) return state;
  return { ...state, nextSession: state.nextSession + 1 };
}

/** True once the final test is done: offer a new round. */
export function isRoundFinished(state: ProgramState, sessions: readonly Session[]): boolean {
  return sessions.some(
    (s) => s.status === 'completed' && s.round === state.round && s.sessionNumber === LAST_SESSION,
  );
}

export function startNextRound(state: ProgramState): ProgramState {
  return { ...state, round: state.round + 1, nextSession: NEW_ROUND_SESSION };
}

// --- Breaks and rest days ---

export interface BreakInfo {
  /** Calendar days since the last training; undefined before the first one. */
  days: number | undefined;
  /** Trained today or yesterday: show a hint, never lock. */
  restDayHint: boolean;
  reducedSets: boolean;
  offerEasier: boolean;
}

/** C may be done on rest days, so it neither ends a break nor triggers the hint. */
export function breakInfo(sessions: readonly Session[], now: Date): BreakInfo {
  const trained = sessions
    .filter((s) => s.status === 'completed' && s.kind !== 'C')
    .map((s) => dayNumber(trainedAt(s)));
  if (trained.length === 0) return { days: undefined, restDayHint: false, reducedSets: false, offerEasier: false };
  const days = dayNumber(now) - Math.max(...trained);
  return {
    days,
    restDayHint: days <= 1,
    reducedSets: days >= BREAK_REDUCED_DAYS,
    offerEasier: days >= BREAK_EASIER_DAYS,
  };
}

// --- Sessions ---

interface NewSession {
  id: string;
  now: Date;
  mode?: SessionMode;
  /** Earlier sessions, to detect a break. */
  sessions: readonly Session[];
}

function emptySession(state: ProgramState, { id, now, mode = 'full' }: NewSession): Omit<Session, 'kind' | 'sessionNumber'> {
  return {
    id, round: state.round, mode, status: 'active', reducedSets: false, startedAt: now.toISOString(), sets: [], reserve: {},
  };
}

/** The next open session of the program (A, B or final test). */
export function createSession(state: ProgramState, options: NewSession): Session {
  const kind = kindOf(state.nextSession);
  if (kind === 'test' && options.mode === 'short') throw new Error('The final test has no short version');
  return {
    ...emptySession(state, options),
    kind,
    sessionNumber: state.nextSession,
    reducedSets: kind !== 'test' && breakInfo(options.sessions, options.now).reducedSets,
  };
}

/** C and the start test are outside the 18 sessions and always run in full. */
export function createExtraSession(state: ProgramState, kind: 'C' | 'test', options: Omit<NewSession, 'mode'>): Session {
  return { ...emptySession(state, options), kind, sessionNumber: null };
}

export interface PlannedExercise {
  exercise: Exercise;
  sets: number;
  restSeconds: number;
}

type SessionPlan = Pick<Session, 'kind' | 'mode' | 'sessionNumber' | 'reducedSets'>;

function setsInPhase(exercise: Exercise, phase: number): number {
  if (exercise.role === 'extra') return phase === 1 || phase === 4 ? 1 : exercise.sets;
  if (phase === 1) return 2;
  if (phase === 4) return exercise.sets - 1;
  return exercise.sets;
}

/** Phase whose rules a session follows; undefined for tests, C and the short version. */
export function sessionPhase({ mode, sessionNumber, reducedSets }: SessionPlan): Phase | undefined {
  if (sessionNumber === null || mode === 'short') return undefined;
  return reducedSets ? PHASES[0] : phaseOf(sessionNumber);
}

/** Exercises of a session in order. `rests` are the user's own rests; the short version keeps its fixed one. Tests have none, see TEST_STEPS. */
export function plannedExercises(
  { kind, mode, sessionNumber, reducedSets }: SessionPlan, rests: Readonly<Record<string, number>> = {},
): PlannedExercise[] {
  const restOf = (exercise: Exercise) => rests[exercise.id] ?? exercise.restSeconds;
  if (kind === 'test') return [];
  if (kind === 'C') {
    return WORKOUT_C.exercises.map(getExercise).map((exercise) => ({
      exercise, sets: exercise.sets, restSeconds: restOf(exercise),
    }));
  }
  const workout = WORKOUTS[kind];
  if (mode === 'short') {
    return workout.short.map((id) => ({
      exercise: getExercise(id), sets: SHORT_SETS, restSeconds: SHORT_REST_SECONDS,
    }));
  }
  const phase = (sessionPhase({ kind, mode, sessionNumber, reducedSets }) ?? PHASES[0]!).id;
  return [...workout.main, ...workout.extra].map(getExercise).map((exercise) => ({
    exercise, sets: setsInPhase(exercise, phase), restSeconds: restOf(exercise),
  }));
}

export interface SetPosition {
  exerciseId: string;
  setIndex: number;
}

/** Every planned set in order. */
export function plannedSets(session: SessionPlan): SetPosition[] {
  return plannedExercises(session).flatMap(({ exercise, sets }) =>
    Array.from({ length: sets }, (_, setIndex) => ({ exerciseId: exercise.id, setIndex })),
  );
}

/**
 * Where to continue after a restart: the set after the last logged one, so skipped
 * exercises do not come back. Undefined when nothing is left.
 */
export function nextOpenSet(session: Session): SetPosition | undefined {
  return plannedSets(session)[lastLoggedIndex(session) + 1];
}

/** The latest logged set in the order of the plan. */
export function lastLoggedSet(session: Session): SetPosition | undefined {
  return plannedSets(session)[lastLoggedIndex(session)];
}

function lastLoggedIndex(session: Session): number {
  return plannedSets(session).findLastIndex(({ exerciseId, setIndex }) =>
    session.sets.some((s) => s.exerciseId === exerciseId && s.setIndex === setIndex),
  );
}

/**
 * Ends a session. A, B and C count from three exercises with a set each; the wrist
 * exercise after A and B does not count towards that. Tests count when all values exist.
 */
export function finishSession(session: Session, now: Date, testDone = false): Session {
  const trained = new Set(
    session.sets
      .map((s) => s.exerciseId)
      .filter((id) => session.kind === 'C' || getExercise(id).role !== 'extra'),
  );
  const counts = session.kind === 'test' ? testDone : trained.size >= MIN_EXERCISES;
  return { ...session, status: counts ? 'completed' : 'aborted', finishedAt: now.toISOString() };
}
