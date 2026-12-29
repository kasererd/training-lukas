import type { DBSchema, IDBPDatabase, IDBPTransaction, StoreNames } from 'idb';
import type { ProgramState, Session, TestResult } from '../logic/types.ts';

export interface TrainingDB extends DBSchema {
  sessions: { key: string; value: Session };
  tests: { key: number; value: TestResult };
  /** Single records under a fixed key. */
  state: { key: 'program' | 'settings'; value: ProgramState | Record<string, unknown> };
}

type Upgrade = (
  db: IDBPDatabase<TrainingDB>,
  tx: IDBPTransaction<TrainingDB, StoreNames<TrainingDB>[], 'versionchange'>,
) => void | Promise<void>;

/**
 * Numbered steps: index 0 leads to version 1. Never change a published step,
 * only append new ones, so existing data on the phone is kept.
 */
export const MIGRATIONS: readonly Upgrade[] = [
  (db) => {
    db.createObjectStore('sessions', { keyPath: 'id' });
    db.createObjectStore('tests', { autoIncrement: true });
    db.createObjectStore('state');
  },
];

export const SCHEMA_VERSION = MIGRATIONS.length;
