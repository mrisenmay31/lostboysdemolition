import Link from "next/link";
import { Card, Pill } from "@/components/ui";
import { currency, denverDate, denverDateTime, statusLabel } from "@/lib/format";
import { listEstimates } from "@/lib/estimates/repo";
import { listDrafts } from "@/lib/estimates/drafts";
import type { EstimateStatus } from "@/lib/estimates/types";
import { DraftDiscardButton } from "./[id]/_components/DraftDiscardButton";
import { buildEstimatesFilterHref, estimateStatusTone, parseStatusFilter } from "./[id]/_components/listFilters";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P1; spec §3 "Drafts" + §4; mockup's `.doc`/card conventions).
 *
 * Estimates list — server-rendered, server-side search (unchanged from the
 * pre-redesign page: the `q` param round-trips through listEstimates'
 * `ilike` query, hardened against filter-injection by
 * lib/estimates/search.ts's sanitizeSearchTerm). Two additions this task:
 *
 * 1. A "Drafts" section at the top (only rendered when at least one
 *    in-progress draft exists) — server-shared state via
 *    lib/estimates/drafts.ts's listDrafts(), independent of the estimate
 *    status filter below (a draft has no `estimates.status` at all yet).
 * 2. Status filter chips (All / Draft / Sent / Accepted / Declined) —
 *    server-rendered links carrying `?status=`, composed with the
 *    existing `q`/`all` params via `buildEstimatesFilterHref` below.
 *    "Draft" here means `estimates.status === 'draft'` (a saved,
 *    version-1-or-later row that was created but never sent) — a
 *    completely different thing from the in-progress "Drafts" section
 *    above, which lists rows that were never promoted to a real estimate
 *    at all.
 *
 * `dynamic = "force-dynamic"`: same reasoning as every other data-reading
 * route under (app) — without it, Next's static optimizer could prerender
 * this list once and freeze it.
 */
export const dynamic = "force-dynamic";

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const STATUS_CHIPS: ReadonlyArray<{ value: EstimateStatus | undefined; label: string }> = [
  { value: undefined, label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
];

interface EstimatesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function EstimatesPage({ searchParams }: EstimatesPageProps) {
  const resolved = await searchParams;
  const q = firstParam(resolved.q);
  const includeSuperseded = firstParam(resolved.all) === "1";
  const status = parseStatusFilter(firstParam(resolved.status));

  const [estimates, draftsResult] = await Promise.all([
    listEstimates({ q, includeSuperseded, limit: 100, status }),
    listDrafts(),
  ]);
  // Final fix wave (Session 20, 2026-09-08, final-review.md Important #3):
  // listDrafts() now degrades instead of throwing once more in-progress
  // drafts exist than it displays — see listDrafts's own doc comment for
  // why (the network-open, no-login write path this page awaits on every
  // render). `truncated` renders an honest "Showing the newest N drafts"
  // note rather than the list silently looking complete.
  const { rows: drafts, truncated: draftsTruncated } = draftsResult;

  const toggleHref = buildEstimatesFilterHref({ q, includeSuperseded: !includeSuperseded, status });

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4 pb-12">
      <h1 className="text-xl font-semibold text-ink">Estimates</h1>

      {drafts.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.06em] text-muted">Drafts</h2>
          <ul className="flex flex-col gap-2">
            {drafts.map((draft) => (
              <li key={draft.id}>
                <Card className="gap-2">
                  <Link
                    href={`/estimates/drafts/${draft.id}`}
                    className="flex flex-col gap-1 no-underline"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">
                        {draft.job_name ?? "Untitled draft"}
                      </span>
                      <Pill tone="accent">Draft</Pill>
                    </div>
                    <span className="text-xs text-muted">
                      {draft.created_by_name} · Saved {denverDateTime(draft.updated_at)}
                    </span>
                    <span className="text-xs text-muted">Step {draft.current_step} of 4</span>
                  </Link>
                  <div className="flex justify-end">
                    <DraftDiscardButton draftId={draft.id} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {draftsTruncated ? (
            <p className="m-0 text-xs text-muted">Showing the newest {drafts.length} drafts.</p>
          ) : null}
        </section>
      ) : null}

      <form method="get" className="flex gap-2">
        <div className="flex-1">
          <input
            type="search"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search job or client…"
            aria-label="Search estimates"
            className="h-[44px] w-full rounded-[11px] border border-line bg-surface px-3 text-[16px] text-ink focus:border-accent focus:outline-none"
          />
        </div>
        {/* Preserve the other two filters across a text search — both the
            superseded toggle and the status chips are query-param state
            this form must not silently drop when submitted. */}
        {includeSuperseded ? <input type="hidden" name="all" value="1" /> : null}
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <button
          type="submit"
          className="h-[44px] rounded-[12px] border border-line bg-surface px-4 text-sm font-bold text-ink"
        >
          Search
        </button>
      </form>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {STATUS_CHIPS.map((chip) => {
          const active = chip.value === status;
          return (
            <Link
              key={chip.label}
              href={buildEstimatesFilterHref({ q, includeSuperseded, status: chip.value })}
              aria-current={active ? "true" : undefined}
              className={[
                "inline-flex h-[38px] items-center rounded-full border px-[13px] text-sm font-semibold no-underline transition-colors",
                active ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink-soft",
              ].join(" ")}
            >
              {chip.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          {estimates.length} estimate{estimates.length === 1 ? "" : "s"}
        </span>
        <Link href={toggleHref} className="font-semibold text-accent underline-offset-2 hover:underline">
          {includeSuperseded ? "Hide superseded versions" : "Show superseded versions"}
        </Link>
      </div>

      {estimates.length === 0 ? (
        <p className="text-sm text-muted">No estimates found.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {estimates.map((e) => (
            <li key={e.id}>
              <Link href={`/estimates/${e.id}`} className="block no-underline">
                <Card className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-ink">
                      #{e.estimate_number} v{e.version} — {e.job_name ?? "Untitled"}
                    </span>
                    <Pill tone={estimateStatusTone(e.status)}>{statusLabel(e.status)}</Pill>
                  </div>
                  <div className="text-xs text-muted">{e.client_name ?? "—"}</div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold tabular-nums text-ink">
                      {currency(e.quoted_price ?? e.total_bid)}
                    </span>
                    <span className="text-xs text-muted">{denverDate(e.created_at)}</span>
                  </div>
                  {e.is_path_b ? (
                    <span className="w-fit">
                      <Pill tone="warning">Record-only</Pill>
                    </span>
                  ) : null}
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
