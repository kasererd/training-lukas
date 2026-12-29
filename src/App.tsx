import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { unlockAudio } from './audio/cues.ts';
import { SafetyNotes } from './components/SafetyNotes.tsx';
import { UpdateNotice } from './components/UpdateNotice.tsx';
import { type Screen, useNavigation } from './components/useNavigation.ts';
import { createExtraSession, createProgram, createSession } from './logic/program-engine.ts';
import type { SessionMode } from './logic/types.ts';
import { ExerciseDetails } from './screens/ExerciseDetails.tsx';
import { Exercises } from './screens/Exercises.tsx';
import { History, type HistoryView } from './screens/History.tsx';
import { Home } from './screens/Home.tsx';
import { Preview } from './screens/Preview.tsx';
import { SessionDetails } from './screens/SessionDetails.tsx';
import { Settings } from './screens/Settings.tsx';
import { ManualStartTest } from './screens/TestValuesForm.tsx';
import { Workout } from './screens/Workout.tsx';
import { useStore } from './storage/useStore.ts';

export type StartKind = SessionMode | 'C' | 'start-test';

const TABS = [
  { name: 'home', label: 'Start' },
  { name: 'history', label: 'Verlauf' },
  { name: 'exercises', label: 'Übungen' },
  { name: 'settings', label: 'Einstellungen' },
] as const;

/** Only used while the start test runs; its result creates the real program. */
const BLANK_PROGRAM = createProgram({ pullUps: 0, pushUps: 0, plankSeconds: 0 });

export function App() {
  const { data, settings, error, actions } = useStore();
  // Always active, also on the very first screen, so the app is stored for offline use at once.
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  const [askLeave, setAskLeave] = useState(false);
  const [historyView, setHistoryView] = useState<HistoryView>(() => ({ month: new Date() }));
  const { screen, go, replace, back } = useNavigation(() => setAskLeave(true));

  if (!data) {
    return (
      <main>
        {error === 'load' ? (
          <>
            <p role="alert">Die gespeicherten Daten konnten nicht geladen werden.</p>
            <button type="button" onClick={() => void actions.load()}>Nochmal versuchen</button>
          </>
        ) : <p>Lädt …</p>}
      </main>
    );
  }

  if (!settings.safetySeen) {
    return (
      <main>
        <h1>Bevor es losgeht</h1>
        <SafetyNotes />
        <button type="button" className="main-button wide" onClick={() => actions.settings({ safetySeen: true })}>Verstanden</button>
      </main>
    );
  }

  const program = data.program ?? BLANK_PROGRAM;

  const openWorkout = (id: string) => {
    // The tap allows sound; without an audio device training still works.
    unlockAudio().catch(() => undefined);
    setAskLeave(false);
    const next: Screen = { name: 'workout', id };
    if (screen.name === 'home') go(next);
    else replace(next);
  };

  const start = (kind: StartKind) => {
    const options = { id: crypto.randomUUID(), now: new Date(), sessions: data.sessions };
    const session =
      kind === 'C' ? createExtraSession(program, 'C', options)
      : kind === 'start-test' ? createExtraSession(program, 'test', options)
      : createSession(program, { ...options, mode: kind });
    actions.session(session);
    openWorkout(session.id);
  };

  const openTab = (name: (typeof TABS)[number]['name']) => {
    if (name === screen.name) return;
    if (name === 'home') back();
    else if (screen.name === 'home') go({ name });
    else replace({ name });
  };

  const workout = screen.name === 'workout' ? data.sessions.find((s) => s.id === screen.id) : undefined;
  const past = screen.name === 'session' ? data.sessions.find((s) => s.id === screen.id) : undefined;
  const isTab = TABS.some((tab) => tab.name === screen.name);
  const shared = { data, program, settings, actions };

  return (
    <>
      {error === 'save' && (
        <p className="save-error" role="alert">Speichern hat nicht geklappt. Bitte freien Speicherplatz am Handy prüfen.</p>
      )}
      {isTab && needRefresh && <UpdateNotice onUpdate={() => void updateServiceWorker()} />}

      {screen.name === 'home' && (
        <Home
          {...shared} onStart={start} onResume={openWorkout}
          onPreview={(kind) => go({ name: 'preview', kind })} onEnterTest={() => go({ name: 'enter-test' })}
        />
      )}
      {screen.name === 'preview' && (
        <Preview {...shared} kind={screen.kind} onStart={start} onOpen={(id) => go({ name: 'exercise', id })} onBack={back} />
      )}
      {screen.name === 'enter-test' && <ManualStartTest actions={actions} onDone={back} />}
      {screen.name === 'history' && (
        <History data={data} view={historyView} onView={setHistoryView} onOpen={(id) => go({ name: 'session', id })} />
      )}
      {past && <SessionDetails key={past.id} data={data} session={past} actions={actions} onBack={back} />}
      {screen.name === 'exercises' && <Exercises program={program} onOpen={(id) => go({ name: 'exercise', id })} />}
      {screen.name === 'exercise' && (
        <ExerciseDetails id={screen.id} program={data.program} onProgram={actions.program} onBack={back} />
      )}
      {screen.name === 'settings' && <Settings data={data} settings={settings} actions={actions} onReplaced={back} />}
      {workout && (
        <Workout
          key={workout.id} {...shared} session={workout} onLeave={back}
          askLeave={askLeave} onAskLeave={setAskLeave}
        />
      )}

      {isTab && (
        <nav className="tabs" aria-label="Bereiche">
          {TABS.map(({ name, label }) => (
            <button key={name} type="button" aria-current={screen.name === name ? 'page' : undefined} onClick={() => openTab(name)}>
              {label}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
