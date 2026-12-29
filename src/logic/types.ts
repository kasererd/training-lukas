export type SessionKind = 'A' | 'B' | 'C' | 'test';
export type SessionMode = 'full' | 'short';
export type SessionStatus = 'active' | 'completed' | 'aborted';
export type Reserve = 0 | 1 | 2 | 3;

export interface ProgramState {
  /** Starts at 1. */
  round: number;
  /** 1..18; stays at 18 until a new round is started. */
  nextSession: number;
  /** exerciseId -> level, 1-based. */
  levels: Record<string, number>;
  /** exerciseId -> backpack weight. */
  extraLoadKg: Record<string, number>;
}

export interface SetLog {
  exerciseId: string;
  level: number;
  /** 0-based. */
  setIndex: number;
  reps?: number;
  repsLeft?: number;
  repsRight?: number;
  seconds?: number;
  secondsLeft?: number;
  secondsRight?: number;
  extraLoadKg?: number;
  bandLayers?: 1 | 2;
  /** ISO 8601. */
  completedAt: string;
}

export interface Session {
  /** UUID. */
  id: string;
  round: number;
  /** null = start test or session C. */
  sessionNumber: number | null;
  kind: SessionKind;
  mode: SessionMode;
  status: SessionStatus;
  /** Sets of phase 1 after a break of 10 days or more. */
  reducedSets: boolean;
  startedAt: string;
  finishedAt?: string;
  sets: SetLog[];
  /** 3 = three or more. */
  reserve: Record<string, Reserve>;
  note?: string;
}

export interface TestResult {
  /** null = entered manually. */
  sessionId: string | null;
  type: 'start' | 'final';
  round: number;
  date: string;
  pullUps: number;
  pushUps: number;
  squats60s: number;
  plankSeconds: number;
}
