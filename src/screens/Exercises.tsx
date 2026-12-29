import { EXERCISES } from '../data/exercises.ts';
import type { ProgramState } from '../logic/types.ts';
import { ROLE_NAMES, levelText } from '../components/text.ts';

export function Exercises({ program, onOpen }: { program: ProgramState; onOpen: (id: string) => void }) {
  return (
    <main>
      <h1>Übungen</h1>
      <ul className="exercise-list">
        {EXERCISES.map((exercise) => (
          <li key={exercise.id}>
            <button type="button" onClick={() => onOpen(exercise.id)}>
              <strong>{exercise.name}</strong>
              <span>{ROLE_NAMES[exercise.role]} · {levelText(exercise, program)}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
