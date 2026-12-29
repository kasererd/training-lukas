import { useRegisterSW } from 'virtual:pwa-register/react';

/** `blocked` hides the notice while a countdown runs: never reload during training. */
export function UpdateNotice({ blocked }: { blocked: boolean }) {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh || blocked) return null;
  return (
    <div className="notice" role="status">
      <span>Neue Version verfügbar</span>
      <button type="button" onClick={() => void updateServiceWorker()}>Aktualisieren</button>
    </div>
  );
}
