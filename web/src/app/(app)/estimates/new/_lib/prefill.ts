// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, plan Task W4 ("merged with the GHL prefill (client
// name/email/phone/address/job name as the old builder mapped them)").
// PURE — no Supabase/GHL client import, just the flat `EstimatePrefill`
// shape `loadPrefillFromOpportunity` (lib/ghl/prefill.ts) already
// resolved server-side. `new/page.tsx` calls this once, server-side,
// before ever handing `initialState` to `<EstimateWizard>`.
//
// Client name/email/phone/address/city follow the OLD builder's exact
// mapping (`_components/EstimateBuilder.tsx`'s per-field `useState`
// initializers) verbatim. `jobName` is a DELIBERATE ADDITION beyond what
// the old builder did (which left job name blank on GHL-first entry,
// always) — the brief's own wording lists "job name" among the fields to
// prefill "as the old builder mapped them," which the old builder
// actually never did for this one field. Read literally, the two clauses
// conflict; this function resolves it by prefilling jobName from the
// opportunity's own name (a sensible default an estimator can always
// type over) rather than reproducing the old builder's gap — see the W
// report's "Deviations from the mockup" section for the full reasoning.
// ============================================================

import type { EstimatePrefill } from "@/lib/ghl/prefill";
import type { WizardState } from "@/lib/estimates/wizard";

function ghlPrefillClientName(prefill: EstimatePrefill): string {
  if (prefill.companyName) return prefill.companyName;
  return [prefill.firstName, prefill.lastName].filter(Boolean).join(" ").trim();
}

/** Merges a GHL-first prefill into a freshly-built `WizardState`. Never
 *  overwrites a field the state already has a non-blank value for (mirrors
 *  the old builder's `initial?.x ?? ghlPrefill?.x ?? ""` precedence —
 *  `initial` always wins when both are present; here there is no
 *  `initial`, only the fresh state's own defaults, which are always blank,
 *  so this reduces to "prefer the prefill when the state field is blank"). */
export function mergeGhlPrefillIntoState(
  state: WizardState,
  prefill: EstimatePrefill | null,
): WizardState {
  if (!prefill) return state;
  return {
    ...state,
    jobName: state.jobName || (prefill.opportunityName ?? "").trim(),
    jobAddress: state.jobAddress || prefill.address1 || "",
    city: state.city || prefill.city || "",
    clientName: state.clientName || ghlPrefillClientName(prefill),
    clientEmail: state.clientEmail || prefill.email || "",
    clientPhone: state.clientPhone || prefill.phone || "",
  };
}
