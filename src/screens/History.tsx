import { Calendar } from '../components/Calendar.tsx';
import { ProgressChart } from '../components/ProgressChart.tsx';
import { TestComparison } from '../components/TestComparison.tsx';
import { formatDate, formatKg, sessionCount, sessionTitle } from '../components/text.ts';
import { EXERCISES, getExercise, levelOf } from '../data/exercises.ts';
import { TEST_STEPS } from '../data/program.ts';
import { trainedAt } from '../logic/calendar.ts';
import { exercisePoints, pastSessions } from '../logic/history.ts';
import { personalBests } from '../logic/records.ts';
import type { TestResult } from '../logic/types.ts';
import type { Snapshot } from '../storage/db.ts';

/** Kept outside, so it is still there after looking at a session. */
export interface HistoryView {
  month: Date;
  exerciseId?: string;
}

interface Props {
  data: Snapshot;
  view: HistoryView;
  onView: (view: HistoryView) => void;
  onOpen: (sessionId: string) => void;
}

export function History({ data, view, onView, onOpen }: Props) {
  const { month } = view;
  const past = pastSessions(data.sessions);
  const inMonth = past.filter((s) => {
    const date = trainedAt(s);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  }).reverse();
  return (
    <main>
      <h1>Verlauf</h1>
      <Calendar sessions={data.sessions} month={month} onMonth={(next) => onView({ ...view, month: next })} />
      {inMonth.length === 0 ? <p className="muted">In diesem Monat gibt es keine Einheiten.</p> : (
        <ul className="exercise-list" aria-label="Einheiten im Monat">
          {inMonth.map((session) => (
            <li key={session.id}>
              <button type="button" onClick={() => onOpen(session.id)}>
                <strong>{sessionTitle(session)}</strong>
                <span>
                  {[formatDate(trainedAt(session)), sessionCount(session.sessionNumber), session.status === 'aborted' && 'abgebrochen'].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <ExerciseProgress data={data} view={view} onView={onView} />
      <Tests tests={data.tests} />
    </main>
  );
}

function ExerciseProgress({ data, view, onView }: Pick<Props, 'data' | 'view' | 'onView'>) {
  const bests = [...personalBests(data.sessions.filter((s) => s.status !== 'active')).values()];
  const trained = EXERCISES.filter(({ id }) => bests.some((b) => b.exerciseId === id));
  if (trained.length === 0) return null;
  const exercise = trained.find(({ id }) => id === view.exerciseId) ?? trained[0]!;
  const unit = exercise.unit === 'reps' ? 'Wdh.' : 's';
  return (
    <section>
      <h2>Übungen</h2>
      <label className="select">
        Übung
        <select value={exercise.id} onChange={(e) => onView({ ...view, exerciseId: e.target.value })}>
          {trained.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <p className="muted">Bester Satz je Einheit{exercise.perSide && ', bei einseitigen Stufen die schwächere Seite'}</p>
      <ProgressChart key={exercise.id} points={exercisePoints(data.sessions, exercise.id)} unit={unit} label={`Verlauf ${exercise.name}`} />
      <h3>Bestwerte je Stufe</h3>
      <dl className="results">
        {bests.filter((b) => b.exerciseId === exercise.id).sort((a, b) => b.level - a.level).map((best) => (
          <div key={best.level}>
            <dt>Stufe {best.level}: {levelOf(getExercise(best.exerciseId), best.level).text}</dt>
            <dd>{best.value} {unit}{best.loadKg > 0 && ` mit ${formatKg(best.loadKg)}`} am {formatDate(new Date(best.achievedAt))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Tests({ tests }: { tests: readonly TestResult[] }) {
  const start = tests.findLast((t) => t.type === 'start');
  const finals = tests.filter((t) => t.type === 'final').sort((a, b) => b.round - a.round);
  if (!start && finals.length === 0) return null;
  return (
    <section>
      <h2>Tests</h2>
      {finals.map((final) => (
        <div key={final.round}>
          <h3>Runde {final.round}, {formatDate(new Date(final.date))}</h3>
          <TestComparison tests={tests} round={final.round} />
        </div>
      ))}
      {finals.length === 0 && start && (
        <>
          <p className="muted">Starttest am {formatDate(new Date(start.date))}. Der Vergleich erscheint nach dem Abschlusstest.</p>
          <dl className="results">
            {TEST_STEPS.map(({ key, name }) => <div key={key}><dt>{name}</dt><dd>{start[key]}</dd></div>)}
          </dl>
        </>
      )}
    </section>
  );
}
