/** Shown on the main screens only: never reload during training. */
export function UpdateNotice({ onUpdate }: { onUpdate: () => void }) {
  return (
    <div className="notice" role="status">
      <span>Neue Version verfügbar</span>
      <button type="button" onClick={onUpdate}>Aktualisieren</button>
    </div>
  );
}
