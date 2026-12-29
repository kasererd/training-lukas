import { useState } from 'react';
import { Dialog } from '../components/Dialog.tsx';
import { Stepper } from '../components/Stepper.tsx';
import { formatDate, sessionCount, sessionTitle } from '../components/text.ts';
import { EXERCISES, getExercise } from '../data/exercises.ts';
import { trainedAt } from '../logic/calendar.ts';
import { setsOf } from '../logic/progression.ts';
import { putSet, valueFields } from '../logic/sets.ts';
import type { Session } from '../logic/types.ts';
import type { Snapshot } from '../storage/db.ts';
import type { StoreActions } from '../storage/useStore.ts';
import { TestValuesForm } from './TestValuesForm.tsx';

interface Props {
  data: Snapshot;
  session: Session;
  actions: StoreActions;
  onBack: () => void;
}

/** Past session: correct the values or delete it. Best values follow by themselves. */
export function SessionDetails({ data, session, actions, onBack }: Props) {
  const savedTest = data.tests.find((t) => t.sessionId === session.id);
  const [draft, setDraft] = useState(session);
  const [test, setTest] = useState(savedTest);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const changed = draft !== session || test !== savedTest;
  const trained = EXERCISES.filter(({ id }) => setsOf(draft, id).length > 0);

  const run = async (action: Promise<boolean>) => {
    setSaving(true);
    if (await action) onBack();
    else setSaving(false);
  };
  const save = () => {
    const { note, ...rest } = draft;
    return run(actions.correct({ ...rest, ...(note?.trim() && { note: note.trim() }) }, test));
  };

  return (
    <main className="with-bar">
      <button type="button" className="back" onClick={onBack}>Zurück</button>
      <h1>{sessionTitle(session)}</h1>
      <p className="muted">
        {[formatDate(trainedAt(session)), sessionCount(session.sessionNumber), session.status === 'aborted' && 'abgebrochen'].filter(Boolean).join(' · ')}
      </p>
      {test && <TestValuesForm values={test} onChange={(values) => setTest({ ...test, ...values })} />}
      {trained.map(({ id, name, unit }) => (
        <section key={id} aria-label={name}>
          <h2>{name}</h2>
          {setsOf(draft, id).map((set) => valueFields(id, set.level).map((field) => (
            <Stepper
              key={`${set.setIndex}${field}`} value={set[field] ?? 0} unit={unit === 'seconds' ? 'Sek.' : 'Wdh.'}
              label={`Satz ${set.setIndex + 1}${field.endsWith('Left') ? ' links' : field.endsWith('Right') ? ' rechts' : ''}`}
              onChange={(value) => setDraft(putSet(draft, { ...set, [field]: value }))}
            />
          )))}
          <p className="muted">Stufe {setsOf(draft, id).map((s) => s.level).filter((level, i, all) => all.indexOf(level) === i).join(', ')}{getExercise(id).progression ? '' : ' (ohne Bestwerte)'}</p>
        </section>
      ))}
      <label className="note">
        Notiz
        <textarea rows={3} value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
      </label>
      <button type="button" className="wide" onClick={() => setAsking(true)}>Einheit löschen</button>
      <div className="timer-bar">
        <button type="button" className="main-button wide" disabled={!changed || saving} onClick={() => void save()}>Änderungen speichern</button>
      </div>
      {asking && (
        <Dialog title="Einheit löschen?" onClose={() => setAsking(false)}>
          <p>
            {sessionTitle(session)} vom {formatDate(trainedAt(session))} wird endgültig gelöscht{savedTest && ', auch das Testergebnis'}.
            Bestwerte werden neu berechnet, die nächste offene Einheit bleibt gleich.
          </p>
          <div className="actions">
            <button type="button" onClick={() => setAsking(false)}>Behalten</button>
            <button type="button" disabled={saving} onClick={() => void run(actions.removeSession(session.id))}>Löschen</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
