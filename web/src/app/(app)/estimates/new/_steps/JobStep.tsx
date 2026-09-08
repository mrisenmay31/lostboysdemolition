"use client";

import { Card, Field, Input, SegmentedControl, Textarea } from "@/components/ui";
import type { JobType } from "@/lib/estimates/types";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import type { WizardState } from "@/lib/estimates/wizard";
import { ScopePicker } from "../_components/ScopePicker";
import { filterScopeItemsByJobType } from "../_lib/scopeFilter";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 1. Job name (required) · address · job type ·
 * job scope (`ScopePicker`) · estimate date (default today) · start date
 * if known · additional notes (becomes the customer document description
 * — spec §3 Step 4). Scope is job-type filtered exactly like the old
 * builder's `filteredScopeItems` memo.
 */
export interface JobStepProps {
  state: WizardState;
  scopeItems: readonly ScopeLibraryItem[];
  patch: (partial: Partial<WizardState>, opts?: { resetPrices?: boolean }) => void;
}

const JOB_TYPE_OPTIONS: { value: JobType; label: string }[] = [
  { value: "Residential", label: "Residential" },
  { value: "Commercial", label: "Commercial" },
];

export function JobStep({ state, scopeItems, patch }: JobStepProps) {
  const filteredScopeItems = filterScopeItemsByJobType(scopeItems, state.jobType);

  return (
    <div className="grid gap-3">
      <Card>
        <Field label="Job name" htmlFor="job-name">
          <Input
            id="job-name"
            value={state.jobName}
            onChange={(e) => patch({ jobName: e.target.value })}
          />
        </Field>
        <Field label="Job address" htmlFor="job-address">
          <Input
            id="job-address"
            value={state.jobAddress}
            onChange={(e) => patch({ jobAddress: e.target.value })}
          />
        </Field>
        {/* Fix round 1 (adversarial review): no `htmlFor` here — the
            SegmentedControl primitive doesn't spread an `id` onto its
            root, so `htmlFor="job-type"` pointed at nothing (I8); its own
            `ariaLabel` already names the control for assistive tech.
            `value={state.jobType}` (no `?? "Residential"` display
            fallback, I3) — `new/page.tsx` seeds a real `"Residential"`
            default so this control's pressed state always reflects the
            true state, never a display-only illusion; revise carries the
            parent's real value through unchanged. The one non-null
            assertion below documents that invariant rather than masking
            a bug with a fake default. */}
        <Field label="Job type">
          <SegmentedControl
            ariaLabel="Job type"
            options={JOB_TYPE_OPTIONS}
            value={state.jobType as JobType}
            onChange={(value) => patch({ jobType: value })}
          />
        </Field>
      </Card>

      <Card>
        <ScopePicker
          scopeItems={filteredScopeItems}
          scopeLines={state.scopeLines}
          onChange={(lines) => patch({ scopeLines: lines }, { resetPrices: true })}
        />
      </Card>

      <Card>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Estimate date" htmlFor="estimate-date">
            <Input
              id="estimate-date"
              type="date"
              value={state.estimateDate}
              onChange={(e) => patch({ estimateDate: e.target.value })}
            />
          </Field>
          <Field label="Start date" hint="if known" htmlFor="start-date">
            <Input
              id="start-date"
              type="date"
              value={state.requestedStartDate ?? ""}
              onChange={(e) => patch({ requestedStartDate: e.target.value || null })}
              aria-describedby="start-date-hint"
            />
          </Field>
        </div>
        <Field label="Additional notes" hint="Becomes the customer description" htmlFor="job-details">
          <Textarea
            id="job-details"
            value={state.jobDetails}
            onChange={(e) => patch({ jobDetails: e.target.value })}
            aria-describedby="job-details-hint"
          />
        </Field>
      </Card>
    </div>
  );
}

export default JobStep;
