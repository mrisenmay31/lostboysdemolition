/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; spec §5 "Design system": "tabular numerals for money").
 *
 * Pure formatting helpers shared by every UI primitive (`TotalBand`, list
 * and detail views) and, eventually, the `/jobs` reskin (Lane J). No
 * server-only import — this file must be safe to call from both client and
 * server components. Every function returns `"—"` for a non-finite or
 * unparseable input rather than throwing, matching the app's existing
 * "render an honest placeholder, never fabricate a number" convention
 * (see e.g. `jobs/page.tsx`'s comment on the same principle for job
 * health).
 */

function isFiniteNumber(n: number): boolean {
  return typeof n === "number" && Number.isFinite(n);
}

const CURRENCY_0DP = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const CURRENCY_2DP = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** `$1,234` — no cents (the `TotalBand` headline figure and every other
 *  place a whole-dollar amount reads better than one with cents). */
export function currency(n: number): string {
  if (!isFiniteNumber(n)) return "—";
  return CURRENCY_0DP.format(n);
}

/** `$1,234.56` — always exactly two decimal places (the "How it adds up"
 *  breakdown rows and anywhere a precise, auditable figure is shown). */
export function currency2(n: number): string {
  if (!isFiniteNumber(n)) return "—";
  return CURRENCY_2DP.format(n);
}

/** `19.3%` — `n` is already on the app's 0–100 percent scale (matches
 *  every existing `*_pct` field, e.g. `estimates.true_margin_pct`), not a
 *  0–1 fraction. This deliberately mirrors the `.toFixed(1) + "%"` pattern
 *  already inlined at half a dozen call sites (`EstimateBuilder.tsx`,
 *  `StickyTotalBar.tsx`, `FinancialComparisonTable.tsx`, job detail) — this
 *  function replaces those, it does not introduce new rounding behavior. */
export function pct1(n: number): string {
  if (!isFiniteNumber(n)) return "—";
  return `${n.toFixed(1)}%`;
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** `Sep 8, 2026` in America/Denver.
 *
 * A bare `YYYY-MM-DD` date-only string (Postgres `date` columns serialize
 * this way, e.g. `estimates.requested_start_date`) is formatted from its
 * own year/month/day numbers directly — it never round-trips through
 * `Date` + a timezone conversion. `new Date("2026-09-08")` parses as UTC
 * midnight, and converting THAT instant to America/Denver (UTC-6 or -7)
 * lands on Sep 7 — one calendar day early. A date-only value has no time
 * component to convert, so the fix is to never attempt the conversion in
 * the first place.
 *
 * A full timestamp (anything that doesn't match the date-only shape, e.g.
 * `job_events.created_at`'s ISO-with-offset strings) genuinely does need a
 * real timezone conversion and gets one, via `America/Denver`. */
export function denverDate(iso: string): string {
  if (DATE_ONLY_RE.test(iso)) {
    const [year, month, day] = iso.split("-").map(Number);
    if (!year || !month || !day || month < 1 || month > 12) return "—";
    return `${MONTH_ABBR[month - 1]} ${day}, ${year}`;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
  });
}

/** `Sep 8, 2026, 3:04 PM` in America/Denver. Always a real timestamp —
 *  there is no date-only variant of this one, since a bare date has no
 *  time to show. */
export function denverDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  declined: "Declined",
  superseded: "Superseded",
  historical: "Historical",
};

/** Human label for an estimate lifecycle status. An unrecognized status
 *  passes through unchanged (rather than showing a blank or "undefined")
 *  so a future status value degrades to its raw form instead of vanishing. */
export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
