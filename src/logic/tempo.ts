// Quiet tones that count the tempo of a set.
import type { Tempo } from '../data/exercises.ts';
import type { Cue } from './timer.ts';

/** Time to get into position after the tap. */
export const TEMPO_LEAD_SECONDS = 5;
/** Pushing up and a short stop at the top. */
const UP_SECONDS = 2;

export const repSeconds = ({ down, hold }: Tempo) => down + hold + UP_SECONDS;

/** One soft tone per second on the way down and while holding, a higher one for the way up. */
export function tempoCues(tempo: Tempo, reps: number, now: number): Cue[] {
  const still = tempo.down + tempo.hold;
  return Array.from({ length: reps }, (_, rep) => {
    const start = now + (TEMPO_LEAD_SECONDS + rep * repSeconds(tempo)) * 1000;
    const beats = Array.from({ length: still }, (_, second): Cue => ({ at: start + second * 1000, kind: 'beat' }));
    return [...beats, { at: start + still * 1000, kind: 'up' } satisfies Cue];
  }).flat();
}
