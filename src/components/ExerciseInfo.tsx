import { type Exercise, WRIST_WARNING, levelOf } from '../data/exercises.ts';

/** How to do an exercise on one level: everything the plan wants shown with it. */
export function ExerciseInfo({ exercise, level }: { exercise: Exercise; level: number }) {
  const { wrist, setup } = levelOf(exercise, level);
  const loadsWrist = wrist !== undefined || exercise.muscles.primary.includes('forearms');
  return (
    <div className="info">
      {(setup.length > 0 || exercise.preparation) && <h3>Aufbau</h3>}
      {setup.length > 0 && <p>{setup.join(', ')}</p>}
      {exercise.preparation && <p>{exercise.preparation}</p>}
      <h3>So geht es</h3>
      <p>{exercise.execution}</p>
      {exercise.stance && <><h3>Fußstand</h3><p>{exercise.stance}</p></>}
      {loadsWrist && <h3>Handgelenk</h3>}
      {wrist && <p>{wrist}</p>}
      {loadsWrist && <p>{WRIST_WARNING}</p>}
      <h3>Häufiger Fehler</h3>
      <p>{exercise.mistake}</p>
    </div>
  );
}
