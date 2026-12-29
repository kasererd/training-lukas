import { useEffect, useState } from 'react';
import { ExerciseAnimation } from '../../components/ExerciseAnimation.tsx';
import { TimerBar } from '../../components/TimerBar.tsx';
import { useCountdown } from '../../components/useCountdown.ts';
import { type Exercise, levelOf } from '../../data/exercises.ts';
import { SHORT_WARMUP_SECONDS } from '../../data/program.ts';
import { CHANGE_SECONDS, JUMPING_JACKS, STATION_SECONDS, WARMUP, type WarmupStation } from '../../data/warmup.ts';
import { type AppSettings, cueSettings } from '../../logic/settings.ts';
import type { ProgramState } from '../../logic/types.ts';

interface Props {
  short: boolean;
  settings: AppSettings;
  program: ProgramState;
  /** First exercise afterwards; undefined for tests. */
  first: Exercise | undefined;
  onDone: () => void;
}

/** Stations run by themselves: a short change, then the station. */
export function Warmup({ short, settings, program, first, onDone }: Props) {
  const stations = short ? [JUMPING_JACKS] : WARMUP;
  const [index, setIndex] = useState(0);
  const [changing, setChanging] = useState(true);

  const begin = (next: number, change: boolean) => {
    if (next >= stations.length) return onDone();
    setIndex(next);
    setChanging(change);
    timer.start(change ? CHANGE_SECONDS : short ? SHORT_WARMUP_SECONDS : STATION_SECONDS, !change);
  };
  const timer = useCountdown(cueSettings(settings), () => (changing ? begin(index, false) : begin(index + 1, true)));
  // Runs once: the tap on "Starten" also starts the first station.
  useEffect(() => begin(0, true), []);

  const shown = (station: WarmupStation) => (settings.quietWarmup && station.quiet) || station;
  const station = stations[index]!;
  const next = stations[index + 1];
  const setup = first && levelOf(first, program.levels[first.id] ?? 1).setup;
  return (
    <>
      <p className="muted">Aufwärmen, Station {index + 1} von {stations.length}</p>
      <h1>{shown(station).name}</h1>
      <ExerciseAnimation id={shown(station).id} name={shown(station).name} />
      {shown(station).hint && <p>{shown(station).hint}</p>}
      {station.stance && <p><strong>Fußstand:</strong> {station.stance}</p>}
      {next && <p className="up-next"><strong>Danach:</strong> {shown(next).name}</p>}
      {!next && first && (
        <p className="up-next"><strong>Danach:</strong> {first.name}{setup && setup.length > 0 && `. Aufbau: ${setup.join(', ')}`}</p>
      )}
      <TimerBar seconds={timer.seconds} ending={!changing && timer.seconds <= 3} label={changing ? 'Gleich geht es los' : undefined}>
        <button type="button" onClick={() => { timer.skip(); begin(index + 1, true); }}>Station überspringen</button>
        {!short && <button type="button" onClick={() => { timer.skip(); onDone(); }}>Aufwärmen beenden</button>}
      </TimerBar>
    </>
  );
}
