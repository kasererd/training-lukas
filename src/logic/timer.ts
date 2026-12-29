// Countdown logic without UI. The remaining time always comes from the end time,
// so it stays correct when the browser pauses the page in the background.

export interface Countdown {
  /** Epoch milliseconds. */
  endsAt: number;
  durationMs: number;
  /** An extended countdown is a rest, so it has no half-time cue. */
  extended?: true;
}

/** `beat` and `up` count the tempo of a set. */
export type CueKind = 'tick' | 'half' | 'end' | 'beat' | 'up';

export interface Cue {
  at: number;
  kind: CueKind;
}

export function startCountdown(now: number, seconds: number): Countdown {
  return { endsAt: now + seconds * 1000, durationMs: seconds * 1000 };
}

export function extendCountdown(countdown: Countdown, seconds: number): Countdown {
  return { endsAt: countdown.endsAt + seconds * 1000, durationMs: countdown.durationMs + seconds * 1000, extended: true };
}

export function remainingMs(countdown: Countdown, now: number): number {
  return Math.max(0, countdown.endsAt - now);
}

/** Whole seconds as displayed: 0 appears only when the time is really up. */
export function displaySeconds(ms: number): number {
  return Math.ceil(ms / 1000);
}

export function formatTime(seconds: number): string {
  if (seconds < 60) return String(seconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Sounds that are still ahead; missed ones are dropped, never replayed. */
export function upcomingCues(countdown: Countdown, now: number, withHalfTime = false): Cue[] {
  const { endsAt, durationMs, extended } = countdown;
  const cues: Cue[] = [3, 2, 1].map((s) => ({ at: endsAt - s * 1000, kind: 'tick' }));
  // Skip the half-time cue when it would run into the final ticks.
  if (withHalfTime && !extended && durationMs >= 10_000) cues.unshift({ at: endsAt - durationMs / 2, kind: 'half' });
  cues.push({ at: endsAt, kind: 'end' });
  return cues.filter((cue) => cue.at >= now);
}
