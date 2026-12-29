import { useEffect, useRef, useState } from 'react';
import { cancelCues, scheduleCues, unlockAudio } from '../audio/cues.ts';
import {
  type Countdown, displaySeconds, extendCountdown, remainingMs, startCountdown, upcomingCues,
} from '../logic/timer.ts';

export interface CueSettings {
  /** 0 = silent, 1 = loudest. */
  volume: number;
  vibrate: boolean;
}

/** Signals missed by more than this, e.g. while the phone slept, are dropped. */
const GRACE_MS = 1000;

export function useCountdown({ volume, vibrate }: CueSettings) {
  const [countdown, setCountdown] = useState<Countdown>();
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const vibrateRef = useRef(vibrate);
  vibrateRef.current = vibrate;

  useEffect(() => {
    if (!countdown) return;
    const tick = () => {
      const now = Date.now();
      const left = remainingMs(countdown, now);
      setSeconds(displaySeconds(left));
      if (left > 0) return;
      if (now - countdown.endsAt > GRACE_MS) cancelCues();
      else if (vibrateRef.current) navigator.vibrate?.(400);
      setFinished(true);
      setCountdown(undefined);
    };
    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [countdown]);

  useEffect(() => {
    if (!countdown) return;
    let active = true;
    const plan = async () => {
      if (document.visibilityState !== 'visible') return;
      cancelCues(); // Before the audio clock resumes, or outdated tones would play.
      try {
        await unlockAudio();
      } catch {
        return; // No audio device: the countdown still runs.
      }
      if (!active) return;
      const now = Date.now();
      scheduleCues(upcomingCues(countdown, now, true), now, volume);
    };
    void plan();
    // The audio clock may have stood still in the background, so plan again on return.
    document.addEventListener('visibilitychange', plan);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', plan);
    };
  }, [countdown, volume]);

  // Leaving the screen silences everything that is still planned.
  useEffect(() => cancelCues, []);

  return {
    running: countdown !== undefined,
    seconds,
    finished,
    start(duration: number) {
      setFinished(false);
      setSeconds(duration);
      setCountdown(startCountdown(Date.now(), duration));
    },
    /** Clears the 0 of a finished countdown. */
    reset: () => setFinished(false),
    extend: (extra: number) => setCountdown((current) => current && extendCountdown(current, extra)),
    skip() {
      cancelCues();
      setCountdown(undefined);
    },
  };
}
