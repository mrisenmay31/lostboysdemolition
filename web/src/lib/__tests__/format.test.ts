import { describe, expect, it } from "vitest";
import {
  currency,
  currency2,
  denverDate,
  denverDateTime,
  pct1,
  statusLabel,
} from "@/lib/format";

// ============================================================
// Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
// (plan Task D2). Pure helper tests for `web/src/lib/format.ts`.
// ============================================================

describe("currency", () => {
  it("formats a whole-dollar amount with no cents", () => {
    expect(currency(1234)).toBe("$1,234");
  });
  it("formats zero", () => {
    expect(currency(0)).toBe("$0");
  });
  it("formats a negative amount", () => {
    expect(currency(-1234)).toBe("-$1,234");
  });
  it("returns the non-finite placeholder for NaN", () => {
    expect(currency(NaN)).toBe("—");
  });
  it("returns the non-finite placeholder for Infinity", () => {
    expect(currency(Infinity)).toBe("—");
  });
});

describe("currency2", () => {
  it("formats with exactly two decimal places", () => {
    expect(currency2(1234.5)).toBe("$1,234.50");
  });
  it("formats zero", () => {
    expect(currency2(0)).toBe("$0.00");
  });
  it("formats a negative amount", () => {
    expect(currency2(-1234.5)).toBe("-$1,234.50");
  });
  it("returns the non-finite placeholder for NaN", () => {
    expect(currency2(NaN)).toBe("—");
  });
});

describe("pct1", () => {
  it("formats a 0-100-scale percent to one decimal", () => {
    expect(pct1(19.3)).toBe("19.3%");
  });
  it("formats zero", () => {
    expect(pct1(0)).toBe("0.0%");
  });
  it("formats a negative percent (a loss)", () => {
    expect(pct1(-12.6)).toBe("-12.6%");
  });
  it("returns the non-finite placeholder for NaN", () => {
    expect(pct1(NaN)).toBe("—");
  });
});

describe("denverDate — date-only strings do not shift by a day", () => {
  it("renders a bare YYYY-MM-DD string from its own numbers, no timezone conversion", () => {
    // new Date("2026-09-08") is UTC midnight; converting that instant to
    // America/Denver (UTC-6 in September) would read back as Sep 7. This
    // case is the one this function exists to get right.
    expect(denverDate("2026-09-08")).toBe("Sep 8, 2026");
  });
  it("does not shift a date-only string near the UTC day boundary either", () => {
    expect(denverDate("2026-01-01")).toBe("Jan 1, 2026");
  });
  it("still applies the real timezone conversion to a full timestamp", () => {
    // 2026-09-08T05:00:00Z is 2026-09-07 23:00 MDT (UTC-6) — the previous
    // calendar day in Denver, which IS the correct answer for a real
    // timestamp (unlike the date-only case above).
    expect(denverDate("2026-09-08T05:00:00Z")).toBe("Sep 7, 2026");
  });
  it("returns the placeholder for an unparseable string", () => {
    expect(denverDate("not-a-date")).toBe("—");
  });
});

describe("denverDateTime", () => {
  it("renders date + time in America/Denver", () => {
    // 2026-09-08T21:04:00Z = 2026-09-08 15:04 MDT (UTC-6 in September).
    expect(denverDateTime("2026-09-08T21:04:00Z")).toBe("Sep 8, 2026, 3:04 PM");
  });
  it("crosses the 2026 US spring-forward DST transition correctly", () => {
    // America/Denver springs forward at 2026-03-08 02:00 MST -> 03:00 MDT.
    // 08:59Z is still 01:59 AM MST; two minutes later (09:01Z) the 2 AM
    // hour has been skipped entirely and it's already 03:01 AM MDT.
    expect(denverDateTime("2026-03-08T08:59:00Z")).toBe("Mar 8, 2026, 1:59 AM");
    expect(denverDateTime("2026-03-08T09:01:00Z")).toBe("Mar 8, 2026, 3:01 AM");
  });
  it("returns the placeholder for an unparseable string", () => {
    expect(denverDateTime("not-a-date")).toBe("—");
  });
});

describe("statusLabel", () => {
  it.each([
    ["draft", "Draft"],
    ["sent", "Sent"],
    ["accepted", "Accepted"],
    ["declined", "Declined"],
    ["superseded", "Superseded"],
    ["historical", "Historical"],
  ])("maps %s -> %s", (status, label) => {
    expect(statusLabel(status)).toBe(label);
  });
  it("passes an unrecognized status through unchanged", () => {
    expect(statusLabel("some_future_status")).toBe("some_future_status");
  });
});
