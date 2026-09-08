import { Pill } from "@/components/ui";
import { currency2, denverDate } from "@/lib/format";
import type { EstimateLineItemRow } from "@/lib/estimates/types";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P2; spec §4 "Line items become customer lines"; mockup's
 * `.doc` block).
 *
 * Read-only customer-document PREVIEW, rendered from the estimate's
 * already-stored `estimate_line_items.customer_price` values — this is
 * NOT the live-editable reconciliation surface the wizard's Review step
 * shows (that's lane W's territory, and it has its own "lines don't add
 * up yet" banner that has no place on an already-saved, immutable row).
 * Here the lines are fixed, so there is nothing to reconcile against —
 * "Total" is simply the sum of what's shown.
 *
 * Legacy handling (spec §4, this task's brief): every real estimate
 * created before this redesign has `customer_price = 0` on every line
 * (the column defaults to 0 and nothing before this session ever wrote
 * it) — rendering those as a table of $0 rows would look broken, not
 * "free." `resolveDocumentLines` (pure, exported for direct testing)
 * collapses that case, and the zero-line "quick mode" case, to a single
 * "Demolition services" row priced at the estimate's quoted price (or,
 * absent an override, its calculated total_bid) — the exact fallback
 * `PushPanel`'s sibling GHL-doc builder already uses for a lineless
 * estimate (see field_mapping.md's "Fallback with no line items" note in
 * CLAUDE.md's Edge Functions section).
 */

export interface DocumentLine {
  name: string;
  price: number;
  isCustom: boolean;
}

export interface ResolvedDocumentLines {
  lines: DocumentLine[];
  /** True only for the "every line is $0 but lines exist" case — the
   *  signal that this is a real, multi-line estimate whose line prices
   *  simply predate this redesign, not a lineless quick-mode estimate
   *  (which also collapses to one row, but with no note — there was
   *  never anything to record). */
  isLegacy: boolean;
}

/**
 * Pure. Decides what to show in the customer document's Scope/Price
 * table: the estimate's real per-line prices, or a single fallback row
 * when there's nothing real to show (no lines at all, or every line
 * carries the pre-redesign default of $0).
 */
export function resolveDocumentLines(
  lineItems: EstimateLineItemRow[],
  fallbackPrice: number,
): ResolvedDocumentLines {
  if (lineItems.length === 0) {
    return {
      lines: [{ name: "Demolition services", price: fallbackPrice, isCustom: false }],
      isLegacy: false,
    };
  }

  const everyLineIsZero = lineItems.every((item) => item.customer_price === 0);
  if (everyLineIsZero) {
    return {
      lines: [{ name: "Demolition services", price: fallbackPrice, isCustom: false }],
      isLegacy: true,
    };
  }

  return {
    lines: lineItems.map((item) => ({
      name: item.name,
      price: item.customer_price,
      isCustom: item.is_custom,
    })),
    isLegacy: false,
  };
}

export interface CustomerDocumentProps {
  estimateNumber: number;
  version: number;
  jobName: string | null;
  jobAddress: string | null;
  clientName: string | null;
  clientBusinessName: string | null;
  jobDetails: string | null;
  requestedStartDate: string | null;
  /** Fallback-price inputs — `resolveDocumentLines` is fed
   *  `quotedPrice ?? totalBid`, per the brief's "<quoted ?? total>". */
  quotedPrice: number | null;
  totalBid: number;
  lineItems: EstimateLineItemRow[];
}

export function CustomerDocument({
  estimateNumber,
  version,
  jobName,
  jobAddress,
  clientName,
  clientBusinessName,
  jobDetails,
  requestedStartDate,
  quotedPrice,
  totalBid,
  lineItems,
}: CustomerDocumentProps) {
  const fallbackPrice = quotedPrice ?? totalBid;
  const { lines, isLegacy } = resolveDocumentLines(lineItems, fallbackPrice);
  // Total = the line sum (not total_bid) — these lines ARE the document
  // the customer sees; there's no separate "does it reconcile" step once
  // an estimate is already saved (the create-time RPC guard is what
  // enforced that reconciliation before this row ever existed).
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  const preparedFor = [clientName, clientBusinessName].filter(Boolean).join(" · ") || "—";

  return (
    <div className="grid gap-2.5 rounded-token border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-2.5">
        <div>
          <p className="m-0 text-[15px] font-bold text-ink">
            Estimate #{estimateNumber} v{version}
          </p>
          <p className="m-0 text-xs text-muted">
            {jobName ?? "Untitled job"} · {jobAddress ?? "—"}
          </p>
        </div>
        <span className="shrink-0 text-xs text-muted">Valid 30 days</span>
      </div>

      <p className="m-0 text-xs leading-[1.4] text-muted">Prepared for {preparedFor}</p>

      {requestedStartDate ? (
        <p className="m-0 text-xs text-muted">
          Requested start: {denverDate(requestedStartDate)}
        </p>
      ) : null}

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border-b border-line px-0 pb-1.5 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              Scope
            </th>
            <th className="border-b border-line px-0 pb-1.5 text-right text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              Price
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={i}>
              <td className="border-b border-line-soft py-2.5 pr-2 align-top text-ink">
                {line.name}
                {line.isCustom ? (
                  <span className="ml-1.5 inline-block align-middle">
                    <Pill tone="accent">custom</Pill>
                  </span>
                ) : null}
              </td>
              <td className="border-b border-line-soft py-2.5 text-right align-top font-semibold tabular-nums text-ink">
                {currency2(line.price)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="pt-2.5 text-base font-extrabold text-ink">Total</td>
            <td className="pt-2.5 text-right text-base font-extrabold tabular-nums text-ink">
              {currency2(total)}
            </td>
          </tr>
        </tfoot>
      </table>

      {isLegacy ? (
        <p className="m-0 text-xs italic text-muted">
          Line prices weren&apos;t recorded on this version.
        </p>
      ) : null}

      {jobDetails ? (
        <p className="m-0 whitespace-pre-wrap text-[13px] text-ink-soft">{jobDetails}</p>
      ) : null}
    </div>
  );
}

export default CustomerDocument;
