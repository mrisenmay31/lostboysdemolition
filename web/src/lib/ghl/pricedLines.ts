// ============================================================
// Lost Boys Demolition — web app — legacy all-zero line fallback
//
// PURE. No network calls, no "server-only", no Supabase.
//
// Ruling (estimate redesign, Session 18, 2026-09-08, G1 fix 0 —
// coordinator addendum landed after the initial G1 build): every live
// estimate today predates this redesign and stores
// `estimate_line_items.customer_price = 0` on EVERY line — the old schema
// priced a line by labor/dump/materials weight, not by a customer-facing
// price. Re-pushing one of those estimates to GHL under G1's "line amount
// = stored customer_price" rule would send the customer a document with
// every line item at $0.00. That is a live regression, not a theoretical
// one — it affects every estimate created before this redesign shipped
// (e.g. estimate 1430).
//
// The fix: when EVERY line's customer_price is 0 (or there are no lines
// at all), treat the estimate as having no priced lines and fall back to
// the existing "Demolition services" single-line-at-the-doc-total
// behavior — the SAME fallback both estimateDoc.ts and estimateFields.ts
// already had for the zero-line case. A MIX of zero and nonzero prices is
// left completely alone (rendered as-is, any $0 line included verbatim):
// that is a real line a redesign-era estimator explicitly priced at $0,
// not a legacy artifact, and there is no way to tell those two cases
// apart except by looking at every line's price at once.
//
// Shared by estimateDoc.ts (doc line items) and estimateFields.ts (Scope
// Notes) so the two customer-facing documents can never disagree about
// which mode a given estimate is in.
// ============================================================

const FALLBACK_NAME = "Demolition services";

function isZeroPrice(price: number | null | undefined): boolean {
  // "compare after Number() coercion; treat null/undefined as 0" — the
  // ruling's exact words. `Number(undefined)` is NaN, not 0, so undefined
  // is coalesced to 0 explicitly before coercion rather than relying on
  // Number() alone.
  return Number(price ?? 0) === 0;
}

export interface PricedLinesFallback {
  usesFallback: true;
  fallbackName: typeof FALLBACK_NAME;
  fallbackPrice: number;
  /** Names of the legacy all-zero lines folded into the fallback, in the
   *  order given — empty when there were no lines at all to begin with.
   *  estimateFields.ts lists these without amounts so the crew-visible
   *  scope isn't lost; estimateDoc.ts (no unpriced-line concept in a
   *  customer-facing GHL doc) ignores this field. */
  droppedNames: string[];
}

export interface PricedLinesAsIs<T> {
  usesFallback: false;
  lines: T[];
}

export type PricedLinesResult<T> = PricedLinesFallback | PricedLinesAsIs<T>;

/** Decides whether `lineItems` should render as-is or fold into the single
 *  "Demolition services" fallback line at `fallbackPrice` (the caller
 *  supplies `quoted_price ?? total_bid` — this module has no estimate-
 *  shape knowledge of its own, only the line items).
 *
 *  - No lines at all -> fallback, `droppedNames: []`.
 *  - One or more lines, EVERY `customer_price` zero (after `Number()`
 *    coercion; null/undefined treated as 0) -> fallback, `droppedNames` =
 *    every line's name, in the order given (callers sort before calling
 *    if order matters — this function never reorders).
 *  - Otherwise (at least one nonzero price) -> `lines` returned exactly
 *    as given, UNCHANGED — including any individual $0 line. */
export function resolvePricedLines<T extends { name: string; customer_price: number | null | undefined }>(
  lineItems: T[],
  fallbackPrice: number,
): PricedLinesResult<T> {
  if (lineItems.length === 0) {
    return { usesFallback: true, fallbackName: FALLBACK_NAME, fallbackPrice, droppedNames: [] };
  }

  const allZero = lineItems.every((li) => isZeroPrice(li.customer_price));
  if (allZero) {
    return {
      usesFallback: true,
      fallbackName: FALLBACK_NAME,
      fallbackPrice,
      droppedNames: lineItems.map((li) => li.name),
    };
  }

  return { usesFallback: false, lines: lineItems };
}
