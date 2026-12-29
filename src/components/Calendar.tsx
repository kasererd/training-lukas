import { dayNumber } from '../logic/calendar.ts';
import { type DayMark, dayMarks, monthDays } from '../logic/history.ts';
import type { Session } from '../logic/types.ts';

/** Letter and name, so the kinds are not told apart by colour alone. */
const MARKS: Record<DayMark, { letter: string; name: string }> = {
  full: { letter: 'V', name: 'Volle Einheit' },
  short: { letter: 'K', name: 'Kurzversion' },
  C: { letter: 'C', name: 'Einheit C' },
  test: { letter: 'T', name: 'Test' },
  aborted: { letter: '–', name: 'Abgebrochen' },
};
const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

interface Props {
  sessions: readonly Session[];
  /** First day of the month shown. */
  month: Date;
  onMonth: (month: Date) => void;
}

export function Calendar({ sessions, month, onMonth }: Props) {
  const marks = dayMarks(sessions);
  const today = dayNumber(new Date());
  const now = new Date();
  const isCurrent = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const move = (by: number) => onMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const used = new Set(marks.values());
  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" aria-label="Voriger Monat" onClick={() => move(-1)}>‹</button>
        <h2 aria-live="polite">{month.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h2>
        <button type="button" aria-label="Nächster Monat" disabled={isCurrent} onClick={() => move(1)}>›</button>
      </div>
      <ol className="days">
        {WEEKDAYS.map((name) => <li key={name} className="weekday" aria-hidden="true">{name}</li>)}
        {monthDays(month.getFullYear(), month.getMonth()).map((date, i) => {
          if (!date) return <li key={i} aria-hidden="true" />;
          const mark = marks.get(dayNumber(date));
          return (
            <li
              key={i} className={`day ${mark ?? ''} ${dayNumber(date) === today ? 'today' : ''}`}
              aria-label={mark && `${date.getDate()}. ${MARKS[mark].name}`}
            >
              {date.getDate()}<span>{mark && MARKS[mark].letter}</span>
            </li>
          );
        })}
      </ol>
      {used.size > 0 && (
        <p className="legend">
          {(Object.keys(MARKS) as DayMark[]).filter((mark) => used.has(mark)).map((mark) => (
            <span key={mark}><b className={`day ${mark}`}>{MARKS[mark].letter}</b> {MARKS[mark].name}</span>
          ))}
        </p>
      )}
    </div>
  );
}
