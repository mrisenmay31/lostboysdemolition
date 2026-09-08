import { describe, expect, it } from "vitest";
import { describeMissing, nextStepLabel } from "../_lib/stepLabels";

describe("nextStepLabel", () => {
  it("names the next step for 1-3", () => {
    expect(nextStepLabel(1)).toBe("Next: Client");
    expect(nextStepLabel(2)).toBe("Next: Financial");
    expect(nextStepLabel(3)).toBe("Next: Review");
  });
});

describe("describeMissing", () => {
  it("returns an empty string for no missing fields", () => {
    expect(describeMissing([])).toBe("");
  });
  it("labels known keys", () => {
    expect(describeMissing(["jobName"])).toBe("Job name");
    expect(describeMissing(["totalJobHoursRaw", "dumpCountRaw"])).toBe("Total labor hours, Dumps");
  });
  it("passes an unrecognized key through unchanged", () => {
    expect(describeMissing(["somethingNew"])).toBe("somethingNew");
  });
});
