import { TEST_STEPS } from '../data/program.ts';
import type { TestValues } from '../logic/settings.ts';
import type { TestResult } from '../logic/types.ts';

/** Start test and final test side by side; `current` are values that are not saved yet. */
export function TestComparison({ tests, round, current }: { tests: readonly TestResult[]; round: number; current?: TestValues }) {
  const start = tests.findLast((t) => t.type === 'start');
  const final = current ?? tests.findLast((t) => t.type === 'final' && t.round === round);
  if (!start || !final) return null;
  return (
    <table>
      <thead><tr><th scope="col">Test</th><th scope="col">Start</th><th scope="col">Jetzt</th></tr></thead>
      <tbody>
        {TEST_STEPS.map(({ key, name }) => (
          <tr key={key}><th scope="row">{name}</th><td>{start[key]}</td><td>{final[key]}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
