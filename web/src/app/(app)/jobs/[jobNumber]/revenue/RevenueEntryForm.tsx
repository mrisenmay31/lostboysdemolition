"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { createRevenueEntryAction } from "@/app/(app)/jobs/actions";
import { Button } from "@/components/ui";

// ============================================================
// Lost Boys Demolition — web app — v2 Task 7 Lane D: manual revenue entry
//
// Client component. Mirrors costs/CostEntryForm.tsx's shape —
// useEstimator() gate, pending state, role="alert" error text, fieldErrors
// list, router.refresh() on success — for the one revenue-entry form.
// There is no revenue correction form: revenue/page.tsx's locked
// explainer block is explicit that a mistake is fixed with an offsetting
// credit or refund, not an edit.
// ============================================================

type RevenueEntryType = "approved_contract" | "invoice" | "credit" | "refund" | "payment";

const ENTRY_TYPE_OPTIONS: Array<{ value: RevenueEntryType; label: string; explainer: string }> = [
  {
    value: "approved_contract",
    label: "Approved contract",
    explainer: "Informational — the budget's approved revenue is authoritative.",
  },
  {
    value: "invoice",
    label: "Invoice",
    explainer: "Counts toward economic revenue.",
  },
  {
    value: "credit",
    label: "Credit",
    explainer: "Entered as a positive number, recorded as a reduction.",
  },
  {
    value: "refund",
    label: "Refund",
    explainer: "Entered as a positive number, recorded as a reduction.",
  },
  {
    value: "payment",
    label: "Payment",
    explainer: "Affects collection status, not job profit.",
  },
];

function todayDenver(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver" }).format(new Date());
}

/** "" -> undefined for a REQUIRED numeric field — same convention as
 *  costs/CostEntryForm.tsx's parseRequiredNumber (see that file's module
 *  header for the full rationale). */
function parseRequiredNumber(value: string): number | undefined {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : Number(trimmed);
}

interface RevenueEntryFormProps {
  jobNumber: string;
}

export function RevenueEntryForm({ jobNumber }: RevenueEntryFormProps) {
  const router = useRouter();
  const { estimator } = useEstimator();

  const [entryType, setEntryType] = useState<RevenueEntryType>("invoice");
  const [amountStr, setAmountStr] = useState("");
  const [occurredOn, setOccurredOn] = useState(() => todayDenver());
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  function resetForm() {
    setEntryType("invoice");
    setAmountStr("");
    setOccurredOn(todayDenver());
    setNote("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors([]);

    if (!estimator) {
      setError("Pick who's estimating first.");
      return;
    }

    setPending(true);
    try {
      const result = await createRevenueEntryAction(
        {
          jobNumber,
          entryType,
          amount: parseRequiredNumber(amountStr),
          occurredOn,
          note,
        },
        estimator,
      );

      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? []);
        return;
      }

      resetForm();
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-token border border-line bg-surface p-3"
    >
      <h2 className="text-sm font-semibold text-ink">Add revenue entry</h2>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-ink">Type</legend>
        {ENTRY_TYPE_OPTIONS.map((opt) => (
          <label key={opt.value} className="flex items-start gap-2 text-sm text-ink">
            <input
              type="radio"
              name="revenue-entry-type"
              value={opt.value}
              checked={entryType === opt.value}
              onChange={() => setEntryType(opt.value)}
              className="mt-1"
            />
            <span className="flex flex-col">
              <span>{opt.label}</span>
              <span className="text-xs text-muted">{opt.explainer}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">Amount</span>
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          className="h-11 w-full rounded-[11px] border border-line bg-surface px-3 text-base text-ink"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">Date</span>
        <input
          type="date"
          value={occurredOn}
          onChange={(e) => setOccurredOn(e.target.value)}
          className="h-11 w-full rounded-[11px] border border-line bg-surface px-3 text-base text-ink"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">
          Where does this number come from? e.g. &quot;Stripe invoice 0042&quot;
        </span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          required
          className="w-full rounded-[11px] border border-line bg-surface px-3 py-2 text-base text-ink"
        />
      </label>

      <Button type="submit" size="md" disabled={pending || !estimator} className="w-full">
        {pending ? "Saving…" : "Add revenue entry"}
      </Button>

      {!estimator ? (
        <p className="text-xs text-muted">
          Pick who&apos;s estimating first.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      {fieldErrors.length > 0 ? (
        <ul className="flex flex-col gap-1 rounded-token border border-danger bg-danger-soft p-3 text-xs text-danger">
          {fieldErrors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
