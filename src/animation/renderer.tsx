import { useEffect, useMemo, useRef } from 'react';
import { type MuscleUse, highlightOf } from '../data/muscles.ts';
import { type Frame, frameAt } from './frame.ts';
import { RING_RADIUS, StaticProps } from './props.tsx';
import {
  type LimbName, SIDE_MUSCLES, footPath, handPath, headPath, limbPath, musclePath, neckPath,
} from './shapes.ts';
import { polar } from './skeleton.ts';
import { progressAt } from './timeline.ts';
import type { AnimationData } from './types.ts';

interface Part {
  key: string;
  className: string;
  d: (frame: Frame, tension: number) => string;
}

const FAR_SHIFT = { x: 3, y: 2 }; // far limbs peek out a little

const strapPath = ({ strap }: Frame) => {
  const top = polar(strap.grip, strap.angle + 180, 2 * RING_RADIUS);
  return `M${strap.anchor.x} ${-strap.anchor.y}L${top.x.toFixed(1)} ${(-top.y).toFixed(1)}`;
};
const ringPath = ({ strap }: Frame) => {
  const c = polar(strap.grip, strap.angle + 180, RING_RADIUS);
  const r = RING_RADIUS;
  return `M${(c.x - r).toFixed(1)} ${(-c.y).toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
};

function limbParts(limb: LimbName, layer: 'near' | 'far', use: MuscleUse): Part[] {
  return [
    { key: `${layer}-${limb}`, className: `body ${layer}`, d: ({ skeleton }) => limbPath(limb, skeleton[limb]) },
    ...SIDE_MUSCLES.filter((patch) => patch.limb === limb).map((patch): Part => {
      const highlight = highlightOf(use, patch.id);
      return {
        key: `${layer}-${patch.id}`,
        className: `muscle ${layer} ${highlight ?? ''}`,
        d: ({ skeleton }, tension) => musclePath(patch, skeleton[limb], highlight ? tension : 0),
      };
    }),
  ];
}

/** Drawing order from back to front. */
function buildParts(use: MuscleUse): { far: Part[]; near: Part[] } {
  const layerParts = (layer: 'near' | 'far') => ({
    leg: [
      { key: `${layer}-foot`, className: `body ${layer}`, d: ({ skeleton }: Frame) => footPath(skeleton) },
      ...limbParts('shank', layer, use),
      ...limbParts('thigh', layer, use),
    ],
    arm: [
      { key: `${layer}-strap`, className: `strap ${layer}`, d: strapPath },
      { key: `${layer}-ring`, className: `ring ${layer}`, d: ringPath },
      {
        // Dark rim so that the arm stands out from the torso behind it.
        key: `${layer}-arm-rim`,
        className: 'rim',
        d: ({ skeleton }: Frame) =>
          limbPath('upperArm', skeleton.upperArm) + limbPath('forearm', skeleton.forearm) + handPath(skeleton),
      },
      ...limbParts('forearm', layer, use),
      ...limbParts('upperArm', layer, use),
      { key: `${layer}-hand`, className: `body ${layer}`, d: ({ skeleton }: Frame) => handPath(skeleton) },
    ],
  });
  const far = layerParts('far');
  const near = layerParts('near');
  return {
    far: [...far.leg, ...far.arm],
    near: [
      { key: 'neck', className: 'body near', d: ({ skeleton }) => neckPath(skeleton) },
      { key: 'head', className: 'body near', d: ({ skeleton }) => headPath(skeleton) },
      ...near.leg,
      ...limbParts('torso', 'near', use),
      ...near.arm,
    ],
  };
}

interface FigureProps {
  data: AnimationData;
  muscles: MuscleUse;
  label: string;
  /** Fixed progress 0..1 for a still picture; omitted = animated. */
  still?: number;
}

export function Figure({ data, muscles, label, still }: FigureProps) {
  const svg = useRef<SVGSVGElement>(null);
  const parts = useMemo(() => buildParts(muscles), [muscles]);
  const { camera } = data;
  const initial = frameAt(data, still ?? 0);

  useEffect(() => {
    if (still !== undefined) return;
    // Paths are updated directly instead of through React to keep 60 fps on the phone.
    const all = [...parts.far, ...parts.near];
    const nodes = all.map(({ key }) => svg.current!.querySelector(`[data-part="${key}"]`)!);
    let request = 0;
    let started: number | undefined;
    const draw = (now: number) => {
      started ??= now;
      const progress = progressAt(data, now - started);
      const frame = frameAt(data, progress);
      all.forEach((part, i) => nodes[i]!.setAttribute('d', part.d(frame, progress)));
      request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [data, parts, still]);

  const paths = (list: Part[]) =>
    list.map((part) => (
      <path key={part.key} data-part={part.key} className={part.className} d={part.d(initial, still ?? 0)} />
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
      <g transform={`translate(${FAR_SHIFT.x} ${-FAR_SHIFT.y})`}>{paths(parts.far)}</g>
      {paths(parts.near)}
    </svg>
  );
}
