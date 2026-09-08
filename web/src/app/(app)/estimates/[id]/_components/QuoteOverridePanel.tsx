"use client";

import { useState } from "react";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { currency2 } from "@/lib/format";
import { validateQuoteOverride } from "@/lib/estimates/validate";
import { updateQuoteAction } from "../../actions";

interface QuoteOverridePanelProps {
  estimateId: string;
  totalBid: number;
  quotedPrice: number | null;
  quoteOverrideReason: string | null;
}

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P2 — restyle only; props/actions/logic unchanged from the
 * pre-redesign component, aside from swapping the old
 * `../../_components/Field`'s `fieldInputClass`/`fieldTextareaClass`
 * string constants for the new `Input`/`Textarea`/`Field` primitives —
 * that old module lives under `estimates/_components/` (a sibling lane's
 * file), so this lane can't touch it, but nothing here still depends on
 * it either now).
 *
 * Quoted-price block (Task 11b binding carry #4). Read-only by default,
 * showing the calculated total_bid unless Dane has already overridden it.
 * Editing away from total_bid REVEALS a REQUIRED reason field — enforced
 * here via the same pure `validateQuoteOverride` the RPC's own CHECK
 * constraint mirrors (validate.ts), so the UI rejects a missing reason
 * before ever calling the server action; updateQuote (repo.ts) re-checks
 * it against the live DB row regardless, and the RPC itself is the final
 * backstop. Clearing the override (quotedPrice -> null) needs no reason
 * and is always allowed.
 */
export function QuoteOverridePanel({
  estimateId,
  totalBid,
  quotedPrice,
  quoteOverrideReason,
}: QuoteOverridePanelProps) {
  const { estimator } = useEstimator();
  const [editing, setEditing] = useState(false);
  const [priceRaw, setPriceRaw] = useState(() => String(quotedPrice ?? totalBid));
  const [reason, setReason] = useState(quoteOverrideReason ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedPrice = Number(priceRaw);
  const priceValid = priceRaw.trim() !== "" && Number.isFinite(parsedPrice) && parsedPrice >= 0;
  // Live smoke-test finding: this must track "price differs from the
  // calculated bid," NOT "the override-reason rule currently fails" —
  // driving visibility off `!check.ok` made the textarea vanish out from
  // under the estimator's cursor the instant a valid reason was typed
  // (check.ok flips true, needsReason flips false, field unmounts mid-
  // typing). Rounding to 2dp matches validateQuoteOverride's own
  // comparison (float noise never toggles this).
  const needsReason =
    priceValid && Math.round(parsedPrice * 100) !== Math.round(totalBid * 100);
  const check = priceValid ? validateQuoteOverride(parsedPrice, totalBid, reason) : { ok: false };

  function startEditing() {
    setError(null);
    setPriceRaw(String(quotedPrice ?? totalBid));
    setReason(quoteOverrideReason ?? "");
    setEditing(true);
  }

  async function handleSave() {
    setError(null);
    if (!estimator) {
      setError("Pick who's estimating first — tap a name up top.");
      return;
    }
    if (!priceValid) {
      setError("Enter a valid price.");
      return;
    }
    if (!check.ok) {
      setError(check.error ?? "A reason is required for this override.");
      return;
    }
    setSaving(true);
    try {
      const result = await updateQuoteAction(
        estimateId,
        parsedPrice,
        needsReason ? reason.trim() : null,
        estimator,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleClear() {
    setError(null);
    if (!estimator) {
      setError("Pick who's estimating first — tap a name up top.");
      return;
    }
    setSaving(true);
    try {
      const result = await updateQuoteAction(estimateId, null, null, estimator);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <Card title="Quoted price">
        <p className="m-0 text-lg font-semibold text-ink">
          {currency2(quotedPrice ?? totalBid)}
          {quotedPrice !== null ? (
            <span className="ml-2 text-xs font-normal text-muted">
              (bid {currency2(totalBid)})
            </span>
          ) : null}
        </p>
        {quotedPrice !== null && quoteOverrideReason ? (
          <p className="m-0 text-xs text-muted">Reason: {quoteOverrideReason}</p>
        ) : null}
        <Button variant="secondary" size="md" onClick={startEditing} className="w-fit">
          Edit quoted price
        </Button>
      </Card>
    );
  }

  return (
    <Card title="Quoted price">
      <Field label="Price" htmlFor="quote-price" hint={`Calculated bid: ${currency2(totalBid)}`}>
        <Input
          id="quote-price"
          type="text"
          inputMode="decimal"
          value={priceRaw}
          onChange={(e) => setPriceRaw(e.target.value)}
        />
      </Field>
      {needsReason ? (
        <Field label="Reason (required)" htmlFor="quote-reason">
          <Textarea
            id="quote-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
        </Field>
      ) : null}
      {error ? (
        <p role="alert" className="m-0 text-xs font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button variant="primary" size="md" onClick={handleSave} disabled={saving} className="flex-1">
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            setEditing(false);
            setError(null);
          }}
          disabled={saving}
          className="flex-1"
        >
          Cancel
        </Button>
        {quotedPrice !== null ? (
          <Button
            variant="danger"
            size="md"
            onClick={handleClear}
            disabled={saving}
            className="flex-1"
          >
            Clear override
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
