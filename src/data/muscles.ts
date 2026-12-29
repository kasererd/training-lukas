export const MUSCLE_NAMES = {
  chest: 'Brust',
  'front-delts': 'Vordere Schulter',
  'rear-delts': 'Hintere Schulter',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  forearms: 'Unterarme',
  abs: 'Bauch',
  obliques: 'Seitlicher Bauch',
  traps: 'Nacken (Trapez)',
  'upper-back': 'Oberer Rücken',
  lats: 'Breiter Rückenmuskel',
  'lower-back': 'Unterer Rücken',
  glutes: 'Gesäß',
  quads: 'Vorderer Oberschenkel',
  hamstrings: 'Hinterer Oberschenkel',
  adductors: 'Innerer Oberschenkel',
  abductors: 'Äußere Hüfte',
  calves: 'Waden',
} as const;

export type MuscleId = keyof typeof MUSCLE_NAMES;

export type Highlight = 'primary' | 'secondary' | undefined;

export interface MuscleUse {
  primary: readonly MuscleId[];
  secondary: readonly MuscleId[];
}

export function highlightOf(use: MuscleUse, id: MuscleId): Highlight {
  if (use.primary.includes(id)) return 'primary';
  if (use.secondary.includes(id)) return 'secondary';
  return undefined;
}
