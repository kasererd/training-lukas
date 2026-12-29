import { ExerciseAnimation } from '../components/ExerciseAnimation.tsx';
import { ExerciseInfo } from '../components/ExerciseInfo.tsx';
import { LevelPicker } from '../components/LevelPicker.tsx';
import { MuscleMap } from '../components/MuscleMap.tsx';
import { rangeText, unitText } from '../components/text.ts';
import { getExercise, levelOf } from '../data/exercises.ts';
import type { ProgramState } from '../logic/types.ts';

interface Props {
  id: string;
  /** Undefined before the start test: there are no levels to change yet. */
  program: ProgramState | undefined;
  onProgram: (program: ProgramState) => void;
  onBack: () => void;
}

export function ExerciseDetails({ id, program, onProgram, onBack }: Props) {
  const exercise = getExercise(id);
  const level = program?.levels[id] ?? 1;
  const { primary, secondary } = exercise.muscles;
  return (
    <main>
      <button type="button" className="back" onClick={onBack}>Zurück</button>
      <h1>{exercise.name}</h1>
      <p className="muted">{rangeText(levelOf(exercise, level).range)} {unitText(exercise, level)}</p>
      <ExerciseAnimation id={id} name={exercise.name} level={level} muscles={exercise.muscles} />
      {exercise.levels.length > 1 && (
        <section>
          <h2>Stufe</h2>
          {program ? <LevelPicker exerciseId={id} program={program} onChange={onProgram} />
            : <p>Die Startstufe ergibt sich aus dem Starttest.</p>}
        </section>
      )}
      <section>
        <h2>Ausführung</h2>
        <ExerciseInfo exercise={exercise} level={level} />
      </section>
      {primary.length + secondary.length > 0 && (
        <section>
          <h2>Muskeln</h2>
          <MuscleMap use={exercise.muscles} />
        </section>
      )}
    </main>
  );
}
