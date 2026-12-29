// Known settings with their defaults. Stored values of the wrong type fall back to the default.
import { isExerciseId } from '../data/exercises.ts';
import type { Side } from './sets.ts';
import type { TestResult } from './types.ts';

export type TestValues = Pick<TestResult, 'pullUps' | 'pushUps' | 'squats60s' | 'plankSeconds'>;

export interface AppSettings {
  sound: boolean;
  /** 0 to 1. */
  volume: number;
  vibrate: boolean;
  quietWarmup: boolean;
  weakerSide: Side;
  keepAwake: boolean;
  safetySeen: boolean;
  /** Start of the last training for which "all easier" was already answered. */
  easierAnsweredFor: string;
  /** Offers tones that count slow repetitions. */
  tempoTones: boolean;
  /** exerciseId -> rest in seconds, where it differs from the default. */
  rests: Record<string, number>;
  /** ISO 8601; empty before the first backup. */
  lastBackupAt: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  sound: true,
  volume: 0.6,
  vibrate: false,
  quietWarmup: true,
  weakerSide: 'left',
  keepAwake: true,
  safetySeen: false,
  easierAnsweredFor: '',
  tempoTones: false,
  rests: {},
  lastBackupAt: '',
};

function readRests(stored: unknown): Record<string, number> {
  if (typeof stored !== 'object' || stored === null) return {};
  return Object.fromEntries(
    Object.entries(stored).filter(([id, seconds]) => isExerciseId(id) && typeof seconds === 'number' && seconds >= 0),
  );
}

export function readSettings(stored: Record<string, unknown>): AppSettings {
  const known = Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [
    key, typeof stored[key] === typeof fallback ? stored[key] : fallback,
  ]);
  const settings = Object.fromEntries(known) as AppSettings;
  const { volume, weakerSide, lastBackupAt } = settings;
  // An imported file may contain anything.
  return {
    ...settings,
    volume: volume >= 0 && volume <= 1 ? volume : DEFAULT_SETTINGS.volume,
    weakerSide: weakerSide === 'right' ? 'right' : 'left',
    lastBackupAt: Number.isNaN(Date.parse(lastBackupAt)) ? '' : lastBackupAt,
    rests: readRests(stored.rests),
  };
}

/** Values of a running test; kept in the settings until the test is finished. */
export function readTestDraft(stored: Record<string, unknown>, sessionId: string): Partial<TestValues> {
  const draft = stored.testDraft as { sessionId?: unknown; values?: Partial<TestValues> } | undefined;
  return draft?.sessionId === sessionId && draft.values ? draft.values : {};
}

/** Volume and vibration for countdowns. */
export const cueSettings = ({ sound, volume, vibrate }: AppSettings) => ({ volume: sound ? volume : 0, vibrate });
