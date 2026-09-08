"use client";

import { ChipGroup, Field, Input, type ChipOption } from "@/components/ui";
import { QUOTE_REASON_CHIPS } from "@/lib/estimates/wizard";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 4 "required reason chip row". Rendered by
 * `ReviewStep` ONLY when `quotedPrice !== null` (an active override) —
 * `wizard.ts`'s `stepIsComplete(4, ...)` blocks Save until a chip (or, for
 * "Other…", free text) is picked, matching this component's own
 * `Other…` reveal.
 */
export interface QuoteReasonChipsProps {
  quoteReasonChip: string | null;
  quoteReasonText: string;
  onChangeChip: (chip: string) => void;
  onChangeText: (text: string) => void;
}

const OPTIONS: ChipOption<string>[] = QUOTE_REASON_CHIPS.map((label) => ({ value: label, label }));

export function QuoteReasonChips({
  quoteReasonChip,
  quoteReasonText,
  onChangeChip,
  onChangeText,
}: QuoteReasonChipsProps) {
  return (
    <div className="grid gap-2">
      <ChipGroup
        ariaLabel="Reason for the price change"
        options={OPTIONS}
        value={quoteReasonChip}
        onChange={(value) => onChangeChip(value as string)}
      />
      {quoteReasonChip === "Other…" ? (
        <Field label="Reason" htmlFor="quote-reason-text">
          <Input
            id="quote-reason-text"
            value={quoteReasonText}
            onChange={(e) => onChangeText(e.target.value)}
          />
        </Field>
      ) : null}
    </div>
  );
}

export default QuoteReasonChips;
