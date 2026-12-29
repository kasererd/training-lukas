import type { MuscleUse } from './muscles.ts';

export type ExerciseRole = 'pull' | 'push' | 'legs' | 'core';

export interface Exercise {
  id: string;
  name: string;
  role: ExerciseRole;
  sets: number;
  range: { min: number; max: number };
  restSeconds: number;
  muscles: MuscleUse;
  execution: string;
  mistake: string;
  /** Descriptions, index 0 is level 1. */
  levels: readonly string[];
}

// Milestone 1 ships the sample exercise only; the others follow in milestone 2.
export const RING_ROW: Exercise = {
  id: 'ring-row',
  name: 'Rudern an den Ringen',
  role: 'pull',
  sets: 3,
  range: { min: 8, max: 12 },
  restSeconds: 90,
  muscles: {
    primary: ['lats', 'upper-back'],
    secondary: ['rear-delts', 'biceps', 'forearms'],
  },
  execution:
    'Ringe schulterbreit, Handflächen zueinander. Körper gerade wie ein Brett, Schulterblätter zuerst zusammenziehen, dann Ringe zu den Rippen. Langsam ablassen.',
  mistake: 'Hüfte hängt durch, Schultern wandern zu den Ohren.',
  levels: [
    'Körper etwa 45° geneigt',
    'Etwa 30° zum Boden, Knie gebeugt',
    'Fast waagrecht, Beine gestreckt',
    'Füße auf der Box (30 cm)',
    'Füße auf der Box (30 cm), oben 3 s halten',
  ],
};
