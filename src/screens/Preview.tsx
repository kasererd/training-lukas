import type { StartKind } from '../App.tsx';
import { ExerciseAnimation } from '../components/ExerciseAnimation.tsx';
import { ROLE_NAMES, levelText, rangeText, sessionCount, sessionTitle, unitText } from '../components/text.ts';
import type { PreviewKind } from '../components/useNavigation.ts';
import { levelOf } from '../data/exercises.ts';
import { MUSCLE_NAMES } from '../data/muscles.ts';
import { createExtraSession, createSession, plannedExercises } from '../logic/program-engine.ts';
import type { ProgramState } from '../logic/types.ts';
import type { Snapshot } from '../storage/db.ts';

interface Props {
  data: Snapshot;
  program: ProgramState;
  kind: PreviewKind;
  onStart: (kind: StartKind) => void;
  onOpen: (exerciseId: string) => void;
  onBack: () => void;
}

export function Preview({ data, program, kind, onStart, onOpen, onBack }: Props) {
  const options = { id: 'preview', now: new Date(), sessions: data.sessions };
  const session = kind === 'C' ? createExtraSession(program, 'C', options) : createSession(program, options);
  const planned = plannedExercises(session);
  const setup = new Set(planned.flatMap(({ exercise }) => levelOf(exercise, program.levels[exercise.id] ?? 1).setup));
  return (
    <main className="with-bar">
      <button type="button" className="back" onClick={onBack}>Zurück</button>
      <h1>{sessionTitle(session)}</h1>
      <p className="muted">{sessionCount(session.sessionNumber)}</p>
      <h2>Aufbau</h2>
      <p>{[...setup].join(', ')}</p>
      <h2>Übungen</h2>
      <ul className="exercise-list">
        {planned.map(({ exercise, sets }) => {
          const level = program.levels[exercise.id] ?? 1;
          return (
            <li key={exercise.id}>
              <button type="button" className="with-picture" onClick={() => onOpen(exercise.id)}>
                <span className="picture"><ExerciseAnimation id={exercise.id} name={exercise.name} level={level} muscles={exercise.muscles} /></span>
                <span>
                  <strong>{exercise.name}</strong>
                  <span>{ROLE_NAMES[exercise.role]}{exercise.muscles.primary.map((id) => ` · ${MUSCLE_NAMES[id]}`).join('')}</span>
                  <span>{levelText(exercise, program)}</span>
                  <span>{sets} × {rangeText(levelOf(exercise, level).range)} {unitText(exercise, level)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="timer-bar">
        <button type="button" className="main-button wide" onClick={() => onStart(kind === 'C' ? 'C' : 'full')}>Starten</button>
      </div>
    </main>
  );
}
