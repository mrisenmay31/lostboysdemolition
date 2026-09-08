import type { ReactNode } from "react";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Field({label, hint, error, htmlFor})`).
 *
 * Label + input-slot + hint-or-error, matching the mockup's `.field` block
 * (`label` 13px/600, `.hint` 12px muted). Error takes precedence over hint
 * when both are given — the two are never shown at once.
 *
 * This component does NOT clone `children` to inject `aria-describedby`
 * automatically (that would require assuming `children` is a single
 * form-control element, which isn't true for every consumer — e.g. the
 * `unit`-suffixed `Input` wraps itself in an extra `<div>`). It exposes
 * predictable ids (`${htmlFor}-hint` / `${htmlFor}-error`) instead, so a
 * caller that passes `htmlFor` can wire `aria-describedby` on its own
 * control explicitly.
 */
export interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, htmlFor, children }: FieldProps) {
  const hintId = htmlFor ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={errorId} role="alert" className="m-0 text-xs font-semibold text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="m-0 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default Field;
