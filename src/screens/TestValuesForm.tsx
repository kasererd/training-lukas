import { type ReactNode, useState } from 'react';
import { Stepper } from '../components/Stepper.tsx';
import { TEST_STEPS } from '../data/program.ts';
import { createProgram } from '../logic/program-engine.ts';
import type { TestValues } from '../logic/settings.ts';
import type { StoreActions } from '../storage/useStore.ts';

interface FormProps {
  values: TestValues;
  onChange: (values: TestValues) => void;
  children?: ReactNode;
}

export function TestValuesForm({ values, onChange, children }: FormProps) {
  return (
    <>
      {TEST_STEPS.map(({ key, name }) => (
        <Stepper key={key} label={name} value={values[key]} onChange={(value) => onChange({ ...values, [key]: value })} />
      ))}
      {children}
    </>
  );
}

/** Start test typed in without doing it in the app. */
export function ManualStartTest({ actions, onDone }: { actions: StoreActions; onDone: () => void }) {
  const [values, setValues] = useState<TestValues>({ pullUps: 0, pushUps: 0, squats60s: 0, plankSeconds: 0 });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    const test = { sessionId: null, type: 'start' as const, round: 1, date: new Date().toISOString(), ...values };
    if (await actions.manualTest(test, createProgram(values))) onDone();
    else setSaving(false);
  };
  return (
    <main className="with-bar">
      <button type="button" className="back" onClick={onDone}>Zurück</button>
      <h1>Starttest eintragen</h1>
      <p className="muted">0 ist ein gültiges Ergebnis.</p>
      <TestValuesForm values={values} onChange={setValues} />
      <div className="timer-bar">
        <button type="button" className="main-button wide" disabled={saving} onClick={() => void save()}>Speichern</button>
      </div>
    </main>
  );
}
