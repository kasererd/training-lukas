import { useEffect, useRef, useState } from 'react';
import { cancelCues, isAudioRunning, scheduleCues, unlockAudio } from '../audio/cues.ts';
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

/** `onEnd` runs once when the time is up, not when the countdown is skipped. */
export function useCountdown({ volume, vibrate }: CueSettings, onEnd?: () => void) {
  const [halfTime, setHalfTime] = useState(false);
  const [countdown, setCountdown] = useState<Countdown>();
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const vibrateRef = useRef(vibrate);
  vibrateRef.current = vibrate;
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  useEffect(() => {
    if (!countdown) return;
    let ended = false;
    const tick = () => {
      if (ended) return;
      const now = Date.now();
      const left = remainingMs(countdown, now);
      setSeconds(displaySeconds(left));
      if (left > 0) return;
      ended = true;
      // Late, or the audio clock stands still, e.g. after a call: nothing may play afterwards.
      const late = now - countdown.endsAt > GRACE_MS;
      if (late || !isAudioRunning()) cancelCues();
      // Independent of the sound, because vibration replaces it.
      if (!late && vibrateRef.current) navigator.vibrate?.(400);
      setFinished(true);
      setCountdown(undefined);
      onEndRef.current?.();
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
      cancelCues(true); // Before the audio clock resumes, or outdated tones would play.
      try {
        await unlockAudio();
      } catch {
        return; // No audio device: the countdown still runs.
      }
      if (!active) return;
      const now = Date.now();
      scheduleCues(upcomingCues(countdown, now, halfTime), now, volume);
    };
    void plan();
    // The audio clock may have stood still in the background, so plan again on return.
    document.addEventListener('visibilitychange', plan);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', plan);
    };
  }, [countdown, halfTime, volume]);

  // Leaving the screen silences everything that is still planned.
  useEffect(() => () => cancelCues(true), []);

  return {
    running: countdown !== undefined,
    seconds,
    finished,
    /** `withHalfTime` adds the tone for exercises on time. */
    start(duration: number, withHalfTime = false) {
      setHalfTime(withHalfTime);
      setFinished(false);
      setSeconds(duration);
      setCountdown(startCountdown(Date.now(), duration));
    },
    extend: (extra: number) => setCountdown((current) => current && extendCountdown(current, extra)),
    skip() {
      cancelCues();
      setCountdown(undefined);
      setSeconds(0);
    },
  };
}
