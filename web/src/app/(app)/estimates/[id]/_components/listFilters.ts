import type { PillTone } from "@/components/ui";
import type { EstimateStatus } from "@/lib/estimates/types";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P1). PURE helpers for the estimates LIST page's status
 * filter chips (`../../page.tsx`).
 *
 * File-placement note: this lane owns exactly `estimates/page.tsx`,
 * `estimates/[id]/page.tsx`, and `estimates/[id]/_components/*` — nothing
 * else, including no top-level `estimates/*.ts` helper module (that's
 * outside the enumerated set). `[id]/_components/` is therefore the only
 * place a shared, independently-testable pure module for this lane can
 * live, even though this one is consumed by the top-level list page, not
 * anything under `[id]`. Keeping these functions in their own
 * zero-side-effect module (no `import "server-only"`, no Supabase client,
 * nothing that touches I/O) also means their tests need no mocking at
 * all — importing `../../page.tsx` directly for this would drag in
 * `listEstimates`/`listDrafts` (both `server-only`) and, via
 * `DraftDiscardButton` -> `../../actions`, the entire server-actions
 * module graph (GHL push, commercial lifecycle, …), the way
 * `actions.test.ts`'s own header comment documents having to mock around.
 */

/**
 * Full set of legal `estimates.status` enum values — deliberately wider
 * than the list page's 4-chip UI (All/Draft/Sent/Accepted/Declined).
 * Validating against every legal value, not just the 4 chip values, is
 * what actually matters: `listEstimates` passes an unrecognized `status`
 * straight into a Postgres `.eq()` against an enum column, which raises a
 * raw "invalid input value for enum" error for ANY garbage query-string
 * value, not just ones outside the chip set — see the coordinator's
 * L3-review addendum (Session 18, 2026-09-08). A direct link to
 * `?status=superseded` (a legal enum value with no chip) is therefore
 * accepted, not rejected — only genuine garbage falls back to "All".
 */
const ALL_ESTIMATE_STATUSES: readonly EstimateStatus[] = [
  "draft",
  "sent",
  "accepted",
  "declined",
  "superseded",
  "historical",
];

/**
 * Validates the raw `?status=` query param before it ever reaches
 * `listEstimates({ status })`. Unknown, missing, or empty -> `undefined`
 * ("All", no filter) rather than throwing or passing the raw string
 * through.
 */
export function parseStatusFilter(raw: string | undefined): EstimateStatus | undefined {
  if (raw && (ALL_ESTIMATE_STATUSES as readonly string[]).includes(raw)) {
    return raw as EstimateStatus;
  }
  return undefined;
}

/**
 * Status -> Pill tone map for estimate lifecycle badges (list cards, and
 * the detail page's header pill / version-chain rows —
 * `[id]/page.tsx` imports this from here too, rather than duplicating
 * it). Distinct from `healthTone` (`@/components/ui`'s Banner.tsx) — that
 * one maps job *health* strings (`on_track`/`watch`/`at_risk`/…), this
 * one maps estimate *lifecycle status* strings; the two vocabularies
 * don't overlap and were never meant to share one map.
 */
export function estimateStatusTone(status: EstimateStatus): PillTone {
  switch (status) {
    case "draft":
      return "neutral";
    case "sent":
      return "info";
    case "accepted":
      return "success";
    case "declined":
      return "danger";
    case "superseded":
      return "neutral";
    case "historical":
      return "neutral";
    default:
      return "neutral";
  }
}

export interface EstimatesFilterParams {
  q?: string;
  includeSuperseded?: boolean;
  status?: EstimateStatus;
}

/**
 * Builds an `/estimates` href carrying exactly the params that matter
 * (`q`, `all`, `status`), omitting anything falsy/default so the URL
 * stays clean (`/estimates` with no query string when every filter is at
 * its default). This is the one place every link on the list page
 * (status chips, the superseded toggle) builds its href, so the two
 * controls can never drift into inconsistent param-preservation behavior.
 */
export function buildEstimatesFilterHref(params: EstimatesFilterParams): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.includeSuperseded) sp.set("all", "1");
  if (params.status) sp.set("status", params.status);
  const qs = sp.toString();
  return `/estimates${qs ? `?${qs}` : ""}`;
}
