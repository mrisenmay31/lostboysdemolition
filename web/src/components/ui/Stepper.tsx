"use client";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Stepper({steps, current,
 * onSelect?})` — 4px bars: done = success, current = accent, todo = line;
 * labels uppercase 11px).
 *
 * The mockup's `.steps`/`.step` row (Job / Client / Financial / Review).
 * `current` is 0-based, matching the mockup's `data-i` indices. Rendered
 * as `<button>`s throughout (even the todo/done ones) so `onSelect` can
 * make any step jump-to-able; when `onSelect` is omitted the buttons are
 * `disabled` rather than swapped for a non-interactive element, so the
 * bars still read as a `role="group"` of steps either way.
 */
export interface StepperProps {
  steps: string[];
  /** 0-based index of the current step. */
  current: number;
  onSelect?: (index: number) => void;
}

export function Stepper({ steps, current, onSelect }: StepperProps) {
  return (
    <div
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}
      role="group"
      aria-label="Progress"
    >
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        const barClass =
          state === "done" ? "bg-success" : state === "current" ? "bg-accent" : "bg-line";
        const textClass = state === "current" ? "text-ink" : "text-muted";
        return (
          <button
            key={label}
            type="button"
            disabled={!onSelect}
            onClick={onSelect ? () => onSelect(i) : undefined}
            aria-current={state === "current" ? "step" : undefined}
            className={[
              "grid justify-items-center gap-1.5 border-0 bg-transparent p-0",
              "text-[11px] font-bold uppercase tracking-[0.04em]",
              onSelect ? "cursor-pointer" : "disabled:cursor-default",
              textClass,
            ].join(" ")}
          >
            <span className={["h-[4px] w-full rounded-full", barClass].join(" ")} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

export default Stepper;
