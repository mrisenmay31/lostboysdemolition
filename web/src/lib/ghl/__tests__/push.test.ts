import { describe, expect, it, vi } from "vitest";

// vitest runs in a plain Node environment (no "react-server" export
// condition), so the real server-only package throws on import outside a
// Server Component. push.ts carries a top-level `import "server-only"` —
// stub it so that's inert under test, same pattern as
// log.test.ts/client.test.ts/estimateDoc.test.ts.
vi.mock("server-only", () => ({}));

import { toDocContact } from "../push";
import type { EstimateRow } from "@/lib/estimates/types";

// hotfix 2026-09-08, Session 20, Gate 4 finding #2: GHL doc 422 E.164 on
// the first human-typed phone (estimate 1431). toDocContact only reads
// client_name/client_email/client_phone off the estimate row, so the
// fixture below only needs those populated and is cast for the rest.
function makeEstimate(overrides: Partial<EstimateRow> = {}): EstimateRow {
  return {
    client_name: "Jane Homeowner",
    client_email: "jane@example.com",
    client_phone: "8011231234",
    ...overrides,
  } as EstimateRow;
}

describe("toDocContact — phone normalization (hotfix 2026-09-08)", () => {
  it("normalizes a bare 10-digit stored phone to E.164 for the doc payload", () => {
    const estimate = makeEstimate({ client_phone: "8011231234" });
    const contact = toDocContact(estimate, "contact-123");
    expect(contact.phone).toBe("+18011231234");
  });

  it("passes through a raw unnormalizable phone unchanged rather than dropping it", () => {
    const estimate = makeEstimate({ client_phone: "12345" });
    const contact = toDocContact(estimate, "contact-123");
    expect(contact.phone).toBe("12345");
  });

  it("passes through null when no phone is stored", () => {
    const estimate = makeEstimate({ client_phone: null });
    const contact = toDocContact(estimate, "contact-123");
    expect(contact.phone).toBeNull();
  });
});
