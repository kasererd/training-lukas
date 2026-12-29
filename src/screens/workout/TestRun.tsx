import { useState } from 'react';
import { Stepper } from '../../components/Stepper.tsx';
import { TestComparison } from '../../components/TestComparison.tsx';
import { TimerBar } from '../../components/TimerBar.tsx';
import { useCountdown } from '../../components/useCountdown.ts';
import { useStopwatch } from '../../components/useStopwatch.ts';
import { TEST_REST_SECONDS, TEST_STEPS } from '../../data/program.ts';
import { LEAD_SECONDS } from '../../data/warmup.ts';
import { advance, createProgram, finishSession } from '../../logic/program-engine.ts';
import { type TestValues, cueSettings, readTestDraft } from '../../logic/settings.ts';
import { TestValuesForm } from '../TestValuesForm.tsx';
import type { WorkoutProps } from '../Workout.tsx';

const SQUAT_SECONDS = 60;

type Stage =
  | { type: 'ready' | 'lead'; step: number }
  | { type: 'run'; step: number; startedAt: number }
  /** Entering the value of `step` during the rest. */
  | { type: 'rest'; step: number }
  | { type: 'check' };

/** Start test and final test: four steps with rests, then all values once more to check. */
export function TestRun({ data, program, settings, actions, session, onLeave }: WorkoutProps) {
  const draft = readTestDraft(data.settings, session.id);
  const [stage, setStage] = useState<Stage>(() => {
    const open = TEST_STEPS.findIndex(({ key }) => draft[key] === undefined);
    return open < 0 ? { type: 'check' } : { type: 'ready', step: open };
  });
  const [saving, setSaving] = useState(false);
  const timer = useCountdown(cueSettings(settings), onTimeUp);
  const elapsed = useStopwatch(stage.type === 'run' ? stage.startedAt : undefined);
  const isFinal = session.sessionNumber !== null;

  const store = (change: Partial<TestValues>) => actions.testDraft(session.id, { ...draft, ...change });

  function run(step: number) {
    setStage({ type: 'run', step, startedAt: Date.now() });
    if (TEST_STEPS[step]!.key === 'squats60s') timer.start(SQUAT_SECONDS, true);
  }

  /** The exercise is over. The last step has no rest and goes straight to the check. */
  function enter(step: number, measured?: number) {
    window.scrollTo(0, 0);
    if (measured !== undefined) store({ [TEST_STEPS[step]!.key]: measured });
    if (step === TEST_STEPS.length - 1) return setStage({ type: 'check' });
    setStage({ type: 'rest', step });
    timer.start(TEST_REST_SECONDS);
  }

  function onTimeUp() {
    if (stage.type === 'lead') run(stage.step);
    else if (stage.type === 'run') enter(stage.step);
  }

  if (stage.type === 'check') {
    const values: TestValues = { pullUps: 0, pushUps: 0, squats60s: 0, plankSeconds: 0, ...draft };
    const save = async () => {
      setSaving(true);
      const now = new Date();
      const done = finishSession(session, now, true);
      const result = {
        sessionId: session.id, type: isFinal ? 'final' as const : 'start' as const,
        round: session.round, date: now.toISOString(), ...values,
      };
      if (!(await actions.finish(done, isFinal ? advance(program, done) : createProgram(values), result))) return setSaving(false);
      actions.testDraft('', {});
      onLeave();
    };
    return (
      <>
        <h1>Ergebnis prüfen</h1>
        <TestValuesForm values={values} onChange={store} />
        {isFinal && <TestComparison tests={data.tests} round={session.round} current={values} />}
        <TimerBar><button type="button" className="main-button" disabled={saving} onClick={() => void save()}>Speichern</button></TimerBar>
      </>
    );
  }

  const { step } = stage;
  const { key, name, hint } = TEST_STEPS[step]!;

  if (stage.type === 'rest') {
    const next = TEST_STEPS[step + 1]!;
    return (
      <>
        <p className="muted">Test {step + 1} von {TEST_STEPS.length} eintragen</p>
        <h1>{name}</h1>
        <Stepper large label="Anzahl" value={draft[key] ?? 0} onChange={(value) => store({ [key]: value })} />
        <p className="up-next"><strong>Danach:</strong> {next.name}</p>
        <TimerBar seconds={timer.seconds} ending={timer.running && timer.seconds <= 3} label={timer.running ? 'Pause' : 'Pause vorbei'}>
          {timer.running && <button type="button" onClick={() => timer.extend(15)}>+15 s</button>}
          <button
            type="button" className={timer.running ? '' : 'main-button'}
            onClick={() => { timer.skip(); store({ [key]: draft[key] ?? 0 }); setStage({ type: 'ready', step: step + 1 }); }}
          >
            {timer.running ? 'Überspringen' : 'Weiter'}
          </button>
        </TimerBar>
      </>
    );
  }

  const isTimed = key === 'squats60s' || key === 'plankSeconds';
  return (
    <>
      <p className="muted">Test {step + 1} von {TEST_STEPS.length}</p>
      <h1>{name}</h1>
      <p>{hint}</p>
      {stage.type === 'ready' && (
        <TimerBar>
          {isTimed && <button type="button" onClick={() => enter(step)}>Wert eintragen</button>}
          <button
            type="button" className="main-button"
            onClick={() => {
              if (!isTimed) return enter(step);
              setStage({ type: 'lead', step });
              timer.start(LEAD_SECONDS);
            }}
          >
            {isTimed ? 'Starten' : 'Fertig, Wert eintragen'}
          </button>
        </TimerBar>
      )}
      {stage.type === 'lead' && (
        <TimerBar seconds={timer.seconds} label="Position einnehmen">
          <button type="button" onClick={() => { timer.skip(); run(step); }}>Sofort beginnen</button>
        </TimerBar>
      )}
      {stage.type === 'run' && (
        <TimerBar seconds={key === 'squats60s' ? timer.seconds : elapsed} label={key === 'squats60s' ? 'Kniebeugen zählen' : 'Halten'}>
          <button
            type="button" className="main-button"
            onClick={() => {
              timer.skip();
              enter(step, key === 'plankSeconds' ? Math.floor((Date.now() - stage.startedAt) / 1000) : undefined);
            }}
          >
            Fertig
          </button>
        </TimerBar>
      )}
    </>
  );
}
