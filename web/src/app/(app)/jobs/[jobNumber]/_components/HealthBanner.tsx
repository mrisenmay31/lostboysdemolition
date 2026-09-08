import type { ForecastConfidence, HealthStatus } from "@/lib/profitability/types";
import { Banner, healthTone } from "@/components/ui";

// ============================================================
// Lost Boys Demolition — web app — v2 Task 6 Lane C: job detail
// Reskinned styling-only, estimate redesign Session 18, 2026-09-08
// (Task J1): now renders through the shared `<Banner>` primitive —
// `healthTone()` (@/components/ui) is the SAME tone map `Pill` uses on
// the `/jobs` dashboard, so this banner's colors never drift from the
// dashboard's health pills. No logic/conditional/prop change.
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

export function HealthBanner({
  health,
  confidence,
  leadingReason,
  cancelled,
  cancellationReason,
}: HealthBannerProps) {
  if (health === null) {
    return (
      <Banner tone="neutral" title={cancelled ? `Cancelled — ${cancellationReason ?? "—"}` : "No health forecast available for this job yet."} />
    );
  }

  return (
    <Banner tone={healthTone(health)} title={leadingReason ?? "No leading reason recorded."}>
      Confidence: {confidence ? CONFIDENCE_LABEL[confidence] : "—"}
    </Banner>
  );
}
