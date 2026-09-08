"use client";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `ChipGroup({options, value|values,
 * onChange, multi})` — 38px chips, `aria-pressed`; a `dashed` option flag
 * for the "+ Add … as custom" chip).
 *
 * Backs three different mockup usages with one component: the scope
 * library (`multi`, plus a `dashed` "+ Add '<query>' as a custom line"
 * chip), the profit-margin picker (single-select, plus a "Other…" chip),
 * and the quote-reason chips (single-select). `onChange` receives the
 * single value in single mode and the full next values array in multi
 * mode — callers already know which mode they asked for, so this is not
 * narrowed further with a discriminated union (that would need a generic
 * type argument at every call site for little benefit here).
 *
 * Fix round 1 (review finding): a `dashed` option is an ACTION chip, not a
 * selectable one (mockup: clicking "+ Add '<query>' as a custom line" adds
 * a scope line and clears the search box — it doesn't toggle membership in
 * a selection set). Clicking a dashed option therefore always calls
 * `onChange(option.value)` with the bare value, in BOTH single and multi
 * mode, and it is never toggled into `values`, never shown pressed, and
 * never given `aria-pressed` (a toggle-state attribute a plain action
 * button shouldn't carry).
 */
export interface ChipOption<T extends string = string> {
  value: T;
  label: string;
  /** The mockup's `.lib .chip.add` treatment: dashed accent border, accent
   *  text. Marks this option as an ACTION chip rather than a selectable
   *  one — see the file header comment. */
  dashed?: boolean;
  /** Final fix wave (Session 20, 2026-09-08, final-review.md Minor #4):
   *  renders a native `disabled` button — no click, dimmed — for a chip
   *  that's visible but not currently actionable (ScopePicker's "+ Add …
   *  as custom" chip while the typed text contains a currency amount).
   *  A disabled option is inert regardless of `dashed`/selection state;
   *  `resolveChipClick` is never reached for it since the button itself
   *  never fires `onClick`. */
  disabled?: boolean;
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

/**
 * Pure decision logic for one chip click, extracted so it's testable
 * without mounting the component (no jsdom in this repo).
 *
 * - A `dashed` (action) option always resolves to its bare value,
 *   regardless of mode or current selection.
 * - Single-select mode: any click resolves to that option's value.
 * - Multi-select mode: toggles the value in/out of `selectedValues`.
 */
export function resolveChipClick<T extends string = string>(
  option: ChipOption<T>,
  selectedValues: T[],
  multi: boolean,
): T | T[] {
  if (option.dashed) return option.value;
  if (!multi) return option.value;
  return selectedValues.includes(option.value)
    ? selectedValues.filter((v) => v !== option.value)
    : [...selectedValues, option.value];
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

  function handleClick(option: ChipOption<T>) {
    onChange(resolveChipClick(option, values ?? [], multi));
  }

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const pressed = !option.dashed && selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            disabled={option.disabled}
            aria-pressed={option.dashed ? undefined : pressed}
            onClick={() => handleClick(option)}
            className={[
              "h-[38px] rounded-full border px-[13px] text-sm font-semibold transition-colors",
              option.disabled
                ? "cursor-not-allowed border-dashed border-line bg-surface text-muted opacity-60"
                : option.dashed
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
