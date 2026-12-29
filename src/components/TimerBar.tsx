import type { ReactNode } from 'react';
import { formatTime } from '../logic/timer.ts';

/** Fixed bar at the bottom with the large time and the main buttons. */
export function TimerBar({ seconds, ending = false, label, children }: {
  /** Omitted = no time shown. */
  seconds?: number;
  ending?: boolean;
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className="timer-bar">
      {label && <p className="timer-label">{label}</p>}
      {seconds !== undefined && (
        <output className={`time ${ending ? 'ending' : ''}`} role="timer" aria-label="Zeit">{formatTime(seconds)}</output>
      )}
      <div className="actions">{children}</div>
    </div>
  );
}
