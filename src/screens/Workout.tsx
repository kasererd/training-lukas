import { useState } from 'react';
import { Dialog } from '../components/Dialog.tsx';
import { useWakeLock } from '../components/useWakeLock.ts';
import { sessionCount, sessionTitle } from '../components/text.ts';
import { finishSession, plannedExercises } from '../logic/program-engine.ts';
import { type AppSettings, readTestDraft } from '../logic/settings.ts';
import type { ProgramState, Session } from '../logic/types.ts';
import type { Snapshot } from '../storage/db.ts';
import type { StoreActions } from '../storage/useStore.ts';
import { ExerciseRun } from './workout/ExerciseRun.tsx';
import { Summary } from './workout/Summary.tsx';
import { TestRun } from './workout/TestRun.tsx';
import { Warmup } from './workout/Warmup.tsx';

export interface WorkoutProps {
  data: Snapshot;
  program: ProgramState;
  settings: AppSettings;
  actions: StoreActions;
  session: Session;
  onLeave: () => void;
}

interface Props extends WorkoutProps {
  askLeave: boolean;
  onAskLeave: (ask: boolean) => void;
}

type Part = 'warmup' | 'main' | 'summary';

function firstPart(session: Session, data: Snapshot): Part {
  if (session.kind === 'test') {
    return Object.keys(readTestDraft(data.settings, session.id)).length > 0 ? 'main' : 'warmup';
  }
  return session.kind === 'C' || session.sets.length > 0 ? 'main' : 'warmup';
}

/** Frame around a running session: which part is on screen, and the question before leaving. */
export function Workout({ askLeave, onAskLeave, ...props }: Props) {
  const { data, settings, actions, session, onLeave } = props;
  const [part, setPart] = useState<Part>(() => firstPart(session, data));
  useWakeLock(settings.keepAwake);
  const isTest = session.kind === 'test';

  const end = () => {
    onAskLeave(false);
    if (!isTest) return setPart('summary');
    actions.session(finishSession(session, new Date()));
    onLeave();
  };

  const show = (next: Part) => {
    window.scrollTo(0, 0);
    setPart(next);
  };

  return (
    <main className="with-bar workout">
      <header className="workout-header">
        <p className="muted">{[sessionCount(session.sessionNumber), sessionTitle(session)].filter(Boolean).join(' · ')}</p>
        {part !== 'summary' && <button type="button" onClick={() => onAskLeave(true)}>Beenden</button>}
      </header>

      {part === 'warmup' && (
        <Warmup
          short={session.mode === 'short'} settings={settings} program={props.program}
          first={plannedExercises(session)[0]?.exercise} onDone={() => show('main')}
        />
      )}
      {part === 'main' && (isTest ? <TestRun {...props} /> : <ExerciseRun {...props} onDone={() => show('summary')} />)}
      {part === 'summary' && <Summary {...props} onContinue={() => show('main')} />}

      {askLeave && (
        <Dialog title="Training unterbrechen?" onClose={() => onAskLeave(false)}>
          <button type="button" className="main-button wide" onClick={() => onAskLeave(false)}>Weiter trainieren</button>
          <button type="button" className="wide" onClick={onLeave}>Später fortsetzen</button>
          {part !== 'summary' && <button type="button" className="wide" onClick={end}>{isTest ? 'Test abbrechen' : 'Einheit beenden'}</button>}
        </Dialog>
      )}
    </main>
  );
}
