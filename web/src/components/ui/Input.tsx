"use client";

import { forwardRef, type InputHTMLAttributes } from "react";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Input` — forwarded ref, 16px
 * font, 48px height, 11px radius, `inputMode` passthrough via the spread
 * `InputHTMLAttributes`; optional `unit` suffix prop renders the mockup's
 * `.unit` layout).
 *
 * 16px font is deliberate, not cosmetic: iOS Safari zooms the viewport on
 * focusing any input below 16px, which is exactly the "am I zoomed in"
 * complaint a phone-first estimate builder can't afford.
 */
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Renders the mockup's `.unit` suffix (e.g. "hrs", "loads", "$") as an
   *  absolutely-positioned label inside the field, right-padding the input
   *  so digits never run under it. */
  unit?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { unit, className = "", ...rest },
  ref,
) {
  const field = (
    <input
      ref={ref}
      className={[
        "h-[48px] w-full rounded-[11px] border border-line bg-surface text-[16px] text-ink",
        "focus:border-accent focus:outline-none",
        unit ? "pl-3 pr-[54px] font-semibold tabular-nums" : "px-3",
        className,
      ].join(" ")}
      {...rest}
    />
  );

  if (!unit) return field;

  return (
    <div className="relative">
      {field}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted"
      >
        {unit}
      </span>
    </div>
  );
});

export default Input;
