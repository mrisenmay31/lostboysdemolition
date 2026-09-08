import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEstimate } from "@/lib/estimates/repo";
import { statusLabel } from "@/lib/estimates/lifecycle";
import { canScheduleThisVersion } from "@/lib/jobs/scheduleVisibility";
import { Banner, Card, Pill, TotalBand } from "@/components/ui";
import { currency2, denverDateTime } from "@/lib/format";
import { estimateStatusTone } from "./_components/listFilters";
import { CustomerDocument } from "./_components/CustomerDocument";
import { StatusActions } from "./_components/StatusActions";
import { QuoteOverridePanel } from "./_components/QuoteOverridePanel";
import { PushPanel } from "./_components/PushPanel";
import { CommercialLifecyclePanel } from "./_components/CommercialLifecyclePanel";
import { IdentityLinkPanel } from "./_components/IdentityLinkPanel";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P2; spec §4). Restyle + two content additions to the
 * pre-redesign estimate detail page — every existing action, link, and
 * panel keeps working identically:
 *
 * 1. The old plain `<dl>` "Estimate breakdown" section is REPLACED by
 *    `TotalBand` (the same primitive the wizard's Financial/Review steps
 *    use) — same 8 numbers (total_bid, true_margin_pct, hours, loads,
 *    labor/dump/other-job-costs/overhead/profit/cc-fee), now rendered
 *    from the row's own stored outputs, quote-override-aware.
 * 2. A NEW customer-document preview (`CustomerDocument`) is added right
 *    below the band — the pre-redesign raw "Scope" admin list (hours/
 *    dump/materials per line — now mostly 0 under the redesign's
 *    customer-line model) is kept UNCHANGED beneath it, since the two
 *    serve different audiences (customer-facing preview vs. internal
 *    record) and removing the admin list wasn't asked for.
 *
 * Version chain and audit history are now `<details>` expanders
 * (`ExpanderCard` below) rather than always-open sections — pure
 * presentation, same content.
 *
 * `dynamic = "force-dynamic"`: same reasoning as every other data-reading
 * route under (app) — this page must never be prerendered/frozen, since
 * status/quote/push state change from other tabs and devices.
 */
export const dynamic = "force-dynamic";

function ExpanderCard({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="grid gap-3 rounded-token border border-line bg-surface p-3.5">
      <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.06em] text-muted [&::-webkit-details-marker]:hidden">
        {summary}
      </summary>
      <div className="grid gap-2">{children}</div>
    </details>
  );
}

export default async function EstimateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let detail;
  try {
    detail = await getEstimate(id);
  } catch {
    // getEstimate throws on any lookup failure (no row, malformed id,
    // query error) — this route treats all of them as "not found" rather
    // than trying to distinguish a bad link from a transient DB error,
    // matching the equivalent guard in [id]/revise/page.tsx.
    notFound();
  }

  const {
    estimate,
    lineItems,
    versionChain,
    auditTrail,
    pushState,
    identityLink,
    presentation,
    acceptanceState,
  } = detail;

  // Every row in a chain becomes 'superseded' the instant its successor
  // is created (the writer contract flips exactly the immediate parent,
  // never anything else) — so 'superseded' is equivalent to "not the
  // latest version" for every estimate in this schema. See
  // [id]/revise/page.tsx's matching comment.
  const canRevise = estimate.status !== "superseded";

  // Final fix wave (Session 20, 2026-09-08, final-review.md Important #1):
  // once ANY line on this version carries a non-zero customer_price
  // (every itemized-mode row created under the redesign's customer-line
  // model — spec §4), the customer document (CustomerDocument below,
  // and the GHL estimate doc) renders the STORED line prices, not
  // quoted_price. Letting QuoteOverridePanel set quoted_price here would
  // desync opportunity value / the GHL doc total / Scope Notes from each
  // other with no warning. repo.ts's updateQuote carries the matching
  // server-side guard (defense in depth); this is the UI half. Lineless
  // (quick-mode) and legacy all-zero rows are unaffected — the override
  // still means what it always did for them.
  const hasPricedLines = lineItems.some((li) => li.customer_price !== 0);

  const latestInChain = versionChain.reduce(
    (latest, v) => (v.version > latest.version ? v : latest),
    estimate,
  );

  // Schedule-to-job promotion (Phase 1, v2 Task 4 / Session 3 lane 4b).
  // Mirrors the exact eligibility condition `schedule_estimate` itself
  // enforces (v2 doc Step 2: "it is exactly the presented estimate
  // referenced by the current accepted projection ... job_number is
  // null") — this is a UI mirror only, the RPC is what actually enforces
  // it (see [id]/schedule/page.tsx). Pulled from @/lib/jobs/scheduleVisibility
  // (pure, unit-tested there) rather than inlined — fix round 1
  // (BLOCKER): this MUST NOT be gated on `canRevise`/`estimates.status`.
  // The canonical accept-then-revise flow (accept v1, revise to v2) flips
  // v1's status to 'superseded' while acceptance stays pinned to v1 — v1
  // remains the one schedulable version. See scheduleVisibility.ts's
  // header comment for the full traced failure this fixes, and the
  // render site below (deliberately OUTSIDE the `canRevise` block).
  const showScheduleLink = canScheduleThisVersion(acceptanceState, estimate.id, estimate.job_number);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-4 pb-12">
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold text-ink">
            #{estimate.estimate_number} v{estimate.version}
          </h1>
          <Pill tone={estimateStatusTone(estimate.status)}>{statusLabel(estimate.status)}</Pill>
        </div>
        <p className="m-0 text-sm text-muted">
          {estimate.job_name ?? "Untitled job"} — {estimate.client_name ?? "—"}
        </p>
        {estimate.is_path_b ? (
          <span className="w-fit">
            <Pill tone="warning">Record-only (Path B)</Pill>
          </span>
        ) : null}
      </header>

      <TotalBand
        total={estimate.total_bid}
        trueMarginPct={estimate.true_margin_pct}
        hours={estimate.total_job_hours ?? 0}
        loads={estimate.dump_count}
        breakdown={{
          labor: estimate.labor_cost,
          dumpFees: estimate.dump_fees,
          otherJobCosts: estimate.job_specific_costs,
          overhead: estimate.overhead,
          profit: estimate.profit,
          ccFee: estimate.cc_fee,
          total: estimate.total_bid,
        }}
        quotedPrice={estimate.quoted_price}
      />

      <CustomerDocument
        estimateNumber={estimate.estimate_number}
        version={estimate.version}
        jobName={estimate.job_name}
        jobAddress={estimate.job_address}
        clientName={estimate.client_name}
        clientBusinessName={estimate.client_business_name}
        jobDetails={estimate.job_details}
        requestedStartDate={estimate.requested_start_date}
        quotedPrice={estimate.quoted_price}
        totalBid={estimate.total_bid}
        lineItems={lineItems}
      />

      {canRevise ? (
        <Link
          href={`/estimates/${estimate.id}/revise`}
          className="flex h-[50px] items-center justify-center rounded-[12px] border border-accent bg-accent text-sm font-bold text-white no-underline"
        >
          Revise this estimate
        </Link>
      ) : (
        <Banner tone="warning" title="This version has been superseded.">
          <Link href={`/estimates/${latestInChain.id}`} className="font-semibold underline">
            View v{latestInChain.version} instead.
          </Link>
        </Banner>
      )}

      {hasPricedLines ? (
        <Banner tone="warning" title="Line prices are fixed on this version — use Revise to change the price." />
      ) : (
        <QuoteOverridePanel
          estimateId={estimate.id}
          totalBid={estimate.total_bid}
          quotedPrice={estimate.quoted_price}
          quoteOverrideReason={estimate.quote_override_reason}
        />
      )}

      {canRevise ? (
        <>
          <IdentityLinkPanel
            estimateId={estimate.id}
            identityLink={identityLink}
            clientName={estimate.client_name}
            clientType={estimate.client_type}
            clientEmail={estimate.client_email}
            clientPhone={estimate.client_phone}
            jobAddress={estimate.job_address}
            city={estimate.city}
            jobName={estimate.job_name}
          />
          <CommercialLifecyclePanel
            estimateId={estimate.id}
            presentation={presentation}
            acceptanceState={acceptanceState}
            versionChain={versionChain}
          />
        </>
      ) : null}

      {/* Fix round 1 (BLOCKER, review finding #1): deliberately NOT
          nested inside the `canRevise` block above — see
          @/lib/jobs/scheduleVisibility.ts's header comment for the traced
          accept-then-revise failure this independence fixes. A
          'superseded' version can still be exactly the one the
          `schedule_estimate` RPC will accept. */}
      {showScheduleLink ? (
        <Link
          href={`/estimates/${estimate.id}/schedule`}
          className="flex h-[50px] items-center justify-center rounded-[12px] border border-success bg-success text-sm font-bold text-white no-underline"
        >
          Schedule job
        </Link>
      ) : null}

      {/* Review finding I-2 (fix round 1): status actions and the GHL
          push button are only meaningful on the LATEST version of a
          chain. update_estimate_status has no state machine — two clicks
          from the version chain could set an already-superseded v1 to
          "accepted", permanently erasing the superseded marker with no
          UI path back, un-hiding it from the default list, and
          corrupting the chain; a push from a superseded version would
          overwrite the live GHL opportunity with stale pricing. Gate
          both on the same `canRevise` flag the Revise button above
          already uses, reusing the same view-latest link pattern. */}
      {canRevise ? (
        <StatusActions estimateId={estimate.id} currentStatus={estimate.status} />
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.06em] text-muted">Status</h2>
          <Banner tone="warning" title="This version was superseded — status can no longer be changed here.">
            <Link href={`/estimates/${latestInChain.id}`} className="font-semibold underline">
              View v{latestInChain.version} instead.
            </Link>
          </Banner>
        </section>
      )}

      {/* Scope — internal admin list (unchanged content: still shows the
          raw labor_hours/dump_count/materials_cost columns, which are 0
          on every line created under the redesign's customer-line model
          — see this file's header comment for why it's kept alongside
          the new CustomerDocument preview above, not replaced by it). */}
      <Card title="Scope">
        {lineItems.length === 0 ? (
          <p className="m-0 text-sm text-muted">No scope line items — quick-mode estimate.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {lineItems.map((li) => (
              <li key={li.id} className="rounded-[11px] border border-line p-3 text-sm">
                <p className="m-0 font-medium text-ink">{li.name}</p>
                <p className="m-0 text-xs text-muted">
                  {li.labor_hours} hrs · {li.dump_count} dump{li.dump_count === 1 ? "" : "s"} ·{" "}
                  <span className="tabular">{currency2(li.materials_cost)}</span> materials
                </p>
                {li.description ? <p className="m-0 text-xs text-muted">{li.description}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ExpanderCard summary="Version history">
        {versionChain.map((v) => (
          <Link
            key={v.id}
            href={`/estimates/${v.id}`}
            className={[
              "flex items-center justify-between rounded-[11px] border p-2 text-sm no-underline",
              v.id === estimate.id ? "border-ink text-ink" : "border-line text-ink-soft",
            ].join(" ")}
          >
            <span>
              v{v.version} {v.id === estimate.id ? "(viewing)" : ""}
            </span>
            <Pill tone={estimateStatusTone(v.status)}>{statusLabel(v.status)}</Pill>
          </Link>
        ))}
      </ExpanderCard>

      <ExpanderCard summary="Audit history">
        {auditTrail.length === 0 ? (
          <p className="m-0 text-sm text-muted">No changes recorded yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
            {auditTrail.map((row) => (
              <li key={row.id} className="rounded-[11px] border border-line p-2">
                <p className="m-0 text-xs text-muted">
                  {/* ratified: Denver-rendered on the server (controller ruling, Session 18) */}
                  {denverDateTime(row.changed_at)} — {row.actor_name ?? "system"}
                </p>
                <ul className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0 text-xs text-ink">
                  {row.old_status !== row.new_status ? (
                    <li>
                      Status: {row.old_status ?? "—"} → {row.new_status ?? "—"}
                    </li>
                  ) : null}
                  {row.old_quoted_price !== row.new_quoted_price ? (
                    <li className="tabular">
                      Quoted price: {row.old_quoted_price !== null ? currency2(row.old_quoted_price) : "—"} →{" "}
                      {row.new_quoted_price !== null ? currency2(row.new_quoted_price) : "—"}
                    </li>
                  ) : null}
                  {row.old_job_number !== row.new_job_number ? (
                    <li>
                      Job number: {row.old_job_number ?? "—"} → {row.new_job_number ?? "—"}
                    </li>
                  ) : null}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </ExpanderCard>

      {canRevise ? (
        <PushPanel
          estimateId={estimate.id}
          isPathB={estimate.is_path_b}
          hasClientEmail={!!estimate.client_email}
          hasClientPhone={!!estimate.client_phone}
          pushState={pushState}
        />
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.06em] text-muted">GHL push</h2>
          <Banner
            tone="warning"
            title="This version was superseded — pushing from here would overwrite the live GHL opportunity with stale pricing."
          >
            <Link href={`/estimates/${latestInChain.id}`} className="font-semibold underline">
              View v{latestInChain.version} instead.
            </Link>
          </Banner>
        </section>
      )}
    </div>
  );
}
