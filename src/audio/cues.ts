// Short tones generated with the Web Audio API and scheduled on the audio clock.
import type { Cue, CueKind } from '../logic/timer.ts';

const TONES: Record<CueKind, { hz: number; seconds: number; quiet?: number }> = {
  tick: { hz: 660, seconds: 0.12 },
  half: { hz: 520, seconds: 0.3 },
  end: { hz: 990, seconds: 0.6 },
  beat: { hz: 440, seconds: 0.09, quiet: 0.35 },
  up: { hz: 700, seconds: 0.14, quiet: 0.35 },
};

let context: AudioContext | undefined;
let scheduled: { oscillator: OscillatorNode; start: number }[] = [];
/** Tolerance between the wall clock and the audio clock, in seconds. */
const STARTED_TOLERANCE = 0.1;

/** Must be called from a tap, otherwise the browser keeps audio blocked. */
export async function unlockAudio(): Promise<void> {
  context ??= new AudioContext();
  if (context.state !== 'running') await context.resume();
}

export const isAudioRunning = (): boolean => context?.state === 'running';

/** `keepSounding` lets a tone that has already started ring out, e.g. when the next countdown follows at once. */
export function cancelCues(keepSounding = false): void {
  const started = keepSounding && context ? context.currentTime + STARTED_TOLERANCE : -1;
  for (const { oscillator, start } of scheduled) {
    if (start <= started) continue;
    oscillator.onended = null;
    oscillator.stop();
    oscillator.disconnect();
  }
  scheduled = scheduled.filter(({ start }) => start <= started);
}

/** Replaces all planned tones. `now` and cue times are epoch milliseconds. */
export function scheduleCues(cues: readonly Cue[], now: number, volume: number): void {
  cancelCues(true);
  if (!context || context.state !== 'running' || volume <= 0) return;
  const audio = context;
  for (const cue of cues) {
    const { hz, seconds, quiet = 1 } = TONES[cue.kind];
    const start = audio.currentTime + Math.max(0, cue.at - now) / 1000;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = hz;
    // Soft edges avoid clicks.
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume * quiet, start + 0.01);
    gain.gain.setValueAtTime(volume * quiet, start + seconds - 0.05);
    gain.gain.linearRampToValueAtTime(0, start + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.onended = () => {
      gain.disconnect();
      scheduled = scheduled.filter((other) => other.oscillator !== oscillator);
    };
    oscillator.start(start);
    oscillator.stop(start + seconds);
    scheduled.push({ oscillator, start });
  }
}
