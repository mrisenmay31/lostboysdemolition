import type { ReactNode } from "react";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Pill({tone, children})`).
 *
 * A small status/label badge — estimate status (`statusLabel()` output),
 * job health, "custom" scope-line tag (the mockup's `.tag`), etc. Each
 * tone pairs a `*-soft` background token with its matching solid-color
 * text token; `neutral` has no soft/solid pair of its own so it borrows
 * `canvas-warm`/`muted`/`line` instead. `Banner` (`./Banner.tsx`) uses the
 * SAME tone→class convention for its own, larger surface, and
 * `healthTone()` (also in `./Banner.tsx`) is the one function that decides
 * which tone a health/lifecycle status string maps to for both.
 */
export type PillTone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";

export interface PillProps {
  tone: PillTone;
  children: ReactNode;
}

export const PILL_TONE_CLASSES: Record<PillTone, string> = {
  neutral: "bg-canvas-warm text-muted",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  accent: "bg-accent-soft text-accent",
};

export function Pill({ tone, children }: PillProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
        tone === "neutral" ? "border border-line" : "",
        PILL_TONE_CLASSES[tone],
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export default Pill;
