import { useEffect, useState } from 'react';
import { cancelCues, scheduleCues, unlockAudio } from '../audio/cues.ts';
import type { Tempo } from '../data/exercises.ts';
import { TEMPO_LEAD_SECONDS, repSeconds, tempoCues } from '../logic/tempo.ts';

/** Starts and stops the quiet tones that count the tempo. */
export function TempoButton({ tempo, reps, volume }: { tempo: Tempo; reps: number; volume: number }) {
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    let active = true;
    const stop = () => setRunning(false);
    unlockAudio().then(() => {
      const now = Date.now();
      if (active) scheduleCues(tempoCues(tempo, reps, now), now, volume);
    }, stop);
    const timeout = setTimeout(stop, (TEMPO_LEAD_SECONDS + reps * repSeconds(tempo)) * 1000);
    // In the background the audio clock may stand still, so the tempo would be wrong afterwards.
    document.addEventListener('visibilitychange', stop);
    return () => {
      active = false;
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', stop);
      cancelCues();
    };
  }, [running, tempo, reps, volume]);

  return (
    <button type="button" className="wide" onClick={() => setRunning(!running)}>
      {running ? 'Takt stoppen' : `Takt starten (beginnt nach ${TEMPO_LEAD_SECONDS} s)`}
    </button>
  );
}
