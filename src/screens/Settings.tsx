import type { ReactNode } from 'react';
import { SafetyNotes } from '../components/SafetyNotes.tsx';
import { useCountdown } from '../components/useCountdown.ts';
import { Stepper } from '../components/Stepper.tsx';
import { EXERCISES, WRIST_WARNING } from '../data/exercises.ts';
import { SHORT_REST_SECONDS } from '../data/program.ts';
import { type AppSettings, cueSettings } from '../logic/settings.ts';
import type { Snapshot } from '../storage/db.ts';
import type { StoreActions } from '../storage/useStore.ts';
import { BackupSettings } from './BackupSettings.tsx';

const SOUND_TEST_SECONDS = 10;

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="row">
      {children}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

interface Props {
  data: Snapshot;
  settings: AppSettings;
  actions: StoreActions;
  onReplaced: () => void;
}

/** Own rests per exercise; the short version keeps its fixed rest. */
function Rests({ rests, onChange }: { rests: AppSettings['rests']; onChange: (rests: AppSettings['rests']) => void }) {
  return (
    <details>
      <summary>Pausen je Übung</summary>
      <p className="muted">Gilt für volle Einheiten und Einheit C. Die Kurzversion hat immer {SHORT_REST_SECONDS} s Pause.</p>
      {EXERCISES.map(({ id, name, restSeconds }) => (
        <Stepper
          key={id} label={name} unit="s" step={5} value={rests[id] ?? restSeconds}
          onChange={(seconds) => {
            const { [id]: _old, ...others } = rests;
            onChange(seconds === restSeconds ? others : { ...others, [id]: seconds });
          }}
        />
      ))}
      <button type="button" className="wide" disabled={Object.keys(rests).length === 0} onClick={() => onChange({})}>Alle Pausen zurücksetzen</button>
    </details>
  );
}

export function Settings({ data, settings, actions, onReplaced }: Props) {
  const onChange = actions.settings;
  const timer = useCountdown(cueSettings(settings));
  return (
    <main>
      <h1>Einstellungen</h1>

      <section>
        <h2>Ton</h2>
        <Toggle checked={settings.sound} onChange={(sound) => onChange({ sound })}>Ton</Toggle>
        <label className="row">
          Lautstärke
          <input
            type="range" min="0.1" max="1" step="0.1" value={settings.volume} disabled={!settings.sound}
            onChange={(e) => onChange({ volume: Number(e.target.value) })}
          />
        </label>
        <Toggle checked={settings.vibrate} onChange={(vibrate) => onChange({ vibrate })}>Vibration am Ende</Toggle>
        <button
          type="button" className="wide"
          onClick={() => (timer.running ? timer.skip() : timer.start(SOUND_TEST_SECONDS, true))}
        >
          {timer.running ? `Stopp (${timer.seconds} s)` : `Ton testen (${SOUND_TEST_SECONDS} s)`}
        </button>
      </section>

      <section>
        <h2>Training</h2>
        <Toggle checked={settings.quietWarmup} onChange={(quietWarmup) => onChange({ quietWarmup })}>Leise aufwärmen (ohne Springen)</Toggle>
        <Toggle checked={settings.keepAwake} onChange={(keepAwake) => onChange({ keepAwake })}>Bildschirm beim Training anlassen</Toggle>
        <fieldset className="choices">
          <legend>Schwächere Seite (beginnt)</legend>
          {(['left', 'right'] as const).map((side) => (
            <button key={side} type="button" aria-pressed={settings.weakerSide === side} onClick={() => onChange({ weakerSide: side })}>
              {side === 'left' ? 'Links' : 'Rechts'}
            </button>
          ))}
        </fieldset>
        <Toggle checked={settings.tempoTones} onChange={(tempoTones) => onChange({ tempoTones })}>Takttöne bei langsamen Liegestützen</Toggle>
        <Rests rests={settings.rests} onChange={(rests) => onChange({ rests })} />
      </section>

      <BackupSettings data={data} settings={settings} actions={actions} onReplaced={onReplaced} />

      <section>
        <h2>Hinweise</h2>
        <SafetyNotes />
        <p>{WRIST_WARNING}</p>
      </section>
      <p className="version">Version {__APP_VERSION__}</p>
    </main>
  );
}
