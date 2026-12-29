import { type PointerEvent, useState } from 'react';
import type { HistoryPoint } from '../logic/history.ts';
import { formatDate, formatKg } from './text.ts';

const WIDTH = 360;
const HEIGHT = 210;
const LEFT = 34;
const RIGHT = 14;
const TOP = 26;
const BOTTOM = 26;
/** Room a "Stufe 2" label needs. */
const LABEL_WIDTH = 50;

/** Round step so that three or four grid lines cover the values. */
function gridStep(max: number): number {
  return [1, 2, 5, 10, 15, 20, 30, 50, 100, 200, 300].find((step) => max / step <= 4) ?? 500;
}

/** Best value per session; the line breaks where the level changes, because levels cannot be compared. */
export function ProgressChart({ points, unit, label }: { points: readonly HistoryPoint[]; unit: string; label: string }) {
  const [chosen, setChosen] = useState<string>();
  const max = Math.max(1, ...points.map((p) => p.value));
  const step = gridStep(max);
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => (points.length === 1 ? (LEFT + WIDTH - RIGHT) / 2 : LEFT + 8 + (i / (points.length - 1)) * (WIDTH - LEFT - RIGHT - 16));
  const y = (value: number) => HEIGHT - BOTTOM - (value / top) * (HEIGHT - TOP - BOTTOM);
  const index = Math.max(0, chosen === undefined ? points.length - 1 : points.findIndex((p) => p.sessionId === chosen));
  const current = points[index]!;

  const changes = points.flatMap((p, i) => (i > 0 && p.level !== points[i - 1]!.level ? [{ level: p.level, x: (x(i - 1) + x(i)) / 2 }] : []));
  let labelEnd = 0;
  const labels = [{ level: points[0]!.level, x: LEFT }, ...changes].filter((item) => {
    if (item.x < labelEnd || item.x + LABEL_WIDTH > WIDTH) return false;
    labelEnd = item.x + LABEL_WIDTH;
    return true;
  });
  const line = points.map((p, i) => `${i === 0 || p.level !== points[i - 1]!.level ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');

  const choose = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * WIDTH;
    const nearest = points.reduce((best, _, i) => (Math.abs(x(i) - at) < Math.abs(x(best) - at) ? i : best), 0);
    setChosen(points[nearest]!.sessionId);
  };

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} onPointerDown={choose}>
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((value) => (
          <g key={value}>
            <line className="grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 6} y={y(value) + 4} textAnchor="end">{value}</text>
          </g>
        ))}
        {changes.map((change) => <line key={change.x} className="level-change" x1={change.x} x2={change.x} y1={TOP - 14} y2={HEIGHT - BOTTOM} />)}
        {labels.map((item) => <text key={item.x} x={item.x + 4} y={TOP - 12}>Stufe {item.level}</text>)}
        <line className="marker" x1={x(index)} x2={x(index)} y1={TOP} y2={HEIGHT - BOTTOM} />
        <path className="line" d={line} />
        {points.map((p, i) => <circle key={p.sessionId} className={i === index ? 'chosen' : ''} cx={x(i)} cy={y(p.value)} r={i === index ? 6 : 4} />)}
        <text x={LEFT} y={HEIGHT - 6}>{formatDate(points[0]!.date)}</text>
        {points.length > 1 && <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end">{formatDate(points.at(-1)!.date)}</text>}
      </svg>
      <p aria-live="polite">
        <strong>{current.value} {unit}</strong>{current.loadKg > 0 && ` mit ${formatKg(current.loadKg)}`}, Stufe {current.level}, {formatDate(current.date)}
      </p>
      <details>
        <summary>Werte als Liste</summary>
        <table>
          <thead><tr><th scope="col">Datum</th><th scope="col">Stufe</th><th scope="col">Bester Satz</th></tr></thead>
          <tbody>
            {[...points].reverse().map((p) => (
              <tr key={p.sessionId}><td>{formatDate(p.date)}</td><td>{p.level}</td><td>{p.value}{p.loadKg > 0 && ` (${formatKg(p.loadKg)})`}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
