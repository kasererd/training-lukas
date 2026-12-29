import { Figure } from '../animation/renderer.tsx';
import type { AnimationData } from '../animation/types.ts';
import type { MuscleUse } from '../data/muscles.ts';
import { useMediaQuery } from './useMediaQuery.ts';

export function ExerciseAnimation({ data, muscles, name }: { data: AnimationData; muscles: MuscleUse; name: string }) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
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
