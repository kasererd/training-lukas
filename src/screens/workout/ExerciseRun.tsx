import { useState } from 'react';
import { Dialog } from '../../components/Dialog.tsx';
import { ExerciseAnimation } from '../../components/ExerciseAnimation.tsx';
import { ExerciseInfo } from '../../components/ExerciseInfo.tsx';
import { LevelPicker } from '../../components/LevelPicker.tsx';
import { Stepper } from '../../components/Stepper.tsx';
import { TempoButton } from '../../components/TempoButton.tsx';
import { TimerBar } from '../../components/TimerBar.tsx';
import { levelText, rangeText, unitText } from '../../components/text.ts';
import { useCountdown } from '../../components/useCountdown.ts';
import { getExercise, levelOf } from '../../data/exercises.ts';
import { LEAD_SECONDS } from '../../data/warmup.ts';
import {
  type SetPosition, lastLoggedSet, nextOpenSet, plannedExercises, plannedSets, sessionPhase,
} from '../../logic/program-engine.ts';
import {
  type SetValues, type Side, buildSet, formatSet, lastSets, putSet, setupChange, sideOrder, suggestedValues, valueFields,
} from '../../logic/sets.ts';
import { cueSettings } from '../../logic/settings.ts';
import type { Reserve } from '../../logic/types.ts';
import type { WorkoutProps } from '../Workout.tsx';

type Stage =
  /** Waiting for the tap: repetitions, or an exercise on time that has not begun. */
  | { type: 'ready'; at: SetPosition }
  /** Exercise on time: getting into position, then holding. `held` has the sides done so far. */
  | { type: 'lead' | 'hold'; at: SetPosition; turn: number; held: SetValues }
  /** `next` is undefined after the very last set. */
  | { type: 'rest'; done: SetPosition; next: SetPosition | undefined };

const SIDE_NAMES: Record<Side, string> = { left: 'Links', right: 'Rechts' };
const RESERVES: readonly { value: Reserve; label: string }[] = [
  { value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3+' },
];

export function ExerciseRun({ data, program, settings, actions, session, onDone }: WorkoutProps & { onDone: () => void }) {
  const [stage, setStage] = useState<Stage>(() => {
    // After a restart the last values may not have been corrected yet, so begin with them.
    const done = lastLoggedSet(session);
    const next = nextOpenSet(session);
    return done ? { type: 'rest', done, next } : { type: 'ready', at: next! };
  });
  const [choosing, setChoosing] = useState(false);
  const timer = useCountdown(cueSettings(settings), onTimeUp);

  const planned = plannedExercises(session, settings.rests);
  const all = plannedSets(session);
  const after = (at: SetPosition) =>
    all[all.findIndex((p) => p.exerciseId === at.exerciseId && p.setIndex === at.setIndex) + 1];
  const levelFor = (id: string) => program.levels[id] ?? 1;
  const setupFor = (id: string) => levelOf(getExercise(id), levelFor(id)).setup;

  const show = (next: Stage) => {
    window.scrollTo(0, 0);
    setStage(next);
  };

  /** Saves at once with the suggested values; they can be corrected during the rest. */
  function complete(at: SetPosition, values: SetValues) {
    actions.session(putSet(session, buildSet(program, at.exerciseId, at.setIndex, values, new Date())));
    const next = after(at);
    show({ type: 'rest', done: at, next });
    if (next) timer.start(planned.find((p) => p.exercise.id === at.exerciseId)!.restSeconds);
    else timer.skip();
  }

  function sidesOf(at: SetPosition) {
    return sideOrder(at.exerciseId, levelFor(at.exerciseId), settings.weakerSide);
  }

  function lead(at: SetPosition, turn: number, held: SetValues) {
    show({ type: 'lead', at, turn, held });
    timer.start(LEAD_SECONDS);
  }

  /** One side, or the whole set, was held for `seconds`. */
  function heldFor(seconds: number) {
    if (stage.type !== 'hold') return;
    const sides = sidesOf(stage.at);
    const side = sides?.[stage.turn];
    const held: SetValues = {
      ...stage.held, [side === undefined ? 'seconds' : side === 'left' ? 'secondsLeft' : 'secondsRight']: seconds,
    };
    if (sides && stage.turn + 1 < sides.length) lead(stage.at, stage.turn + 1, held);
    else complete(stage.at, held);
  }

  function targetOf(at: SetPosition) {
    return levelOf(getExercise(at.exerciseId), levelFor(at.exerciseId)).range.max;
  }

  function onTimeUp() {
    if (stage.type === 'lead') {
      setStage({ ...stage, type: 'hold' });
      timer.start(targetOf(stage.at), true);
    } else if (stage.type === 'hold') {
      heldFor(targetOf(stage.at));
    }
  }

  /** The exercise on screen, during a rest the coming one. */
  const upcoming = stage.type === 'rest' ? stage.next : stage.at;

  const skipExercise = () => {
    if (!upcoming) return;
    const next = all.slice(all.findIndex((p) => p.exerciseId === upcoming.exerciseId)).find((p) => p.exerciseId !== upcoming.exerciseId);
    if (stage.type === 'rest') {
      setStage({ ...stage, next });
      if (!next) timer.skip();
      return;
    }
    timer.skip();
    if (next) show({ type: 'ready', at: next });
    else onDone();
  };

  const tools = upcoming && (
    <div className="actions tools">
      {getExercise(upcoming.exerciseId).levels.length > 1 && (stage.type === 'ready' || stage.type === 'rest') && (
        <button type="button" onClick={() => setChoosing(true)}>Stufe ändern</button>
      )}
      <button type="button" onClick={skipExercise}>Übung überspringen</button>
    </div>
  );
  const chooser = choosing && upcoming && (
    <Dialog title={getExercise(upcoming.exerciseId).name} onClose={() => setChoosing(false)}>
      <LevelPicker exerciseId={upcoming.exerciseId} program={program} onChange={actions.program} />
      <button type="button" className="main-button wide" onClick={() => setChoosing(false)}>Fertig</button>
    </Dialog>
  );

  if (stage.type === 'rest') {
    const { done, next } = stage;
    const set = session.sets.find((s) => s.exerciseId === done.exerciseId && s.setIndex === done.setIndex)!;
    const exercise = getExercise(done.exerciseId);
    const fields = valueFields(set.exerciseId, set.level);
    const asksReserve = next?.exerciseId !== done.exerciseId;
    const nextExercise = next && getExercise(next.exerciseId);
    const change = next && asksReserve ? setupChange(levelOf(exercise, set.level).setup, setupFor(next.exerciseId)) : [];
    return (
      <>
        <p className="muted">Satz {done.setIndex + 1} eintragen</p>
        <h1>{exercise.name}</h1>
        {fields.map((field) => (
          <Stepper
            key={field} large value={set[field] ?? 0}
            label={field.endsWith('Left') ? 'Links' : field.endsWith('Right') ? 'Rechts' : exercise.unit === 'reps' ? 'Wdh.' : 'Sek.'}
            onChange={(value) => actions.session(putSet(session, { ...set, [field]: value }))}
          />
        ))}
        {asksReserve && (
          <fieldset className="choices">
            <legend>Wie viele saubere Wiederholungen{exercise.unit === 'seconds' && ' oder Sekunden'} wären noch gegangen?</legend>
            {RESERVES.map(({ value, label }) => (
              <button
                key={value} type="button" aria-pressed={session.reserve[exercise.id] === value} aria-label={`Reserve ${label}`}
                onClick={() => actions.session({ ...session, reserve: { ...session.reserve, [exercise.id]: value } })}
              >
                {label}
              </button>
            ))}
          </fieldset>
        )}
        {nextExercise && next && (
          <section className="up-next">
            <h2>{asksReserve ? `Danach: ${nextExercise.name}` : `Danach: Satz ${next.setIndex + 1}`}</h2>
            {change.length > 0 && <p className="setup"><strong>Umbau:</strong> {change.join(', ')}</p>}
            <p>{levelText(nextExercise, program)}</p>
            <ExerciseAnimation id={nextExercise.id} name={nextExercise.name} level={levelFor(nextExercise.id)} muscles={nextExercise.muscles} />
            {tools}
          </section>
        )}
        {next ? (
          <TimerBar
            seconds={timer.seconds} ending={timer.running && timer.seconds <= 3} label={timer.running ? 'Pause' : 'Pause vorbei'}
          >
            {timer.running && <button type="button" onClick={() => timer.extend(15)}>+15 s</button>}
            <button type="button" className={timer.running ? '' : 'main-button'} onClick={() => { timer.skip(); show({ type: 'ready', at: next }); }}>
              {timer.running ? 'Überspringen' : 'Weiter'}
            </button>
          </TimerBar>
        ) : (
          <TimerBar><button type="button" className="main-button" onClick={onDone}>Zum Abschluss</button></TimerBar>
        )}
        {chooser}
      </>
    );
  }

  const { at } = stage;
  const previous = lastLoggedSet(session);
  const exercise = getExercise(at.exerciseId);
  const level = levelFor(exercise.id);
  const { range, tempo } = levelOf(exercise, level);
  const { sets } = planned.find((p) => p.exercise.id === exercise.id)!;
  const last = lastSets(session, data.sessions, exercise.id, level);
  const sides = sidesOf(at);
  const setup = setupFor(exercise.id);
  const phase = sessionPhase(session);
  const isLastSet = at.setIndex === sets - 1;
  const side = stage.type === 'ready' ? undefined : sides?.[stage.turn];

  return (
    <>
      <p className="muted">Satz {at.setIndex + 1} von {sets}</p>
      <h1>{exercise.name}</h1>
      <p>{levelText(exercise, program)}</p>
      <ExerciseAnimation id={exercise.id} name={exercise.name} level={level} muscles={exercise.muscles} />
      {stage.type === 'ready' && (
        <>
          <p className="target"><span>{rangeText(range)}</span> {unitText(exercise, level)}</p>
          {last.length > 0 && <p>Letztes Mal: {last.map(formatSet).join(', ')}</p>}
          {at.setIndex === 0 && setup.length > 0 && <p><strong>Aufbau:</strong> {setup.join(', ')}</p>}
          {sides && <p>{SIDE_NAMES[sides[0]!]} zuerst, dann ohne Pause {SIDE_NAMES[sides[1]!].toLowerCase()}.</p>}
          {isLastSet && phase && exercise.progression && (
            <p>Letzter Satz: Höre auf, wenn noch {phase.reserve} saubere Wiederholungen{exercise.unit === 'seconds' && ' oder Sekunden'} möglich wären.</p>
          )}
          <details>
            <summary>Ausführung und Hinweise</summary>
            <ExerciseInfo exercise={exercise} level={level} />
          </details>
        </>
      )}
      {stage.type === 'ready' && tempo && settings.tempoTones && settings.sound && (
        <TempoButton key={at.setIndex} tempo={tempo} reps={range.max} volume={settings.volume} />
      )}
      {tools}
      {stage.type === 'ready' && previous && (
        <button type="button" className="wide" onClick={() => show({ type: 'rest', done: previous, next: at })}>Letzten Satz ändern</button>
      )}
      {stage.type === 'ready' ? (
        <TimerBar>
          {exercise.unit === 'reps' ? (
            <button
              type="button" className="main-button"
              onClick={() => complete(at, suggestedValues(session, data.sessions, exercise.id, level, at.setIndex))}
            >
              Satz fertig
            </button>
          ) : (
            <button type="button" className="main-button" onClick={() => lead(at, 0, {})}>Satz starten</button>
          )}
        </TimerBar>
      ) : (
        <TimerBar
          seconds={timer.seconds} ending={timer.seconds <= 3}
          label={[side && SIDE_NAMES[side], stage.type === 'lead' ? 'Position einnehmen' : 'Halten'].filter(Boolean).join(': ')}
        >
          {stage.type === 'lead' ? (
            <button type="button" onClick={() => { timer.skip(); setStage({ ...stage, type: 'hold' }); timer.start(targetOf(at), true); }}>Sofort beginnen</button>
          ) : (
            <button type="button" className="main-button" onClick={() => { const held = range.max - timer.seconds; timer.skip(); heldFor(held); }}>Fertig</button>
          )}
        </TimerBar>
      )}
      {chooser}
    </>
  );
}
