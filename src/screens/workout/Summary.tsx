import { useState } from 'react';
import { TimerBar } from '../../components/TimerBar.tsx';
import { formatKg } from '../../components/text.ts';
import { getExercise, levelOf } from '../../data/exercises.ts';
import { advance, finishSession, nextOpenSet, plannedExercises, setLevel } from '../../logic/program-engine.ts';
import { type Suggestion, setsOf, suggestions } from '../../logic/progression.ts';
import { newBests } from '../../logic/records.ts';
import { formatSet } from '../../logic/sets.ts';
import type { WorkoutProps } from '../Workout.tsx';

const SUGGESTION_TITLES: Record<Suggestion['kind'], string> = {
  harder: 'Nächste Stufe', easier: 'Eine Stufe leichter', 'more-load': 'Mehr Gewicht',
};

export function Summary({ data, program, actions, session, onLeave, onContinue }: WorkoutProps & { onContinue: () => void }) {
  const [saving, setSaving] = useState(false);
  const [answers, setAnswers] = useState<Record<string, 'accepted' | 'later'>>({});
  const finished = finishSession(session, new Date());
  const counts = finished.status === 'completed';
  const offers = suggestions(finished, program, data.sessions);
  const bests = newBests(finished, data.sessions);
  const trained = plannedExercises(session).filter(({ exercise }) => setsOf(session, exercise.id).length > 0);

  const save = async () => {
    setSaving(true);
    const { note, ...rest } = finishSession(session, new Date());
    const done = { ...rest, ...(note?.trim() && { note: note.trim() }) };
    // Accepted levels are saved together with the end of the session, so they can never apply twice.
    const next = offers
      .filter((offer) => answers[offer.exerciseId] === 'accepted')
      .reduce((state, offer) => setLevel(state, offer.exerciseId, offer.level, offer.loadKg), program);
    if (await actions.finish(done, advance(next, done))) onLeave();
    else setSaving(false);
  };

  return (
    <>
      <h1>{counts ? 'Geschafft' : 'Vorzeitig beendet'}</h1>
      {!counts && (
        <p>
          Eine Einheit zählt ab drei Übungen mit je einem Satz{session.kind !== 'C' && ' (ohne die Handgelenke)'}. Diese wird als
          abgebrochen gespeichert{session.kind !== 'C' && ' und bleibt die nächste offene Einheit'}.
        </p>
      )}

      {offers.map((offer) => {
        const exercise = getExercise(offer.exerciseId);
        const answer = answers[offer.exerciseId];
        return (
          <section key={offer.exerciseId} className="card" aria-label={`Vorschlag ${exercise.name}`}>
            <p className="muted">{SUGGESTION_TITLES[offer.kind]}</p>
            <h2>{exercise.name}</h2>
            <p>
              Stufe {offer.level}: {levelOf(exercise, offer.level).text}{offer.loadKg !== undefined && ` (${formatKg(offer.loadKg)})`}
            </p>
            {offer.kind !== 'easier' && exercise.harderHint && <p><strong>{exercise.harderHint}</strong></p>}
            {answer ? <p className="muted">{answer === 'accepted' ? 'Gilt ab der nächsten Einheit' : 'Bleibt, wie es ist'}</p> : (
              <div className="actions">
                <button
                  type="button"
                  onClick={() => setAnswers({ ...answers, [offer.exerciseId]: 'accepted' })}
                >
                  Annehmen
                </button>
                <button type="button" onClick={() => setAnswers({ ...answers, [offer.exerciseId]: 'later' })}>Später</button>
              </div>
            )}
          </section>
        );
      })}

      {bests.length > 0 && (
        <section>
          <h2>Neue Bestwerte</h2>
          <ul className="notes">
            {bests.map(({ exerciseId, level, value, loadKg }) => (
              <li key={`${exerciseId}${level}`}>
                {getExercise(exerciseId).name}, Stufe {level}: {value}{getExercise(exerciseId).unit === 'seconds' && ' s'}
                {loadKg > 0 && ` mit ${formatKg(loadKg)}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {trained.length > 0 && (
        <section>
          <h2>Deine Sätze</h2>
          <dl className="results">
            {trained.map(({ exercise }) => (
              <div key={exercise.id}><dt>{exercise.name}</dt><dd>{setsOf(session, exercise.id).map(formatSet).join(', ')}</dd></div>
            ))}
          </dl>
        </section>
      )}

      <label className="note">
        Notiz (freiwillig), zum Beispiel zum Griff am Band
        <textarea rows={3} value={session.note ?? ''} onChange={(e) => actions.session({ ...session, note: e.target.value })} />
      </label>

      <TimerBar>
        {nextOpenSet(session) && <button type="button" onClick={onContinue}>Weiter trainieren</button>}
        <button type="button" className="main-button" disabled={saving} onClick={() => void save()}>Fertig</button>
      </TimerBar>
    </>
  );
}
