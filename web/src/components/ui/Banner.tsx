import type { ReactNode } from "react";
import { PILL_TONE_CLASSES, type PillTone } from "./Pill";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": "export a `healthTone(health:
 * string): PillTone` helper — ONE map shared by pills and banners").
 *
 * `healthTone` is the single source of truth for "what tone does this
 * status string render as", used identically by `<Pill tone={healthTone(x)}>`
 * and `<Banner tone={healthTone(x)}>` so the two never drift into different
 * color decisions for the same status. The mapping below is the one this
 * lane was handed verbatim by the plan/brief:
 *   on_track | healthy   -> success
 *   at_risk  | watch     -> warning
 *   over_budget | critical -> danger
 *   unknown  | pending   -> neutral
 *   anything else        -> neutral
 *
 * ⚠️ Note for whichever lane reskins `/jobs` (J1) or reviews this: the
 * live `HealthStatus` enum today (`@/lib/profitability/types.ts`) is only
 * `"on_track" | "watch" | "at_risk"`, and the CURRENT `/jobs` and job-
 * detail pages render `at_risk` as the most severe tier (danger/red), with
 * `watch` as the middle tier (warning/amber) — i.e. today's app treats
 * `at_risk` as more severe than `watch`, not the same tone. This map
 * intentionally follows the brief's literal instruction (`at_risk` and
 * `watch` share one tone: warning) rather than the pre-existing `/jobs`
 * color scheme; reconciling that difference is J1's decision to make when
 * it reskins those pages onto this primitive, not this lane's to resolve.
 */
const HEALTH_TONE_MAP: Record<string, PillTone> = {
  on_track: "success",
  healthy: "success",
  at_risk: "warning",
  watch: "warning",
  over_budget: "danger",
  critical: "danger",
  unknown: "neutral",
  pending: "neutral",
};

export function healthTone(health: string): PillTone {
  return HEALTH_TONE_MAP[health] ?? "neutral";
}

/**
 * A full-width tinted callout — larger sibling of `Pill`, same tone
 * convention (soft background + solid-color text/border). Used for
 * page-level status messaging (job health banner, reconciliation
 * warnings) rather than an inline badge.
 */
export interface BannerProps {
  tone: PillTone;
  title: ReactNode;
  children?: ReactNode;
}

const BANNER_BORDER_CLASSES: Record<PillTone, string> = {
  neutral: "border-line",
  success: "border-success",
  warning: "border-warning",
  danger: "border-danger",
  info: "border-info",
  accent: "border-accent",
};

export function Banner({ tone, title, children }: BannerProps) {
  return (
    <div
      role={tone === "danger" || tone === "warning" ? "alert" : undefined}
      className={[
        "rounded-[12px] border px-4 py-3",
        PILL_TONE_CLASSES[tone],
        BANNER_BORDER_CLASSES[tone],
      ].join(" ")}
    >
      <p className="m-0 text-sm font-bold">{title}</p>
      {children ? <div className="mt-1 text-sm">{children}</div> : null}
    </div>
  );
}

export default Banner;
