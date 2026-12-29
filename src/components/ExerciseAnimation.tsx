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

/** Constant, because a new object would restart the animation with every render. */
const NO_MUSCLES: MuscleUse = { primary: [], secondary: [] };

/** Animation of an exercise or warm-up station; two still pictures with reduced motion. */
export function ExerciseAnimation({ id, name, level = 1, muscles = NO_MUSCLES }: Props) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const data = animationOf(id, level);
  if (!reducedMotion) return <Figure data={data} muscles={muscles} label={`Animation: ${name}`} />;
  return (
    <div className="stills">
      <figure>
        <Figure data={data} muscles={muscles} label={`${name}, Startposition`} still={0} />
        <figcaption>Start</figcaption>
      </figure>
      <figure>
        <Figure data={data} muscles={muscles} label={`${name}, Endposition`} still={data.end} />
        <figcaption>Ende</figcaption>
      </figure>
    </div>
  );
}
