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
 * color decisions for the same status.
 *
 * Fix round 1 (controller ruling): the map matches the live `/jobs` three-
 * tier scheme (`(app)/jobs/page.tsx`'s `HEALTH_PILL` — `at_risk`=red,
 * `watch`=amber, `on_track`=green) instead of the earlier draft, which had
 * incorrectly treated `at_risk` and `watch` as one tone:
 *   on_track | healthy              -> success
 *   watch                           -> warning
 *   at_risk | over_budget | critical -> danger
 *   unknown | pending               -> neutral
 *   anything else                   -> neutral
 */
const HEALTH_TONE_MAP: Record<string, PillTone> = {
  on_track: "success",
  healthy: "success",
  watch: "warning",
  at_risk: "danger",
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
