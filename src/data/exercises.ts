import type { MuscleUse } from './muscles.ts';

/** "extra" exercises (wrists, feet) are not part of the pull/push/legs/core set totals. */
export type ExerciseRole = 'pull' | 'push' | 'legs' | 'core' | 'extra';

export interface Range {
  min: number;
  max: number;
}

/** Seconds of one repetition; the way up is brisk. */
export interface Tempo {
  down: number;
  /** Stop at the bottom. */
  hold: number;
}

export interface Level {
  text: string;
  /** Replaces the range of the exercise. */
  range?: Range;
  /** Replaces the setting of the exercise. */
  perSide?: boolean;
  /** Backpack weight to begin this level with. */
  loadKg?: number;
  /** Replaces the wrist advice of the exercise. */
  wrist?: string;
  /** What has to be set up; replaces the setup of the exercise. */
  setup?: readonly string[];
  /** Logged with every set. */
  bandLayers?: 1 | 2;
  /** Can be counted with quiet tones. */
  tempo?: Tempo;
}

export interface Exercise {
  id: string;
  name: string;
  role: ExerciseRole;
  unit: 'reps' | 'seconds';
  /** Left and right are trained and logged separately. */
  perSide: boolean;
  /** Sets at full volume. */
  sets: number;
  range: Range;
  restSeconds: number;
  muscles: MuscleUse;
  /** What has to be set up, for the preview and the rest before the exercise. */
  setup: readonly string[];
  preparation?: string;
  execution: string;
  mistake: string;
  /** How the feet should stand. */
  stance?: string;
  /** How to hold the wrists. */
  wrist?: string;
  /** Shown together with the suggestion of a harder level. */
  harderHint?: string;
  /** Index 0 is level 1. */
  levels: readonly Level[];
  /** False: no level suggestions and no records (stretching). */
  progression: boolean;
}

/** Basic foot position for everything done standing. */
export const TRIPOD_STANCE =
  'Ferse, Großzehenballen und Kleinzehenballen tragen gleich viel. Zehen lang und locker, nicht krallen. Knie zeigt über die zweite Zehe.';
/** Shown with every exercise that loads wrists or forearms. */
export const WRIST_WARNING =
  'Schmerz am äußeren Ellbogen oder Kribbeln in den Fingern: Übung abbrechen, bei Wiederkehr ärztlich abklären.';

const RING_WRIST = 'Handgelenk gerade halten, nicht abknicken. Nur so fest greifen wie nötig.';
const FLOOR_WRIST =
  'Druck auf die ganze Hand verteilen, Finger spreizen. Drückt es im Handgelenk, auf den Fäusten stützen.';
const ROW_STANCE =
  'Fersen hüftbreit, Füße gerade, nicht nach außen kippen. Mit gebeugten Knien: ganzer Fuß am Boden.';
export const FRONT_FOOT_STANCE = `Vorderer Fuß: ${TRIPOD_STANCE} Kippt er nach außen, Großzehenballen bewusst in den Boden drücken.`;

const BOX_30 = 'Box 30 cm';
const BOX_40 = 'Box 40 cm';
const BOX_50 = 'Box 50 cm';
const BACKPACK = 'Rucksack';
const MAT = 'Matte';
const BAND = 'Band';
const ROW_RINGS = 'Ringe passend zur Körperneigung';

const ROW_LEVELS: readonly Level[] = [
  { text: 'Körper etwa 45° geneigt' },
  { text: 'Etwa 30° zum Boden, Knie gebeugt' },
  { text: 'Fast waagrecht, Beine gestreckt' },
  { text: 'Füße auf der Box (30 cm)', setup: [ROW_RINGS, BOX_30] },
  { text: 'Füße auf der Box (30 cm), oben 3 s halten', setup: [ROW_RINGS, BOX_30] },
];
const BAND_LEVELS: readonly Level[] = [
  { text: 'Band einfach, locker', bandLayers: 1 },
  { text: 'Band einfach, kürzer gefasst', bandLayers: 1 },
  { text: 'Band doppelt', bandLayers: 2 },
];

const RING_PULL_UP: Exercise = {
  id: 'ring-pull-up',
  name: 'Klimmzug an den Ringen',
  role: 'pull', unit: 'reps', perSide: false,
  sets: 3, range: { min: 6, max: 10 }, restSeconds: 90,
  muscles: { primary: ['lats', 'biceps'], secondary: ['upper-back', 'forearms', 'abs'] },
  setup: ['Ringe'],
  execution:
    'Schulterblätter nach unten ziehen, dann Ellbogen Richtung Rippen. Langsam ganz ablassen. Bei Fußhilfe nur so viel mitdrücken wie nötig.',
  mistake: 'Schwung holen, unten in die Schultern fallen.',
  stance: 'Bei Fußhilfe über den ganzen Fuß drücken, nicht über die Außenkante.',
  wrist: RING_WRIST,
  levels: [
    { text: 'Ringe tief, beide Füße am Boden helfen', setup: ['Ringe tief'] },
    { text: 'Füße vorne auf der Box (30 cm)', setup: ['Ringe', BOX_30] },
    { text: 'Nur ein Fuß hilft, Seite pro Satz wechseln' },
    { text: 'Mit Fußhilfe hoch, frei in 5 s ablassen', range: { min: 3, max: 5 } },
    { text: 'Frei', range: { min: 3, max: 8 }, setup: ['Ringe hoch, frei hängend'] },
    {
      text: 'Frei mit Rucksack ab 2,5 kg', range: { min: 3, max: 8 }, loadKg: 2.5,
      setup: ['Ringe hoch, frei hängend', BACKPACK],
    },
  ],
  progression: true,
};

const FEET_ELEVATED_PUSH_UP: Exercise = {
  id: 'feet-elevated-push-up',
  name: 'Liegestütze',
  role: 'push', unit: 'reps', perSide: false,
  sets: 3, range: { min: 8, max: 12 }, restSeconds: 90,
  muscles: { primary: ['chest', 'triceps'], secondary: ['front-delts', 'abs'] },
  setup: [],
  execution:
    'Hände etwas breiter als die Schultern, Ellbogen schräg nach hinten, Körper in einer Linie. Brust bis knapp über den Boden.',
  mistake: 'Hohlkreuz, Kopf voraus.',
  wrist: FLOOR_WRIST,
  levels: [
    { text: 'Hände auf der Box (40 cm)', setup: [BOX_40] },
    { text: 'Am Boden' },
    { text: 'Füße auf 30 cm', setup: [BOX_30] },
    { text: 'Füße auf 40 cm', setup: [BOX_40] },
    { text: 'Füße auf 50 cm', setup: [BOX_50] },
    { text: 'Füße auf 50 cm mit Rucksack ab 5 kg', loadKg: 5, setup: [BOX_50, BACKPACK] },
  ],
  progression: true,
};

export const RING_ROW: Exercise = {
  id: 'ring-row',
  name: 'Rudern an den Ringen',
  role: 'pull', unit: 'reps', perSide: false,
  sets: 3, range: { min: 8, max: 12 }, restSeconds: 90,
  muscles: { primary: ['lats', 'upper-back'], secondary: ['rear-delts', 'biceps', 'forearms'] },
  setup: [ROW_RINGS],
  execution:
    'Ringe schulterbreit, Handflächen zueinander. Körper gerade wie ein Brett, Schulterblätter zuerst zusammenziehen, dann Ringe zu den Rippen. Langsam ablassen.',
  mistake: 'Hüfte hängt durch, Schultern wandern zu den Ohren.',
  stance: ROW_STANCE,
  wrist: RING_WRIST,
  levels: ROW_LEVELS,
  progression: true,
};

const HIP_BRIDGE: Exercise = {
  id: 'hip-bridge',
  name: 'Hüftbrücke',
  role: 'legs', unit: 'reps', perSide: true,
  sets: 3, range: { min: 8, max: 12 }, restSeconds: 75,
  muscles: { primary: ['glutes', 'hamstrings'], secondary: ['lower-back', 'abs'] },
  setup: [MAT],
  execution:
    'Rückenlage, die ganze Ferse drückt (nicht die Außenkante), Hüfte bis zur geraden Linie heben, 1 s halten.',
  mistake: 'Hohlkreuz statt Hüftstreckung.',
  stance: 'Ferse mittig belasten, Fuß gerade nach vorne.',
  levels: [
    { text: 'Beidbeinig, Füße auf der Box (30 cm)', range: { min: 12, max: 15 }, perSide: false, setup: [MAT, BOX_30] },
    { text: 'Einbeinig, Fuß am Boden' },
    { text: 'Einbeinig, Fuß auf 30 cm', setup: [MAT, BOX_30] },
    { text: 'Einbeinig, Fuß auf 40 cm', setup: [MAT, BOX_40] },
    { text: 'Einbeinig, Fuß auf 40 cm, oben 3 s halten', setup: [MAT, BOX_40] },
  ],
  progression: true,
};

const FACE_PULL: Exercise = {
  id: 'face-pull',
  name: 'Face Pull mit Band',
  role: 'pull', unit: 'reps', perSide: false,
  sets: 3, range: { min: 15, max: 20 }, restSeconds: 60,
  muscles: { primary: ['rear-delts', 'upper-back'], secondary: ['traps'] },
  setup: ['Ringe auf Gesichtshöhe', BAND],
  preparation:
    'Beide Ringe auf Gesichtshöhe stellen, Band durch beide Ringe führen, je ein Ende pro Hand. Zurückgehen, bis Zug da ist.',
  execution:
    'Hände neben die Ohren ziehen, Ellbogen hoch, Daumen zeigen nach hinten. 1 s halten, langsam zurück.',
  mistake: 'Ausholen aus dem Rücken.',
  stance: `Hüftbreit. ${TRIPOD_STANCE}`,
  wrist: RING_WRIST,
  levels: [
    { text: 'Band einfach', bandLayers: 1 },
    { text: 'Band einfach, Griff 30 cm kürzer', bandLayers: 1 },
    { text: 'Band doppelt genommen', bandLayers: 2 },
    {
      text: 'An den Ringen mit Körpergewicht, fast aufrecht', range: { min: 8, max: 12 },
      setup: ['Ringe auf Gesichtshöhe'],
    },
  ],
  progression: true,
};

const PRONE_BACK_EXTENSION: Exercise = {
  id: 'prone-back-extension',
  name: 'Rückenstrecker in Bauchlage',
  role: 'core', unit: 'reps', perSide: false,
  sets: 2, range: { min: 10, max: 15 }, restSeconds: 60,
  muscles: { primary: ['lower-back'], secondary: ['glutes', 'upper-back', 'hamstrings'] },
  setup: [MAT],
  execution:
    'Bauchlage auf der Matte, Blick zum Boden. Brust wenige Zentimeter abheben, 2 s halten, langsam senken.',
  mistake: 'Kopf in den Nacken, mit Schwung hochreißen.',
  levels: [
    { text: 'Arme neben dem Körper' },
    { text: 'Arme in W-Haltung' },
    { text: 'Arme schräg nach vorne gestreckt (Y)' },
    { text: 'Arme schräg nach vorne gestreckt (Y), Beine heben mit ab' },
    { text: 'Arme schräg nach vorne gestreckt (Y), Beine heben mit ab, 4 s halten' },
  ],
  progression: true,
};

const PIKE_PUSH_UP: Exercise = {
  id: 'pike-push-up',
  name: 'Pike-Liegestütz',
  role: 'push', unit: 'reps', perSide: false,
  sets: 3, range: { min: 6, max: 10 }, restSeconds: 90,
  muscles: { primary: ['front-delts', 'triceps'], secondary: ['traps', 'chest'] },
  setup: [],
  execution:
    'Hüfte hoch, Körper bildet ein umgedrehtes V. Kopf schräg nach vorne zwischen die Hände senken, dann hochdrücken.',
  mistake: 'Hüfte sinkt ab und es wird ein normaler Liegestütz.',
  wrist: FLOOR_WRIST,
  levels: [
    { text: 'Füße am Boden' },
    { text: 'Füße auf 30 cm', setup: [BOX_30] },
    { text: 'Füße auf 40 cm', setup: [BOX_40] },
    { text: 'Füße auf 50 cm', setup: [BOX_50] },
  ],
  progression: true,
};

const RING_ROW_UNDERHAND: Exercise = {
  id: 'ring-row-underhand',
  name: 'Rudern im Untergriff',
  role: 'pull', unit: 'reps', perSide: false,
  sets: 3, range: { min: 8, max: 12 }, restSeconds: 90,
  muscles: { primary: ['lats', 'biceps'], secondary: ['upper-back', 'rear-delts', 'forearms'] },
  setup: [ROW_RINGS],
  execution: 'Handflächen zeigen zum Gesicht, Ellbogen eng am Körper, Ringe zum unteren Rippenbogen.',
  mistake: 'Nur mit den Armen ziehen.',
  stance: ROW_STANCE,
  wrist: RING_WRIST,
  levels: ROW_LEVELS,
  progression: true,
};

const SLOW: Tempo = { down: 3, hold: 0 };
const SLOW_PUSH_UP: Exercise = {
  id: 'slow-push-up',
  name: 'Liegestütze, langsam ablassen',
  role: 'push', unit: 'reps', perSide: false,
  sets: 3, range: { min: 8, max: 12 }, restSeconds: 90,
  muscles: { primary: ['chest', 'triceps'], secondary: ['front-delts', 'abs'] },
  setup: [],
  execution: '3 s absenken, zügig hoch.',
  mistake: 'Das letzte Stück fallen lassen.',
  wrist: FLOOR_WRIST,
  levels: [
    { text: 'Am Boden, 3 s ab', tempo: SLOW },
    { text: 'Am Boden, 3 s ab und 1 s unten halten', tempo: { down: 3, hold: 1 } },
    { text: 'An den Ringen auf Hüfthöhe, 3 s ab', wrist: RING_WRIST, setup: ['Ringe auf Hüfthöhe'], tempo: SLOW },
    { text: 'An den Ringen knapp über dem Boden, 3 s ab', wrist: RING_WRIST, setup: ['Ringe knapp über dem Boden'], tempo: SLOW },
  ],
  progression: true,
};

const BULGARIAN_SPLIT_SQUAT: Exercise = {
  id: 'bulgarian-split-squat',
  name: 'Bulgarische Kniebeuge',
  role: 'legs', unit: 'reps', perSide: true,
  sets: 3, range: { min: 8, max: 12 }, restSeconds: 90,
  muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'adductors'] },
  setup: [],
  execution:
    'Großer Schritt, hinterer Fußrist auf der Box. Senkrecht absenken, vorderes Knie folgt der Fußspitze, ganzer vorderer Fuß bleibt am Boden. An Wand oder Ring festhalten, bis der Stand sicher ist.',
  mistake: 'Stand zu eng, Knie kippt nach innen.',
  stance: FRONT_FOOT_STANCE,
  harderHint: 'Nur annehmen, wenn der vordere Fuß auf beiden Seiten ruhig steht.',
  levels: [
    { text: 'Beide Füße am Boden' },
    { text: 'Hinterer Fuß auf 30 cm', setup: [BOX_30] },
    { text: 'Hinterer Fuß auf 40 cm', setup: [BOX_40] },
    { text: 'Hinterer Fuß auf 40 cm mit Rucksack 5 kg', loadKg: 5, setup: [BOX_40, BACKPACK] },
    { text: 'Hinterer Fuß auf 40 cm mit Rucksack ab 10 kg', loadKg: 10, setup: [BOX_40, BACKPACK] },
  ],
  progression: true,
};

const SIDE_PLANK: Exercise = {
  id: 'side-plank',
  name: 'Seitstütz',
  role: 'core', unit: 'seconds', perSide: true,
  sets: 2, range: { min: 25, max: 40 }, restSeconds: 45,
  muscles: { primary: ['obliques'], secondary: ['abductors', 'glutes', 'abs'] },
  setup: [MAT],
  execution: 'Ellbogen unter der Schulter, Hüfte hoch, gerade Linie von Kopf bis Fuß. Ruhig weiteratmen.',
  mistake: 'Hüfte sinkt ab, Oberkörper dreht nach vorne.',
  levels: [
    { text: 'Auf den Knien' }, { text: 'Gestreckte Beine' }, { text: 'Oberes Bein abgehoben' },
    { text: 'Füße auf der Box (30 cm)', setup: [MAT, BOX_30] },
  ],
  progression: true,
};

const PLANK: Exercise = {
  id: 'plank',
  name: 'Unterarmstütz',
  role: 'core', unit: 'seconds', perSide: false,
  sets: 2, range: { min: 40, max: 60 }, restSeconds: 45,
  muscles: { primary: ['abs'], secondary: ['obliques', 'glutes', 'front-delts'] },
  setup: [MAT],
  execution: 'Ellbogen unter den Schultern, Gesäß anspannen, Becken leicht einrollen, Blick zum Boden.',
  mistake: 'Hüfte hängt durch.',
  levels: [
    { text: 'Normal' }, { text: 'Füße auf der Box (30 cm)', setup: [MAT, BOX_30] }, { text: 'Beine abwechselnd kurz abheben' }, { text: 'Ellbogen eine Handbreit weiter vorne' },
  ],
  progression: true,
};

const WRIST_EXTENSION: Exercise = {
  id: 'wrist-extension',
  name: 'Handrücken heben, langsam senken',
  role: 'extra', unit: 'reps', perSide: true,
  sets: 2, range: { min: 12, max: 15 }, restSeconds: 45,
  muscles: { primary: ['forearms'], secondary: [] },
  setup: [BAND],
  preparation:
    'Sitzen, Unterarm liegt auf dem Oberschenkel, Hand ragt über das Knie, Handfläche nach unten. Band unter dem Fuß, Ende in der Hand.',
  execution: 'Handrücken heben, die andere Hand hilft mit. Ohne Hilfe in 3 bis 4 s senken. Locker greifen.',
  mistake: 'Unterarm hebt ab, Band wird verkrampft festgehalten.',
  levels: BAND_LEVELS,
  progression: true,
};

const FOREARM_ROTATION: Exercise = {
  id: 'forearm-rotation',
  name: 'Unterarm drehen mit Band',
  role: 'extra', unit: 'reps', perSide: true,
  sets: 2, range: { min: 12, max: 15 }, restSeconds: 45,
  muscles: { primary: ['forearms'], secondary: ['biceps'] },
  setup: [BAND],
  preparation:
    'Sitzen, Ellbogen 90° am Körper, Unterarm auf dem Oberschenkel. Band einmal um die Hand gewickelt, anderes Ende unter dem Fuß.',
  execution: 'Handfläche langsam nach oben und wieder nach unten drehen, Handgelenk bleibt gerade.',
  mistake: 'Die Schulter dreht mit.',
  levels: BAND_LEVELS,
  progression: true,
};

const FOREFOOT_DOME: Exercise = {
  id: 'forefoot-dome',
  name: 'Vorfuß wölben',
  role: 'extra', unit: 'reps', perSide: true,
  sets: 2, range: { min: 8, max: 12 }, restSeconds: 30,
  muscles: { primary: [], secondary: [] },
  setup: [],
  preparation: 'Barfuß sitzen, Fuß flach am Boden, Knie über dem Fuß.',
  execution:
    'Zehen bleiben lang und liegen auf. Die Mitte des Vorfußes hinter den Zehen sanft anheben, Großzehen- und Kleinzehenballen ziehen zueinander. 5 s halten, langsam lösen.',
  mistake: 'Zehen krallen, das Längsgewölbe hochziehen, Fuß kippt auf die Außenkante.',
  levels: [{ text: 'Im Sitzen' }, { text: 'Im Stehen auf beiden Beinen' }, { text: 'Im Einbeinstand mit Festhalten' }],
  progression: true,
};

const TOE_SPREAD: Exercise = {
  id: 'toe-spread',
  name: 'Zehen spreizen',
  role: 'extra', unit: 'reps', perSide: true,
  sets: 2, range: { min: 10, max: 15 }, restSeconds: 30,
  muscles: { primary: [], secondary: [] },
  setup: [],
  preparation: 'Barfuß sitzen, Fuß flach am Boden.',
  execution: 'Alle Zehen auseinanderspreizen, 3 s halten, locker lassen. Ballen bleiben am Boden.',
  mistake: 'Zehen krallen oder abheben.',
  levels: [{ text: 'Im Sitzen, Finger helfen mit' }, { text: 'Im Sitzen ohne Hilfe' }, { text: 'Im Stehen' }],
  progression: true,
};

const BAND_EVERSION: Exercise = {
  id: 'band-eversion',
  name: 'Fuß mit Band nach außen drücken',
  role: 'extra', unit: 'reps', perSide: true,
  sets: 2, range: { min: 12, max: 15 }, restSeconds: 30,
  muscles: { primary: [], secondary: [] },
  setup: [BAND],
  preparation: 'Sitzen, Beine gestreckt, Ferse am Boden. Band als Schlaufe um beide Vorfüße.',
  execution: 'Einen Vorfuß gegen das Band nach außen drehen, 1 s halten, in 3 s zurück. Der andere Fuß hält still.',
  mistake: 'Das ganze Bein dreht mit.',
  levels: BAND_LEVELS,
  progression: true,
};

const SINGLE_LEG_STAND: Exercise = {
  id: 'single-leg-stand',
  name: 'Einbeinstand',
  role: 'extra', unit: 'seconds', perSide: true,
  sets: 2, range: { min: 20, max: 30 }, restSeconds: 30,
  muscles: { primary: [], secondary: [] },
  setup: [],
  preparation: 'Barfuß auf festem Boden, Wand oder Ring in Griffweite.',
  execution: 'Knie leicht gebeugt, ruhig stehen. Großzehenballen bleibt am Boden.',
  stance: TRIPOD_STANCE,
  mistake: 'Fuß kippt auf die Außenkante, Zehen krallen.',
  levels: [
    { text: 'Mit einer Hand festhalten' }, { text: 'Frei' }, { text: 'Frei, Kopf langsam nach links und rechts drehen' },
  ],
  progression: true,
};

const CALF_STRETCH: Exercise = {
  id: 'calf-stretch',
  name: 'Wade und Fußsohle dehnen',
  role: 'extra', unit: 'seconds', perSide: true,
  sets: 2, range: { min: 30, max: 30 }, restSeconds: 15,
  muscles: { primary: ['calves'], secondary: [] },
  setup: [],
  preparation: 'Hände an der Wand, ein Fuß hinten, Ferse am Boden, Fuß gerade nach vorne.',
  execution:
    'Hinteres Knie gestreckt nach vorne lehnen, bis die Wade leicht zieht. Danach im Sitzen die Zehen sanft Richtung Schienbein ziehen. Je 15 s.',
  mistake: 'Ferse hebt ab, in den Schmerz dehnen.',
  levels: [{ text: 'Dehnen' }],
  progression: false,
};

export const EXERCISES: readonly Exercise[] = [
  RING_PULL_UP, FEET_ELEVATED_PUSH_UP, RING_ROW, HIP_BRIDGE, FACE_PULL, PRONE_BACK_EXTENSION,
  PIKE_PUSH_UP, RING_ROW_UNDERHAND, SLOW_PUSH_UP, BULGARIAN_SPLIT_SQUAT, SIDE_PLANK, PLANK,
  WRIST_EXTENSION, FOREARM_ROTATION, FOREFOOT_DOME, TOE_SPREAD, BAND_EVERSION, SINGLE_LEG_STAND, CALF_STRETCH,
];

const BY_ID = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));

export const isExerciseId = (id: string): boolean => BY_ID.has(id);

export function getExercise(id: string): Exercise {
  const exercise = BY_ID.get(id);
  if (!exercise) throw new Error(`Unknown exercise: ${id}`);
  return exercise;
}

/** Exercise values for one level, with the level's own range applied. */
export function levelOf(exercise: Exercise, level: number) {
  const found = exercise.levels[level - 1];
  if (!found) throw new Error(`${exercise.id} has no level ${level}`);
  return {
    text: found.text,
    range: found.range ?? exercise.range,
    perSide: found.perSide ?? exercise.perSide,
    loadKg: found.loadKg,
    wrist: found.wrist ?? exercise.wrist,
    setup: found.setup ?? exercise.setup,
    bandLayers: found.bandLayers,
    tempo: found.tempo,
  };
}
