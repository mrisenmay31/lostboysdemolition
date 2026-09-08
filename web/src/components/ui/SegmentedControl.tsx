"use client";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `SegmentedControl({options,
 * value, onChange, ariaLabel})` — 44px, `aria-pressed`).
 *
 * Two-or-more-way exclusive choice, matching the mockup's `.seg` (Job
 * type: Residential/Commercial; Client type: Homeowner/Contractor). Each
 * segment is its own `<button aria-pressed>` inside a `role="group"`
 * container — same pattern as `ChipGroup` in single-select mode, just
 * styled as a bordered strip instead of separate pill chips.
 */
export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid overflow-hidden rounded-[11px] border border-line"
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
    >
      {options.map((option, i) => {
        const pressed = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(option.value)}
            className={[
              "h-[44px] font-semibold",
              i > 0 ? "border-l border-line" : "",
              pressed ? "bg-ink text-surface" : "bg-surface text-muted",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
