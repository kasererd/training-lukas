import type { ReactNode } from 'react';
import { SafetyNotes } from '../components/SafetyNotes.tsx';
import { useCountdown } from '../components/useCountdown.ts';
import { WRIST_WARNING } from '../data/exercises.ts';
import { type AppSettings, cueSettings } from '../logic/settings.ts';

const SOUND_TEST_SECONDS = 10;

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="row">
      {children}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function Settings({ settings, onChange }: { settings: AppSettings; onChange: (change: Partial<AppSettings>) => void }) {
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
      </section>

      <section>
        <h2>Hinweise</h2>
        <SafetyNotes />
        <p>{WRIST_WARNING}</p>
      </section>
      <p className="version">Version {__APP_VERSION__}</p>
    </main>
  );
}
