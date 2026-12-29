import type { StartKind } from '../App.tsx';
import { TestComparison } from '../components/TestComparison.tsx';
import { sessionCount, sessionTitle } from '../components/text.ts';
import { useBackup } from '../components/useBackup.ts';
import type { PreviewKind } from '../components/useNavigation.ts';
import { getExercise } from '../data/exercises.ts';
import { LAST_SESSION, NEW_ROUND_SESSION, WEEKLY_C_GOAL, WEEKLY_MAIN_GOAL } from '../data/program.ts';
import { weekStatus, weekStreak } from '../logic/calendar.ts';
import { estimateMinutes } from '../logic/duration.ts';
import { BACKUP_EVERY, sessionsWithoutBackup } from '../logic/history.ts';
import {
  allEasier, breakInfo, createExtraSession, createSession, isRoundFinished, phaseOf, startNextRound,
} from '../logic/program-engine.ts';
import { personalBests } from '../logic/records.ts';
import type { AppSettings } from '../logic/settings.ts';
import type { ProgramState } from '../logic/types.ts';
import { type Snapshot, findActive } from '../storage/db.ts';
import type { StoreActions } from '../storage/useStore.ts';

interface Props {
  data: Snapshot;
  program: ProgramState;
  settings: AppSettings;
  actions: StoreActions;
  onStart: (kind: StartKind) => void;
  onResume: (sessionId: string) => void;
  onPreview: (kind: PreviewKind) => void;
  onEnterTest: () => void;
}

export function Home(props: Props) {
  const { data, onResume } = props;
  const active = findActive(data.sessions);
  return (
    <main>
      <h1>Training</h1>
      {active ? (
        <section className="card">
          <p className="muted">Angefangen</p>
          <h2>{sessionTitle(active)}</h2>
          <p>{sessionCount(active.sessionNumber)}</p>
          <button type="button" className="main-button wide" onClick={() => onResume(active.id)}>Fortsetzen</button>
        </section>
      ) : data.program ? <ProgramCards {...props} /> : <StartTestCard {...props} />}
      {data.program && <BackupReminder {...props} />}
      {data.program && <Progress data={data} />}
    </main>
  );
}

function BackupReminder({ data, settings, actions }: Props) {
  const { save, message } = useBackup(data, actions);
  const open = sessionsWithoutBackup(data.sessions, settings.lastBackupAt);
  if (message) return <p role="status">{message}</p>;
  if (open < BACKUP_EVERY) return null;
  return (
    <section className="card">
      <h2>Sicherung fällig</h2>
      <p>{open} Einheiten sind noch in keiner Sicherung. Geht das Handy verloren, sind sie weg.</p>
      <button type="button" className="wide" onClick={() => void save(true)}>Jetzt sichern</button>
    </section>
  );
}

function StartTestCard({ onStart, onEnterTest }: Props) {
  return (
    <section className="card">
      <h2>Starttest</h2>
      <p>Er legt fest, mit welchen Stufen du beginnst: Klimmzüge, Liegestütze, Kniebeugen und Unterarmstütz, rund 20 Minuten mit Aufwärmen.</p>
      <button type="button" className="main-button wide" onClick={() => onStart('start-test')}>Starttest starten</button>
      <button type="button" className="wide" onClick={onEnterTest}>Werte sind schon bekannt</button>
    </section>
  );
}

function ProgramCards({ data, program, settings, actions, onStart, onPreview }: Props) {
  const now = new Date();
  const options = { id: 'card', now, sessions: data.sessions };
  const pause = breakInfo(data.sessions, now);
  const lastTraining = data.sessions.findLast((s) => s.status === 'completed' && s.kind !== 'C')?.startedAt ?? '';
  const extra = createExtraSession(program, 'C', options);

  if (isRoundFinished(program, data.sessions)) {
    return (
      <section className="card">
        <h2>Runde {program.round} geschafft</h2>
        <TestComparison tests={data.tests} round={program.round} />
        <p>Die neue Runde beginnt bei Einheit {NEW_ROUND_SESSION} mit deinen aktuellen Stufen. Der Verlauf bleibt erhalten.</p>
        <button type="button" className="main-button wide" onClick={() => actions.program(startNextRound(program))}>Neue Runde beginnen</button>
      </section>
    );
  }

  const next = createSession(program, options);
  const phase = phaseOf(program.nextSession);
  const isTest = program.nextSession === LAST_SESSION;
  return (
    <>
      <section className="card">
        <p className="muted">
          {sessionCount(next.sessionNumber)}{phase && ` · Phase ${phase.id}: ${phase.name}`} · rund {estimateMinutes(next, program, settings.rests)} min
        </p>
        <h2>{sessionTitle(next)}</h2>
        {pause.restDayHint && <p>Du hast {pause.days === 0 ? 'heute' : 'gestern'} schon trainiert. Ein freier Tag dazwischen ist besser.</p>}
        {next.reducedSets && <p>Nach {pause.days} Tagen Pause läuft diese Einheit mit weniger Sätzen.</p>}
        {pause.offerEasier && settings.easierAnsweredFor !== lastTraining && (
          <div className="offer">
            <p>Möchtest du nach der langen Pause alle Übungen eine Stufe leichter stellen?</p>
            <div className="actions">
              <button type="button" onClick={() => { actions.program(allEasier(program)); actions.settings({ easierAnsweredFor: lastTraining }); }}>Ja, leichter</button>
              <button type="button" onClick={() => actions.settings({ easierAnsweredFor: lastTraining })}>Nein, so lassen</button>
            </div>
          </div>
        )}
        <button type="button" className="main-button wide" onClick={() => onStart('full')}>Starten</button>
        {!isTest && (
          <>
            <button type="button" className="main-button wide" onClick={() => onStart('short')}>
              Kurzversion (rund {estimateMinutes({ ...next, mode: 'short' }, program, settings.rests)} min)
            </button>
            <button type="button" className="wide" onClick={() => onPreview('next')}>Übungen ansehen</button>
          </>
        )}
      </section>
      <section className="card">
        <p className="muted">Zusätzlich, einmal pro Woche · rund {estimateMinutes(extra, program, settings.rests)} min</p>
        <h2>{sessionTitle(extra)}</h2>
        <p>Barfuß. Geht auch am freien Tag.</p>
        <div className="actions">
          <button type="button" onClick={() => onStart('C')}>Einheit C starten</button>
          <button type="button" onClick={() => onPreview('C')}>Ansehen</button>
        </div>
      </section>
    </>
  );
}

function Progress({ data }: { data: Snapshot }) {
  const now = new Date();
  const week = weekStatus(data.sessions, now);
  const streak = weekStreak(data.sessions, now);
  const best = [...personalBests(data.sessions).values()].sort((a, b) => b.achievedAt.localeCompare(a.achievedAt))[0];
  const fields = [
    ...Array.from({ length: WEEKLY_MAIN_GOAL }, (_, i) => ({ label: 'A/B', done: i < week.main })),
    ...Array.from({ length: WEEKLY_C_GOAL }, (_, i) => ({ label: 'C', done: i < week.c })),
  ];
  return (
    <section>
      <h2>Diese Woche</h2>
      <ul className="week" aria-label="Wochenziel">
        {fields.map(({ label, done }, i) => (
          <li key={i} className={done ? 'done' : ''} aria-label={`${label} ${done ? 'erledigt' : 'offen'}`}>{done ? '✓' : label}</li>
        ))}
      </ul>
      <p>Wochen in Folge mit erreichtem Ziel: {streak}</p>
      {best && (
        <p>
          Letzter Bestwert: {getExercise(best.exerciseId).name}, Stufe {best.level}: {best.value}
          {getExercise(best.exerciseId).unit === 'seconds' ? ' s' : ' Wiederholungen'}
        </p>
      )}
    </section>
  );
}
