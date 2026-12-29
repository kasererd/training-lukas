import { BODY_BACK, BODY_FRONT, type BodyView } from '../data/muscle-map.ts';
import { MUSCLE_NAMES, type MuscleId, type MuscleUse, highlightOf } from '../data/muscles.ts';

function Body({ view, use, label }: { view: BodyView; use: MuscleUse; label: string }) {
  return (
    <figure>
      <svg viewBox="180 50 664 1440" role="img" aria-label={`Muskelkarte ${label}`}>
        {view.outline.map((d, i) => <path key={i} className="map-body" d={d} />)}
        {view.muscles.map(({ id, d }, i) => (
          <path key={i} className={`map-muscle ${(id && highlightOf(use, id)) ?? ''}`} d={d} />
        ))}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

const names = (ids: readonly MuscleId[]) => ids.map((id) => MUSCLE_NAMES[id]).join(', ');

export function MuscleMap({ use }: { use: MuscleUse }) {
  return (
    <div className="muscle-map">
      <Body view={BODY_FRONT} use={use} label="Vorne" />
      <Body view={BODY_BACK} use={use} label="Hinten" />
      <dl>
        <dt><span className="swatch primary" />Hauptmuskeln</dt>
        <dd>{names(use.primary)}</dd>
        <dt><span className="swatch secondary" />Helfen mit</dt>
        <dd>{names(use.secondary)}</dd>
      </dl>
    </div>
  );
}
