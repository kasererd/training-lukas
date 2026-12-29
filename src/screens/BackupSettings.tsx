import { type ChangeEvent, useState } from 'react';
import { Dialog } from '../components/Dialog.tsx';
import { formatDate } from '../components/text.ts';
import { useBackup } from '../components/useBackup.ts';
import type { AppSettings } from '../logic/settings.ts';
import type { Session } from '../logic/types.ts';
import { type Backup, type BackupError, parseBackup } from '../storage/backup.ts';
import type { Snapshot } from '../storage/db.ts';
import type { StoreActions } from '../storage/useStore.ts';

const ERRORS: Record<BackupError, string> = {
  damaged: 'Diese Datei ist keine gültige Sicherung oder beschädigt. Es wurde nichts geändert.',
  'unknown-version': 'Diese Sicherung stammt aus einer anderen Version der App. Bitte zuerst die App aktualisieren. Es wurde nichts geändert.',
};
const EMPTY: Snapshot = { program: undefined, sessions: [], tests: [], settings: {} };

const countText = (sessions: readonly Session[]) => {
  const count = sessions.filter((s) => s.status !== 'active').length;
  return count === 1 ? '1 Einheit' : `${count} Einheiten`;
};

interface Props {
  data: Snapshot;
  settings: AppSettings;
  actions: StoreActions;
  /** Everything was replaced or deleted. */
  onReplaced: () => void;
}

type Question = { type: 'import'; backup: Backup } | { type: 'delete' | 'delete-again' };

export function BackupSettings({ data, settings, actions, onReplaced }: Props) {
  const { save, message } = useBackup(data, actions);
  const [question, setQuestion] = useState<Question>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const activeLost = data.sessions.some((s) => s.status === 'active') && ' Die angefangene Einheit geht dabei verloren.';
  const close = () => setQuestion(undefined);

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // The same file can be chosen again.
    if (!file) return;
    const result = parseBackup(await file.text().catch(() => ''));
    setError(result.ok ? undefined : ERRORS[result.error]);
    if (result.ok) setQuestion({ type: 'import', backup: result.backup });
  };

  const replace = async (next: Snapshot, keepCopy: boolean) => {
    setBusy(true);
    // Never replace data that could not be saved first.
    const safe = !keepCopy || !data.program || (await save(false));
    if (safe && (await actions.replaceAll(next))) return onReplaced();
    setBusy(false);
    close();
    setError('Das hat nicht geklappt. Es wurde nichts geändert.');
  };

  return (
    <>
      <section>
        <h2>Sicherung</h2>
        <p>Die Trainingsdaten liegen nur auf diesem Handy. Hebe die Sicherung woanders auf, zum Beispiel in einer Mail an dich selbst.</p>
        <p className="muted">Letzte Sicherung: {settings.lastBackupAt ? formatDate(new Date(settings.lastBackupAt)) : 'noch keine'}</p>
        <button type="button" className="wide" disabled={!data.program} onClick={() => void save(true)}>Sicherung erstellen</button>
        <label className="wide file-button">
          Sicherung einspielen
          <input type="file" accept=".json,application/json" onChange={(e) => void read(e)} />
        </label>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert" className="error">{error}</p>}
      </section>
      <section>
        <h2>Alles löschen</h2>
        <button type="button" className="wide" onClick={() => setQuestion({ type: 'delete' })}>Alle Daten löschen</button>
      </section>

      {question?.type === 'import' && (
        <Dialog title="Sicherung einspielen?" onClose={close}>
          <p>Die Sicherung vom {formatDate(new Date(question.backup.exportedAt))} enthält {countText(question.backup.sessions)}.</p>
          <p>Sie ersetzt alles, was jetzt in der App ist ({countText(data.sessions)}).{data.program && ' Davor wird der jetzige Stand als Datei gespeichert.'}{activeLost}</p>
          <div className="actions">
            <button type="button" onClick={close}>Abbrechen</button>
            <button type="button" disabled={busy} onClick={() => void replace(question.backup, true)}>Ersetzen</button>
          </div>
        </Dialog>
      )}
      {question?.type === 'delete' && (
        <Dialog title="Alle Daten löschen?" onClose={close}>
          <p>Gelöscht werden {countText(data.sessions)}, Testergebnisse, Stufen und Einstellungen. Ohne Sicherung lässt sich das nicht rückgängig machen.{activeLost}</p>
          <div className="actions">
            <button type="button" onClick={close}>Abbrechen</button>
            <button type="button" onClick={() => setQuestion({ type: 'delete-again' })}>Weiter</button>
          </div>
        </Dialog>
      )}
      {question?.type === 'delete-again' && (
        <Dialog title="Wirklich endgültig löschen?" onClose={close}>
          <p>Danach beginnt die App wieder beim Starttest.</p>
          <div className="actions">
            <button type="button" onClick={close}>Behalten</button>
            <button type="button" disabled={busy} onClick={() => void replace(EMPTY, false)}>Endgültig löschen</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
