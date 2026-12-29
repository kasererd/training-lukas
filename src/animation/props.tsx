import type { AnimationData } from './types.ts';

const MAT_HEIGHT = 1.5;
const WALL_HEIGHT = 230;

/** Floor, wall, mat and boxes; they do not move. */
export function StaticProps({ data }: { data: AnimationData }) {
  const { view, camera, props: { boxes = [], mat, wall, floorDepth = 0 } } = data;
  return (
    <>
      {!view.endsWith('top') && <rect className="floor" x={camera.x} y={-floorDepth} width={camera.width} height={floorDepth - camera.y} />}
      {wall !== undefined && <rect className="floor" x={camera.x} y={-WALL_HEIGHT} width={wall - camera.x} height={WALL_HEIGHT} />}
      {mat && <rect className="mat" x={mat.x} y={0} width={mat.width} height={MAT_HEIGHT * 1.6} rx={1} />}
      {boxes.map(({ x, width, height }) => (
        <g key={x} className="box">
          <rect x={x} y={-height} width={width} height={height} rx={1.5} />
          <rect className="box-grip" x={x + width / 2 - 7} y={-height + 9} width={14} height={4} rx={2} />
        </g>
      ))}
    </>
  );
}
