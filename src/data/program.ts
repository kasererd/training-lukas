export const LAST_SESSION = 18;
/** A new round after the final test starts here. */
export const NEW_ROUND_SESSION = 4;

export type PhaseId = 1 | 2 | 3 | 4;

export interface Phase {
  id: PhaseId;
  name: string;
  from: number;
  to: number;
  /** Repetitions that should still be possible in the last set. */
  reserve: string;
}

export const PHASES: readonly Phase[] = [
  { id: 1, name: 'Einstieg', from: 1, to: 3, reserve: '3 oder mehr' },
  { id: 2, name: 'Aufbau', from: 4, to: 9, reserve: '2–3' },
  { id: 3, name: 'Steigerung', from: 10, to: 15, reserve: '1–2' },
  { id: 4, name: 'Entlastung', from: 16, to: 17, reserve: '3 oder mehr' },
];

interface Workout {
  name: string;
  main: readonly string[];
  /** Done after the main exercises, full version only. */
  extra: readonly string[];
  short: readonly string[];
}

export const WORKOUTS: Record<'A' | 'B', Workout> = {
  A: {
    name: 'Pull-Schwerpunkt',
    main: ['ring-pull-up', 'feet-elevated-push-up', 'ring-row', 'hip-bridge', 'face-pull', 'prone-back-extension'],
    extra: ['wrist-extension'],
    short: ['ring-pull-up', 'feet-elevated-push-up', 'hip-bridge'],
  },
  B: {
    name: 'Push-Schwerpunkt',
    main: ['pike-push-up', 'ring-row-underhand', 'slow-push-up', 'bulgarian-split-squat', 'side-plank', 'plank'],
    extra: ['forearm-rotation'],
    short: ['pike-push-up', 'ring-row-underhand', 'bulgarian-split-squat'],
  },
};

/** Fourth day of the week, outside the 18 sessions. */
export const WORKOUT_C = {
  name: 'Füße und Handgelenke',
  exercises: [
    'wrist-extension', 'forearm-rotation', 'forefoot-dome', 'toe-spread', 'band-eversion', 'single-leg-stand', 'calf-stretch',
  ],
} as const;

export const SHORT_SETS = 2;
export const SHORT_REST_SECONDS = 45;
export const SHORT_WARMUP_SECONDS = 60;

export const TEST_REST_SECONDS = 180;
export const TEST_STEPS = [
  { key: 'pullUps', name: 'Klimmzüge am Stück', hint: 'Frei hängend, ohne Fußhilfe. 0 ist ein gültiges Ergebnis.' },
  { key: 'pushUps', name: 'Liegestütze am Stück', hint: 'Abbrechen, sobald die Technik nachlässt.' },
  { key: 'squats60s', name: 'Kniebeugen in 60 s', hint: 'Abbrechen, sobald die Technik nachlässt.' },
  { key: 'plankSeconds', name: 'Unterarmstütz in Sekunden', hint: 'Abbrechen, sobald die Technik nachlässt.' },
] as const;

/** Weekly goal: three sessions of A/B and one C. */
export const WEEKLY_MAIN_GOAL = 3;
export const WEEKLY_C_GOAL = 1;
