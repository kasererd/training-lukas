// Backup file format and its strict check. Reading a file never touches stored data.
import { EXERCISES, getExercise, isExerciseId } from '../data/exercises.ts';
import { LAST_SESSION } from '../data/program.ts';
import { kindOf } from '../logic/program-engine.ts';
import { VALUE_FIELDS, valueFields } from '../logic/sets.ts';
import type { ProgramState, Session, SetLog, TestResult } from '../logic/types.ts';
import type { Settings, Snapshot } from './db.ts';
import { SCHEMA_VERSION } from './migrations.ts';

export interface Backup {
  schemaVersion: number;
  exportedAt: string;
  program: ProgramState;
  sessions: Session[];
  tests: TestResult[];
  settings: Settings;
}

export type BackupError = 'damaged' | 'unknown-version';
export type BackupResult = { ok: true; backup: Backup } | { ok: false; error: BackupError };

export function createBackup(snapshot: Snapshot, now: Date): Backup {
  if (!snapshot.program) throw new Error('Nothing to back up yet');
  const { program, sessions, tests, settings } = snapshot;
  const backup = { schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), program, sessions, tests, settings };
  // A file that could not be read back would be worse than an error now.
  if (!parseBackup(JSON.stringify(backup)).ok) throw new Error('The backup could not be read back');
  return backup;
}

export function backupFileName(now: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `workout-backup-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

type Check = (value: unknown) => boolean;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isInt = (min: number, max = Number.MAX_SAFE_INTEGER): Check => (v) =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isAmount: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isText: Check = (v) => typeof v === 'string';
const isBoolean: Check = (v) => typeof v === 'boolean';
const isDate: Check = (v) =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v));
const oneOf = (...allowed: unknown[]): Check => (v) => allowed.includes(v);
const optional = (check: Check): Check => (v) => v === undefined || check(v);
const orNull = (check: Check): Check => (v) => v === null || check(v);
const listOf = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const isKnownExercise: Check = (v) => typeof v === 'string' && isExerciseId(v);
const byExercise = (check: (value: unknown, id: string) => boolean): Check => (v) =>
  isRecord(v) && Object.entries(v).every(([id, value]) => isExerciseId(id) && check(value, id));
const isLevel = (value: unknown, exerciseId: string) => isInt(1, getExercise(exerciseId).levels.length)(value);

/** Unknown fields are rejected too: they would mean a file this version does not understand. */
const shape = (fields: Record<string, Check>): Check => (v) =>
  isRecord(v) &&
  Object.keys(v).every((key) => Object.hasOwn(fields, key)) &&
  Object.entries(fields).every(([key, check]) => check(v[key]));

const isProgram = shape({
  round: isInt(1),
  nextSession: isInt(1, LAST_SESSION),
  levels: (v) => byExercise(isLevel)(v) && EXERCISES.every(({ id }) => Object.hasOwn(v as object, id)),
  extraLoadKg: byExercise(isAmount),
} satisfies Record<keyof ProgramState, Check>);

const hasSetShape = shape({
  exerciseId: isKnownExercise,
  level: isInt(1),
  setIndex: isInt(0),
  reps: optional(isInt(0)),
  repsLeft: optional(isInt(0)),
  repsRight: optional(isInt(0)),
  seconds: optional(isAmount),
  secondsLeft: optional(isAmount),
  secondsRight: optional(isAmount),
  extraLoadKg: optional(isAmount),
  bandLayers: optional(oneOf(1, 2)),
  completedAt: isDate,
} satisfies Record<keyof SetLog, Check>);

/** Exactly the value fields that belong to the exercise on this level. */
function hasMatchingValues(set: SetLog): boolean {
  const expected = valueFields(set.exerciseId, set.level);
  return VALUE_FIELDS.every((field) => (set[field] !== undefined) === expected.includes(field));
}

const isSet: Check = (v) => {
  if (!hasSetShape(v)) return false;
  const set = v as SetLog;
  return isLevel(set.level, set.exerciseId) && hasMatchingValues(set);
};

const hasSessionShape = shape({
  id: isText,
  round: isInt(1),
  sessionNumber: orNull(isInt(1, LAST_SESSION)),
  kind: oneOf('A', 'B', 'C', 'test'),
  mode: oneOf('full', 'short'),
  status: oneOf('active', 'completed', 'aborted'),
  reducedSets: isBoolean,
  startedAt: isDate,
  finishedAt: optional(isDate),
  sets: listOf(isSet),
  reserve: byExercise(oneOf(0, 1, 2, 3)),
  note: optional(isText),
} satisfies Record<keyof Session, Check>);

const isSession: Check = (v) => {
  if (!hasSessionShape(v)) return false;
  const { kind, mode, sessionNumber, sets } = v as Session;
  // Only C and the start test have no number.
  const numberFits = sessionNumber === null ? kind === 'C' || kind === 'test' : kindOf(sessionNumber) === kind;
  const modeFits = mode === 'full' || kind === 'A' || kind === 'B';
  const uniqueSets = new Set(sets.map((s) => `${s.exerciseId}#${s.setIndex}`)).size === sets.length;
  return numberFits && modeFits && uniqueSets;
};

const isTest = shape({
  sessionId: orNull(isText),
  type: oneOf('start', 'final'),
  round: isInt(1),
  date: isDate,
  pullUps: isInt(0),
  pushUps: isInt(0),
  squats60s: isInt(0),
  plankSeconds: isAmount,
} satisfies Record<keyof TestResult, Check>);

const isBackup = shape({
  schemaVersion: isInt(1),
  exportedAt: isDate,
  program: isProgram,
  sessions: listOf(isSession),
  tests: listOf(isTest),
  settings: isRecord,
} satisfies Record<keyof Backup, Check>);

export function parseBackup(text: string): BackupResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'damaged' };
  }
  if (!isRecord(data) || !isInt(1)(data.schemaVersion)) return { ok: false, error: 'damaged' };
  // Only version 1 exists so far. A later version has to convert older files here.
  if (data.schemaVersion !== SCHEMA_VERSION) return { ok: false, error: 'unknown-version' };
  if (!isBackup(data)) return { ok: false, error: 'damaged' };
  const backup = data as unknown as Backup;
  const ids = new Set(backup.sessions.map((s) => s.id));
  if (ids.size !== backup.sessions.length) return { ok: false, error: 'damaged' };
  return { ok: true, backup };
}
