import { animationOf } from '../animation/poses/index.ts';
import { Figure } from '../animation/renderer.tsx';
import type { MuscleUse } from '../data/muscles.ts';
import { useMediaQuery } from './useMediaQuery.ts';

interface Props {
  id: string;
  name: string;
  level?: number;
  muscles?: MuscleUse;
}

/** Animation of an exercise or warm-up station; a labelled placeholder while it is missing. */
export function ExerciseAnimation({ id, name, level = 1, muscles = { primary: [], secondary: [] } }: Props) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const data = animationOf(id, level);
  if (!data) {
    return (
      <div className="placeholder" role="img" aria-label={`${name}, Animation folgt`}>
        <strong>{name}</strong>
        <span>Animation folgt</span>
      </div>
    );
  }
  if (!reducedMotion) return <Figure data={data} muscles={muscles} label={`Animation: ${name}`} />;
  return (
    <div className="stills">
      <figure>
        <Figure data={data} muscles={muscles} label={`${name}, Startposition`} still={0} />
        <figcaption>Start</figcaption>
      </figure>
      <figure>
        <Figure data={data} muscles={muscles} label={`${name}, Endposition`} still={1} />
        <figcaption>Ende</figcaption>
      </figure>
    </div>
  );
}
