interface Props {
  label: string;
  value: number;
  step?: number;
  /** Large numbers for values entered during training. */
  large?: boolean;
  unit?: string;
  onChange: (value: number) => void;
}

/** Number with minus and plus; tapping the number allows typing. */
export function Stepper({ label, value, step = 1, large = false, unit, onChange }: Props) {
  const set = (next: number) => onChange(Math.min(999, Math.max(0, next)));
  return (
    <div className={`stepper ${large ? 'large' : ''}`} role="group" aria-label={label}>
      <span className="stepper-label">{label}{unit && <small>{unit}</small>}</span>
      <button type="button" aria-label={`${label}: weniger`} onClick={() => set(value - step)}>−</button>
      <input
        type="number"
        inputMode={step % 1 === 0 ? 'numeric' : 'decimal'}
        aria-label={label}
        min={0}
        step={step}
        value={String(value)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const typed = Number(e.target.value);
          if (Number.isFinite(typed)) set(step % 1 === 0 ? Math.round(typed) : typed);
        }}
      />
      <button type="button" aria-label={`${label}: mehr`} onClick={() => set(value + step)}>+</button>
    </div>
  );
}
