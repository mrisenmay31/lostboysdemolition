import type { ForecastConfidence, HealthStatus } from "@/lib/profitability/types";
import { healthTone, type PillTone } from "@/components/ui";

// ============================================================
// Lost Boys Demolition — web app — v2 Task 6 Lane C: job detail
// Reskinned styling-only, estimate redesign Session 18, 2026-09-08
// (Task J1, fix round 1): does NOT use the shared `<Banner>` primitive —
// review found `Banner` sets `role="alert"` for danger/warning tones,
// which would make every at_risk/watch job render a live-region alert
// the pre-J1 `<div>` never had (a real accessibility/rendered-semantics
// regression, not just a style one). Reverted to a raw `<div>` (no
// `role`) with token classes chosen from the small `TONE_CLASSES` map
// below, keyed by the SAME `healthTone()` (@/components/ui) map `Pill`
// uses on the `/jobs` dashboard — so colors still never drift from the
// dashboard's health pills, just without Banner's `role="alert"` side
// effect. Text/markup otherwise identical to the pre-J1 version.
//
// Pure server component (props → markup, no I/O). Full-width tinted
// banner reading the job's current health at a glance. `health === null`
// covers two real cases in this data model: the job is cancelled
// (isEngineScorable excludes "cancelled" — @/lib/jobs/map.ts), OR — less
// common but still real for a scheduled/in_progress job — the engine
// simply hasn't scored it yet (e.g. no current budget version). The brief
// pairs "health null" with "cancelled" as the primary reading; this
// component still renders an honest neutral fallback for the second case
// rather than fabricating a cancellation that didn't happen.
// ============================================================

interface HealthBannerProps {
  health: HealthStatus | null;
  confidence: ForecastConfidence | null;
  leadingReason: string | null;
  cancelled: boolean;
  cancellationReason: string | null;
}

const CONFIDENCE_LABEL: Record<ForecastConfidence, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

/** Same tone→class convention as `Pill`/`Banner` (soft background + solid
 *  text/border), reproduced locally here ONLY because this component
 *  deliberately does not render through `<Banner>` — see the file header
 *  comment. Every tone `healthTone()` can return for a real `HealthStatus`
 *  (success/warning/danger) plus `neutral` for the health===null case. */
const TONE_CLASSES: Record<PillTone, string> = {
  neutral: "border-line bg-canvas-warm text-muted",
  success: "border-success bg-success-soft text-success",
  warning: "border-warning bg-warning-soft text-warning",
  danger: "border-danger bg-danger-soft text-danger",
  info: "border-info bg-info-soft text-info",
  accent: "border-accent bg-accent-soft text-accent",
};

export function HealthBanner({
  health,
  confidence,
  leadingReason,
  cancelled,
  cancellationReason,
}: HealthBannerProps) {
  if (health === null) {
    return (
      <div className={`w-full rounded-[12px] border p-3 text-sm ${TONE_CLASSES.neutral}`}>
        {cancelled
          ? `Cancelled — ${cancellationReason ?? "—"}`
          : "No health forecast available for this job yet."}
      </div>
    );
  }

  return (
    <div className={`w-full rounded-[12px] border p-3 text-sm ${TONE_CLASSES[healthTone(health)]}`}>
      <p className="font-medium">{leadingReason ?? "No leading reason recorded."}</p>
      <p className="mt-1 text-xs opacity-80">
        Confidence: {confidence ? CONFIDENCE_LABEL[confidence] : "—"}
      </p>
    </div>
  );
}
