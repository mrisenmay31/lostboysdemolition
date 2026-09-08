"use client";

import { useEffect, useRef, useState } from "react";
import { currency2 } from "@/lib/format";
import type { LineItemDraft } from "@/lib/estimates/types";
import { parsePriceInput } from "../_lib/priceInput";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 4 "the customer document" / mockup `.doc`.
 * Renders exactly what the customer will see: "Estimate", job name ·
 * address, "Valid 30 days", "Prepared for <client>[ · <business name>]",
 * a Scope / Price table with one editable price per row, a Total row, the
 * notes as the description, and a reconciliation bar underneath ("Lines
 * match the total" / "Over/Under the calculated bid by $X").
 *
 * Zero scope lines renders ONE read-only "Demolition services" row at the
 * full price — a customer-document rendering concern only (per
 * `wizard.ts`'s `wizardStateToEstimateDraft` doc comment: no synthetic
 * line is ever stored, this is display-only).
 *
 * Each row holds its OWN raw-text price state (`LinePriceRow` below),
 * same "raw string is the source of truth for what's displayed" rationale
 * as every other decimal field in this app (`parseNonNegativeDecimal`'s
 * doc comment) — it re-initializes from `customerPrice` on every mount,
 * which is exactly what happens whenever `EstimateWizard` swaps Review
 * back in (a single step is mounted at a time, never toggled via CSS
 * `hidden` the way the static mockup does), so a Financial-step edit that
 * ran `resetLinePrices` before the estimator returns to Review is never
 * shown stale.
 *
 * Fix round 1 (adversarial review, C3): the reducer's `SET_STEP` now
 * reconciles untouched prices INLINE the moment step 4 is entered (see
 * `wizardReducer.ts`), so this component's first render already has
 * correct `customerPrice` values — that closes the main bug (revise
 * showing the parent's stale prices while Total/recon showed the fresh
 * split). `LinePriceRow` ALSO resyncs its own raw text whenever
 * `customerPrice` changes for a reason other than its own edit (a
 * `lastCommittedRef` distinguishes "I just typed this" from "something
 * external changed this"), as defense-in-depth against any future
 * reconciliation path that doesn't go through a full remount.
 */
export interface LinePriceTableProps {
  jobName: string;
  jobAddress: string;
  clientName: string;
  clientBusinessName: string;
  isContractor: boolean;
  jobDetails: string;
  scopeLines: readonly LineItemDraft[];
  calculatedBid: number;
  quotedPrice: number | null;
  /** Fired with the edited index and its NEW price (already parsed from
   *  the raw input) — the caller (ReviewStep) dispatches APPLY_LINE_EDIT. */
  onEditLine: (index: number, price: number) => void;
}

const FALLBACK_LINE_NAME = "Demolition services";

function LinePriceRow({
  line,
  index,
  onEditLine,
}: {
  line: LineItemDraft;
  index: number;
  onEditLine: (index: number, price: number) => void;
}) {
  const [raw, setRaw] = useState(() => currency2(line.customerPrice).replace(/[^0-9.]/g, ""));
  // Fix round 1 (C3, second half): tracks the price WE most recently
  // committed via our own edit, so the effect below can tell "the prop
  // changed because I typed it" (leave `raw` — the live keystrokes —
  // alone) apart from "the prop changed for some other reason" (an
  // external reconciliation; resync `raw` to match).
  const lastCommittedRef = useRef(line.customerPrice);

  useEffect(() => {
    if (line.customerPrice !== lastCommittedRef.current) {
      setRaw(currency2(line.customerPrice).replace(/[^0-9.]/g, ""));
      lastCommittedRef.current = line.customerPrice;
    }
  }, [line.customerPrice]);

  function handleChange(value: string) {
    setRaw(value);
    const parsed = parsePriceInput(value);
    lastCommittedRef.current = parsed;
    onEditLine(index, parsed);
  }

  return (
    <tr>
      <td className="border-b border-line-soft py-2.5 align-top">
        {line.name}
        {line.isCustom ? (
          <span className="ml-1.5 rounded-[6px] bg-accent-soft px-1.5 py-px text-[10px] font-extrabold uppercase text-accent">
            custom
          </span>
        ) : null}
      </td>
      <td className="border-b border-line-soft py-2.5 text-right align-top">
        {/* Fix round 1 (I4): 16px (`text-[16px]`), not `text-sm` (14px) —
            spec §5 ("16px inputs, no iOS zoom") wins over the mockup's
            literal 14px `.doc td .input`. */}
        <input
          type="text"
          inputMode="decimal"
          aria-label={`Price for ${line.name}`}
          value={raw}
          onChange={(e) => handleChange(e.target.value)}
          className="h-9 w-24 rounded-[8px] border border-line bg-surface text-right text-[16px] font-bold tabular-nums"
        />
      </td>
    </tr>
  );
}

export function LinePriceTable({
  jobName,
  jobAddress,
  clientName,
  clientBusinessName,
  isContractor,
  jobDetails,
  scopeLines,
  calculatedBid,
  quotedPrice,
  onEditLine,
}: LinePriceTableProps) {
  const displayTotal = quotedPrice ?? calculatedBid;
  const hasRealLines = scopeLines.length > 0;
  const lineSum = hasRealLines
    ? scopeLines.reduce((sum, line) => sum + line.customerPrice, 0)
    : displayTotal;
  // Per the brief (spec §3 Step 4): the recon bar's tone is a direct
  // function of `quotedPrice`'s nullness, not a live re-comparison of
  // `lineSum` against `calculatedBid` — by `applyLineEdit`/
  // `resetLinePrices`'s own contract, `quotedPrice` is non-null ONLY when
  // it already differs from the calculated bid, and IS the line sum in
  // that case, so this reduces to the same number either way.
  const reconOk = quotedPrice === null;
  const diff = Math.round((lineSum - calculatedBid) * 100) / 100;

  return (
    <div className="grid gap-3 rounded-token border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-2.5">
        <div>
          <p className="m-0 text-[15px] font-bold">Estimate</p>
          <p className="m-0 text-xs text-muted">
            {jobName || "Untitled job"} · {jobAddress || "—"}
          </p>
        </div>
        <span className="text-xs text-muted">Valid 30 days</span>
      </div>
      <p className="m-0 text-xs leading-[1.4] text-muted">
        Prepared for {clientName || "—"}
        {isContractor && clientBusinessName ? ` · ${clientBusinessName}` : ""} · Lost Boys
        Demolition and Junk Removal
      </p>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border-b border-line pb-1.5 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              Scope
            </th>
            <th className="border-b border-line pb-1.5 text-right text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              Price
            </th>
          </tr>
        </thead>
        <tbody>
          {hasRealLines ? (
            scopeLines.map((line, index) => (
              <LinePriceRow
                key={`${line.scopeLibraryId ?? "custom"}-${index}`}
                line={line}
                index={index}
                onEditLine={onEditLine}
              />
            ))
          ) : (
            <tr>
              <td className="border-b border-line-soft py-2.5 align-top">{FALLBACK_LINE_NAME}</td>
              <td className="border-b border-line-soft py-2.5 text-right align-top tabular-nums">
                {currency2(displayTotal)}
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td className="pt-2.5 text-base font-extrabold">Total</td>
            {/* Fix round 1 (I5): currency2 — rows carry cents, so the
                whole-dollar `currency()` formatter could visibly disagree
                with the sum of the rows above it. */}
            <td className="pt-2.5 text-right text-base font-extrabold tabular-nums">
              {currency2(lineSum)}
            </td>
          </tr>
        </tfoot>
      </table>

      <div
        className={[
          "flex justify-between rounded-[10px] px-3 py-2.5 text-sm font-semibold",
          reconOk ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
        ].join(" ")}
      >
        <span>
          {reconOk
            ? "Lines match the total"
            : `${diff > 0 ? "Over" : "Under"} the calculated bid by ${currency2(Math.abs(diff))}`}
        </span>
        <span className="tabular-nums">{currency2(lineSum)}</span>
      </div>

      {jobDetails ? (
        <p className="m-0 whitespace-pre-wrap text-[13px] text-ink-soft">{jobDetails}</p>
      ) : null}
    </div>
  );
}

export default LinePriceTable;
