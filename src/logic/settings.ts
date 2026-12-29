// Known settings with their defaults. Stored values of the wrong type fall back to the default.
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
};

export function readSettings(stored: Record<string, unknown>): AppSettings {
  const known = Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [
    key, typeof stored[key] === typeof fallback ? stored[key] : fallback,
  ]);
  return Object.fromEntries(known) as AppSettings;
}

/** Values of a running test; kept in the settings until the test is finished. */
export function readTestDraft(stored: Record<string, unknown>, sessionId: string): Partial<TestValues> {
  const draft = stored.testDraft as { sessionId?: unknown; values?: Partial<TestValues> } | undefined;
  return draft?.sessionId === sessionId && draft.values ? draft.values : {};
}

/** Volume and vibration for countdowns. */
export const cueSettings = ({ sound, volume, vibrate }: AppSettings) => ({ volume: sound ? volume : 0, vibrate });
