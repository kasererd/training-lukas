import { getExercise, levelOf } from '../data/exercises.ts';
import { setLevel } from '../logic/program-engine.ts';
import type { ProgramState } from '../logic/types.ts';
import { Stepper } from './Stepper.tsx';

interface Props {
  exerciseId: string;
  program: ProgramState;
  onChange: (program: ProgramState) => void;
}

export function LevelPicker({ exerciseId, program, onChange }: Props) {
  const exercise = getExercise(exerciseId);
  const level = program.levels[exerciseId] ?? 1;
  const { loadKg } = levelOf(exercise, level);
  return (
    <div>
      <div className="level-list" role="group" aria-label="Stufe">
        {exercise.levels.map((item, i) => (
          <button
            key={i} type="button" aria-pressed={level === i + 1}
            onClick={() => { if (level !== i + 1) onChange(setLevel(program, exerciseId, i + 1)); }}
          >
            <span className="level-number">{i + 1}</span>{item.text}
          </button>
        ))}
      </div>
      {loadKg !== undefined && (
        <Stepper
          label="Rucksack" unit="kg" step={2.5} value={program.extraLoadKg[exerciseId] ?? loadKg}
          onChange={(kg) => onChange(setLevel(program, exerciseId, level, kg))}
        />
      )}
    </div>
  );
}
