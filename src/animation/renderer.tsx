import { useEffect, useMemo, useRef } from 'react';
import type { MuscleUse } from '../data/muscles.ts';
import { StaticProps } from './props.tsx';
import { type Part, buildScene } from './scene.ts';
import type { AnimationData } from './types.ts';

const FAR_SHIFT = { x: 3, y: 2 }; // far limbs peek out a little

interface FigureProps {
  data: AnimationData;
  muscles: MuscleUse;
  label: string;
  /** Index of the key shown as a still picture; omitted = animated. */
  still?: number;
}

export function Figure({ data, muscles, label, still }: FigureProps) {
  const svg = useRef<SVGSVGElement>(null);
  const scene = useMemo(() => buildScene(data, muscles), [data, muscles]);
  const { camera } = data;
  const initial = scene.pathsOf(still ?? 0);

  useEffect(() => {
    if (still !== undefined) return;
    // Paths are updated directly instead of through React to keep 60 fps on the phone.
    const nodes = scene.parts.map(({ key }) => svg.current!.querySelector(`[data-part="${key}"]`)!);
    let request = 0;
    let started: number | undefined;
    const draw = (now: number) => {
      started ??= now;
      scene.pathsAt(now - started).forEach((d, i) => nodes[i]!.setAttribute('d', d));
      request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [scene, still]);

  const paths = (wanted: (part: Part) => boolean) =>
    scene.parts.map((part, i) => wanted(part) && (
      <path key={part.key} data-part={part.key} className={part.className} d={initial[i]} />
    ));

  return (
    <svg
      ref={svg}
      className="figure"
      role="img"
      aria-label={label}
      viewBox={`${camera.x} ${-(camera.y + camera.height)} ${camera.width} ${camera.height}`}
    >
      <StaticProps data={data} />
      <g transform={`translate(${FAR_SHIFT.x} ${-FAR_SHIFT.y})`}>{paths((part) => part.far === true)}</g>
      {paths((part) => !part.far)}
    </svg>
  );
}
