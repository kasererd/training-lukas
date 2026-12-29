import { FRONT_FOOT_STANCE, TRIPOD_STANCE } from './exercises.ts';

export interface WarmupStation {
  id: string;
  name: string;
  hint?: string;
  stance?: string;
  /** Shown instead when the quiet variant is on. */
  quiet?: { id: string; name: string; hint: string };
}

export const STATION_SECONDS = 45;
export const CHANGE_SECONDS = 5;
/** Time to get into position before an exercise on time. */
export const LEAD_SECONDS = 10;

const JACKS_STANCE = 'Leise auf dem ganzen Fuß aufsetzen, nicht auf der Außenkante.';

export const JUMPING_JACKS: WarmupStation = {
  id: 'jumping-jacks',
  name: 'Hampelmänner',
  stance: JACKS_STANCE,
  quiet: { id: 'step-jacks', name: 'Hampelmänner, leise', hint: 'Seitlich tippen statt springen.' },
};

export const WARMUP: readonly WarmupStation[] = [
  JUMPING_JACKS,
  {
    id: 'arm-circles', name: 'Armkreisen', hint: 'Halbe Zeit vorwärts, halbe Zeit rückwärts.',
    stance: `Hüftbreit. ${TRIPOD_STANCE}`,
  },
  { id: 'cat-cow', name: 'Katze-Kuh', hint: 'Langsam, im Atemrhythmus.' },
  {
    id: 'air-squat', name: 'Kniebeugen',
    hint: 'Langsam, so tief wie angenehm. Ferse, Großzehen- und Kleinzehenballen bleiben am Boden.',
    stance: 'Schulterbreit, Fußspitzen leicht nach außen. Großzehenballen und Ferse bleiben unten.',
  },
  {
    id: 'lunge-twist', name: 'Ausfallschritt mit Drehung',
    hint: 'Langsam, Seiten abwechseln. Ganzer vorderer Fuß bleibt am Boden. Wackelt es: ohne Drehung.',
    stance: FRONT_FOOT_STANCE,
  },
  {
    ...JUMPING_JACKS,
    hint: 'Etwas schneller als Station 1.',
    quiet: { id: 'step-jacks', name: 'Hampelmänner, leise', hint: 'Seitlich tippen statt springen, etwas schneller als Station 1.' },
  },
];
