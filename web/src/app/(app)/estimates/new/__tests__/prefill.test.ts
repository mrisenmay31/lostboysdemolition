import { describe, expect, it } from "vitest";
import { initialWizardState } from "@/lib/estimates/wizard";
import type { EstimatePrefill } from "@/lib/ghl/prefill";
import { mergeGhlPrefillIntoState } from "../_lib/prefill";

function prefill(overrides: Partial<EstimatePrefill> = {}): EstimatePrefill {
  return {
    ghlContactId: "contact-1",
    ghlOpportunityId: "opp-1",
    opportunityName: "Ryan's shed teardown",
    firstName: "Ryan",
    lastName: "Halvorsen",
    companyName: null,
    email: "ryan@example.com",
    phone: "(801) 555-0142",
    address1: "1420 W 800 N",
    city: "Orem",
    state: "UT",
    postalCode: "84057",
    ...overrides,
  };
}

describe("mergeGhlPrefillIntoState", () => {
  it("returns the state unchanged when there is no prefill", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    expect(mergeGhlPrefillIntoState(state, null)).toBe(state);
  });

  it("fills client name from first+last when there's no company", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    const merged = mergeGhlPrefillIntoState(state, prefill());
    expect(merged.clientName).toBe("Ryan Halvorsen");
    expect(merged.clientEmail).toBe("ryan@example.com");
    expect(merged.clientPhone).toBe("(801) 555-0142");
    expect(merged.jobAddress).toBe("1420 W 800 N");
    expect(merged.city).toBe("Orem");
    expect(merged.jobName).toBe("Ryan's shed teardown");
  });

  it("prefers company name over first+last", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    const merged = mergeGhlPrefillIntoState(state, prefill({ companyName: "Halvorsen LLC" }));
    expect(merged.clientName).toBe("Halvorsen LLC");
  });

  it("never overwrites a field the state already has", () => {
    const state = { ...initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 }), jobName: "Already typed" };
    const merged = mergeGhlPrefillIntoState(state, prefill());
    expect(merged.jobName).toBe("Already typed");
  });

  it("degrades to blank fields when the prefill has no contact data", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    const merged = mergeGhlPrefillIntoState(
      state,
      prefill({
        opportunityName: null,
        firstName: null,
        lastName: null,
        companyName: null,
        email: null,
        phone: null,
        address1: null,
        city: null,
      }),
    );
    expect(merged.jobName).toBe("");
    expect(merged.clientName).toBe("");
    expect(merged.clientEmail).toBe("");
  });
});
