"use client";

import { Card, Field, Input, SegmentedControl } from "@/components/ui";
import type { ClientType } from "@/lib/estimates/types";
import type { WizardState } from "@/lib/estimates/wizard";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 2. Client name (required) · client type ·
 * business name (Contractor only) · phone · email. Per the L1/L2 review
 * addenda: this component must NOT clear `clientBusinessName` when the
 * client type flips away from Contractor — `wizardStateToEstimateDraft`
 * nulls it at the conversion boundary; the field here simply stays
 * hidden, so re-toggling back to Contractor never loses what was typed.
 */
export interface ClientStepProps {
  state: WizardState;
  patch: (partial: Partial<WizardState>) => void;
}

const CLIENT_TYPE_OPTIONS: { value: ClientType; label: string }[] = [
  { value: "Homeowner", label: "Homeowner" },
  { value: "Contractor", label: "Contractor" },
];

export function ClientStep({ state, patch }: ClientStepProps) {
  return (
    <Card>
      <Field label="Client name" htmlFor="client-name">
        <Input
          id="client-name"
          value={state.clientName}
          onChange={(e) => patch({ clientName: e.target.value })}
        />
      </Field>
      {/* Fix round 1 (adversarial review): no `htmlFor` — the
          SegmentedControl primitive doesn't spread an `id` onto its root,
          so `htmlFor="client-type"` pointed at nothing (I8); its own
          `ariaLabel` already names the control. `value={state.clientType}`
          (no `?? "Homeowner"` display fallback, I3) — `new/page.tsx`
          seeds a real `"Homeowner"` default so this control's pressed
          state always reflects the true state; revise carries the
          parent's real value through unchanged. */}
      <Field label="Client type">
        <SegmentedControl
          ariaLabel="Client type"
          options={CLIENT_TYPE_OPTIONS}
          value={state.clientType as ClientType}
          onChange={(value) => patch({ clientType: value })}
        />
      </Field>
      {state.clientType === "Contractor" ? (
        <Field label="Business name" htmlFor="client-business-name">
          <Input
            id="client-business-name"
            placeholder="Company the invoice goes to"
            value={state.clientBusinessName}
            onChange={(e) => patch({ clientBusinessName: e.target.value })}
          />
        </Field>
      ) : null}
      <Field label="Phone" htmlFor="client-phone">
        <Input
          id="client-phone"
          inputMode="tel"
          value={state.clientPhone}
          onChange={(e) => patch({ clientPhone: e.target.value })}
        />
      </Field>
      <Field label="Email" hint="Needed to send the estimate from GHL" htmlFor="client-email">
        <Input
          id="client-email"
          inputMode="email"
          value={state.clientEmail}
          onChange={(e) => patch({ clientEmail: e.target.value })}
          aria-describedby="client-email-hint"
        />
      </Field>
    </Card>
  );
}

export default ClientStep;
