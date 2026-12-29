import { SAFETY_NOTES } from '../data/safety.ts';

export function SafetyNotes() {
  return <ul className="notes">{SAFETY_NOTES.map((note) => <li key={note}>{note}</li>)}</ul>;
}
