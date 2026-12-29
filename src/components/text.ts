// German wording shared by several screens.
import { type Exercise, type Range, levelOf } from '../data/exercises.ts';
import { LAST_SESSION, WORKOUTS, WORKOUT_C } from '../data/program.ts';
import type { ProgramState, Session } from '../logic/types.ts';

export const ROLE_NAMES = { pull: 'Pull', push: 'Push', legs: 'Beine', core: 'Rumpf', extra: 'Zusatz' } as const;

export const rangeText = ({ min, max }: Range) => (min === max ? String(min) : `${min}–${max}`);

/** "Wiederholungen je Seite", "Sekunden". */
export function unitText(exercise: Exercise, level: number): string {
  const unit = exercise.unit === 'reps' ? 'Wiederholungen' : 'Sekunden';
  return levelOf(exercise, level).perSide ? `${unit} je Seite` : unit;
}

export function sessionTitle({ kind, mode, sessionNumber }: Pick<Session, 'kind' | 'mode' | 'sessionNumber'>): string {
  if (kind === 'C') return `C: ${WORKOUT_C.name}`;
  if (kind === 'test') return sessionNumber === null ? 'Starttest' : 'Abschlusstest';
  return `${kind}: ${WORKOUTS[kind].name}${mode === 'short' ? ', Kurzversion' : ''}`;
}

export const sessionCount = (sessionNumber: number | null) =>
  sessionNumber === null ? undefined : `Einheit ${sessionNumber} von ${LAST_SESSION}`;

export function levelText(exercise: Exercise, program: ProgramState): string {
  const level = program.levels[exercise.id] ?? 1;
  const { text, loadKg } = levelOf(exercise, level);
  const load = loadKg === undefined ? '' : ` (${formatKg(program.extraLoadKg[exercise.id] ?? loadKg)})`;
  return exercise.levels.length === 1 ? text : `Stufe ${level}: ${text}${load}`;
}

export const formatDate = (date: Date) => date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const formatKg = (kg: number) => `${String(kg).replace('.', ',')} kg`;
