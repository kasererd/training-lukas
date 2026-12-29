import type { AnimationData } from './types.ts';

export const RING_RADIUS = 11;

/** Floor and box; they do not move. */
export function StaticProps({ data }: { data: AnimationData }) {
  const { camera, contacts, props } = data;
  return (
    <>
      <rect className="floor" x={camera.x} y={0} width={camera.width} height={-camera.y} />
      {props.boxHeight && (
        <g className="box">
          <rect x={contacts.heel.x - 30} y={-props.boxHeight} width={40} height={props.boxHeight} rx={1.5} />
          <rect className="box-grip" x={contacts.heel.x - 17} y={-props.boxHeight + 9} width={14} height={4} rx={2} />
        </g>
      )}
    </>
  );
}
