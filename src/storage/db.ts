import { type IDBPDatabase, type IDBPTransaction, openDB } from 'idb';
import type { ProgramState, Session, TestResult } from '../logic/types.ts';
import { MIGRATIONS, SCHEMA_VERSION, type TrainingDB } from './migrations.ts';

const NAME = 'training';

export type Settings = Record<string, unknown>;

/** Everything the app stores. */
export interface Snapshot {
  program: ProgramState | undefined;
  sessions: Session[];
  tests: TestResult[];
  settings: Settings;
}

let connection: Promise<IDBPDatabase<TrainingDB>> | undefined;

function open(): Promise<IDBPDatabase<TrainingDB>> {
  connection ??= openDB<TrainingDB>(NAME, SCHEMA_VERSION, {
    async upgrade(db, oldVersion, _newVersion, tx) {
      for (const migrate of MIGRATIONS.slice(oldVersion)) await migrate(db, tx);
    },
    // A newer version in another tab must be able to upgrade.
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close();
      connection = undefined;
    },
    terminated() {
      connection = undefined;
    },
  }).catch((error: unknown) => {
    connection = undefined; // Allow another attempt.
    throw error;
  });
  return connection;
}

/** Asks the browser not to clear the data when storage gets low. */
export async function requestPersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  return (await navigator.storage.persisted()) || navigator.storage.persist();
}

export async function loadAll(): Promise<Snapshot> {
  const tx = (await open()).transaction(['sessions', 'tests', 'state']);
  const [sessions, tests, program, settings] = await Promise.all([
    tx.objectStore('sessions').getAll(),
    tx.objectStore('tests').getAll(),
    tx.objectStore('state').get('program'),
    tx.objectStore('state').get('settings'),
    tx.done,
  ]);
  sessions.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  return {
    sessions, tests, program: program as ProgramState | undefined, settings: (settings ?? {}) as Settings,
  };
}

/** Called after every set, so nothing is lost when the app is closed. */
export async function saveSession(session: Session): Promise<void> {
  await (await open()).put('sessions', session);
}

export async function saveProgram(program: ProgramState): Promise<void> {
  await (await open()).put('state', program, 'program');
}

export async function saveSettings(settings: Settings): Promise<void> {
  await (await open()).put('state', settings, 'settings');
}

type WriteTx = IDBPTransaction<TrainingDB, ('sessions' | 'tests' | 'state')[], 'readwrite'>;

/** All or nothing: any error undoes every step. Invalid records throw before the database would abort by itself. */
async function atomically(write: (tx: WriteTx, run: (step: Promise<unknown>) => void) => void): Promise<void> {
  const tx: WriteTx = (await open()).transaction(['sessions', 'tests', 'state'], 'readwrite');
  const steps: Promise<unknown>[] = [];
  // The first error is rethrown below; the others only follow from the rollback.
  const ignore = () => undefined;
  tx.done.catch(ignore);
  try {
    write(tx, (step) => {
      step.catch(ignore);
      steps.push(step);
    });
    await Promise.all(steps);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // Already aborted by the database.
    }
    throw error;
  }
  await tx.done;
}

async function deleteTests(tx: WriteTx, matches: (test: TestResult) => boolean): Promise<void> {
  for (let cursor = await tx.objectStore('tests').openCursor(); cursor; cursor = await cursor.continue()) {
    if (matches(cursor.value)) await cursor.delete();
  }
}

/** Saving a test of the same session again, or typing in the same test again, replaces it. */
async function putTest(tx: WriteTx, test: TestResult): Promise<void> {
  await deleteTests(tx, (old) =>
    old.sessionId === test.sessionId && (test.sessionId !== null || (old.type === test.type && old.round === test.round)));
  await tx.objectStore('tests').add(test);
}

/** Ended session, program position and test result belong together. */
export function saveFinished(session: Session, program: ProgramState, test?: TestResult): Promise<void> {
  return atomically((tx, run) => {
    run(tx.objectStore('sessions').put(session));
    run(tx.objectStore('state').put(program, 'program'));
    if (test) run(putTest(tx, test));
  });
}

/** Corrected values of a past session; the program position stays as it is. */
export function saveCorrected(session: Session, test?: TestResult): Promise<void> {
  return atomically((tx, run) => {
    run(tx.objectStore('sessions').put(session));
    if (test) run(putTest(tx, test));
  });
}

/** Start test typed in by hand: sets up the program without a session. */
export function saveManualTest(test: TestResult, program: ProgramState): Promise<void> {
  return atomically((tx, run) => {
    run(tx.objectStore('state').put(program, 'program'));
    run(putTest(tx, test));
  });
}

/** Removes a session and the test result that belongs to it. */
export function deleteSession(id: string): Promise<void> {
  return atomically((tx, run) => {
    run(tx.objectStore('sessions').delete(id));
    run(deleteTests(tx, (test) => test.sessionId === id));
  });
}

/** The session to offer "Fortsetzen" for after a restart. */
export function findActive(sessions: readonly Session[]): Session | undefined {
  return sessions.findLast((s) => s.status === 'active');
}

/** Replaces everything, e.g. when a backup is imported. If a step fails, the old data stays. */
export function replaceAll(snapshot: Snapshot): Promise<void> {
  return atomically((tx, run) => {
    const sessions = tx.objectStore('sessions');
    const tests = tx.objectStore('tests');
    const state = tx.objectStore('state');
    for (const store of [sessions, tests, state]) run(store.clear());
    for (const session of snapshot.sessions) run(sessions.put(session));
    for (const test of snapshot.tests) run(tests.add(test));
    if (snapshot.program) run(state.put(snapshot.program, 'program'));
    run(state.put(snapshot.settings, 'settings'));
  });
}
