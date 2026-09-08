"use client";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `ChipGroup({options, value|values,
 * onChange, multi})` — 38px chips, `aria-pressed`; a `dashed` option flag
 * for the "+ Add … as custom" chip).
 *
 * Backs three different mockup usages with one component: the scope
 * library (`multi`, plus a `dashed` "+ Add '<query>' as a custom line"
 * chip that is never shown pressed), the profit-margin picker (single-
 * select, plus a "Other…" chip), and the quote-reason chips (single-
 * select). `onChange` receives the single value in single mode and the
 * full next values array in multi mode — callers already know which mode
 * they asked for, so this is not narrowed further with a discriminated
 * union (that would need a generic type argument at every call site for
 * little benefit here).
 */
export interface ChipOption<T extends string = string> {
  value: T;
  label: string;
  /** The mockup's `.lib .chip.add` treatment: dashed accent border, accent
   *  text, and never rendered as pressed even if its value happens to be
   *  selected. */
  dashed?: boolean;
}

export interface ChipGroupProps<T extends string = string> {
  /** Single-select mode: the one selected value (or `null`/`undefined` for none). */
  value?: T | null;
  /** Multi-select mode: the selected values. */
  values?: T[];
  options: ChipOption<T>[];
  onChange: (next: T | T[]) => void;
  multi?: boolean;
  ariaLabel?: string;
}

export function ChipGroup<T extends string = string>({
  value,
  values,
  options,
  onChange,
  multi = false,
  ariaLabel,
}: ChipGroupProps<T>) {
  const selected = multi ? (values ?? []) : value != null ? [value] : [];

  function handleClick(v: T) {
    if (!multi) {
      onChange(v);
      return;
    }
    const current = values ?? [];
    onChange(current.includes(v) ? current.filter((x) => x !== v) : [...current, v]);
  }

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const pressed = !option.dashed && selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => handleClick(option.value)}
            className={[
              "h-[38px] rounded-full border px-[13px] text-sm font-semibold transition-colors",
              option.dashed
                ? "border-dashed border-line bg-surface text-accent"
                : pressed
                  ? "border-ink bg-ink text-surface"
                  : "border-line bg-surface text-ink-soft",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default ChipGroup;
