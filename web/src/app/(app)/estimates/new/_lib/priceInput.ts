// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, spec §3 Step 4 "editable price per row" (`LinePriceTable`).
// PURE. Reuses `builderLogic.ts`'s already-tested raw-decimal-string
// convention (`parseNonNegativeDecimal`/`isInvalidDecimalInput`) rather
// than re-deriving it — this file only adds the one thing specific to a
// LINE PRICE: the parsed number must be cent-rounded before it becomes a
// `LineItemDraft.customerPrice`/feeds `applyLineEdit`, since a price
// field is money, not an hours/dumps/lump quantity.
// ============================================================

import { roundToCent } from "@/lib/pricing";
import { isInvalidDecimalInput, parseNonNegativeDecimal } from "@/lib/estimates/builderLogic";

/** Parses a line-price input's raw text into a cent-rounded, non-negative
 *  number — the value passed to `applyLineEdit`. Blank/garbage input
 *  parses to 0, same as every other raw-decimal field in this app
 *  (`parseNonNegativeDecimal`'s own contract); `isInvalidDecimalInput`
 *  (re-exported below) is what a caller uses to show an inline hint for
 *  a bad keystroke, not this function. */
export function parsePriceInput(raw: string): number {
  return roundToCent(parseNonNegativeDecimal(raw));
}

export { isInvalidDecimalInput };
