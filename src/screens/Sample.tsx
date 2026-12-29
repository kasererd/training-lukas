import { useState } from 'react';
import { RING_ROW_LEVELS } from '../animation/poses/ring-row.ts';
import { ExerciseAnimation } from '../components/ExerciseAnimation.tsx';
import { MuscleMap } from '../components/MuscleMap.tsx';
import { UpdateNotice } from '../components/UpdateNotice.tsx';
import { useCountdown } from '../components/useCountdown.ts';
import { useWakeLock } from '../components/useWakeLock.ts';
import { RING_ROW, WRIST_WARNING, levelOf } from '../data/exercises.ts';
import { formatTime } from '../logic/timer.ts';

const DURATIONS = [10, 45, RING_ROW.restSeconds];

/** Milestone 1: sample view to approve the animation and to test the sounds on the phone. */
export function Sample() {
  const [level, setLevel] = useState(1);
  const [duration, setDuration] = useState(DURATIONS[0]!);
  const [volume, setVolume] = useState(0.6);
  const [vibrate, setVibrate] = useState(false);
  const timer = useCountdown({ volume, vibrate });
  useWakeLock(timer.running);

  const shown = timer.running ? timer.seconds : timer.finished ? 0 : duration;

  return (
    <>
      <main>
        <UpdateNotice blocked={timer.running} />
        <header>
          <h1>{RING_ROW.name}</h1>
          <p>{RING_ROW.sets} Sätze, {RING_ROW.range.min} bis {RING_ROW.range.max} Wiederholungen</p>
        </header>

        <ExerciseAnimation data={RING_ROW_LEVELS[level - 1]!} muscles={RING_ROW.muscles} name={RING_ROW.name} />

        <fieldset className="choices">
          <legend>Stufe</legend>
          {RING_ROW.levels.map((_, i) => (
            <button key={i} type="button" aria-pressed={level === i + 1} aria-label={`Stufe ${i + 1}`} onClick={() => setLevel(i + 1)}>
              {i + 1}
            </button>
          ))}
        </fieldset>
        <p className="level-text" aria-live="polite">{levelOf(RING_ROW, level).text}</p>

        <section>
          <h2>So geht es</h2>
          <p>{RING_ROW.execution}</p>
          <h2>Fußstand</h2>
          <p>{RING_ROW.stance}</p>
          <h2>Handgelenk</h2>
          <p>{levelOf(RING_ROW, level).wrist}</p>
          <p>{WRIST_WARNING}</p>
          <h2>Häufiger Fehler</h2>
          <p>{RING_ROW.mistake}</p>
        </section>

        <section>
          <h2>Muskeln</h2>
          <MuscleMap use={RING_ROW.muscles} />
        </section>

        <section>
          <h2>Ton testen</h2>
          <p>Musik in einer anderen App starten, dann hier den Countdown. Die Musik soll weiterlaufen.</p>
          <label className="row">
            Lautstärke
            <input type="range" min="0" max="1" step="0.1" value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
          </label>
          <label className="row">
            Vibration am Ende
            <input type="checkbox" checked={vibrate} onChange={(e) => setVibrate(e.target.checked)} />
          </label>
        </section>
        <p className="version">Version {__APP_VERSION__}</p>
      </main>

      <div className="timer-bar">
        <output className={`time ${timer.running && timer.seconds <= 3 ? 'ending' : ''}`} role="timer" aria-label="Restzeit">
          {formatTime(shown)}
        </output>
        {timer.running ? (
          <div className="actions">
            <button type="button" onClick={() => timer.extend(15)}>+15 s</button>
            <button type="button" onClick={timer.skip}>Überspringen</button>
          </div>
        ) : (
          <div className="actions">
            <div className="durations" role="group" aria-label="Dauer">
              {DURATIONS.map((d) => (
                <button key={d} type="button" aria-pressed={duration === d} onClick={() => { setDuration(d); timer.reset(); }}>{d} s</button>
              ))}
            </div>
            <button type="button" className="main-button" onClick={() => timer.start(duration)}>Countdown starten</button>
          </div>
        )}
      </div>
    </>
  );
}
