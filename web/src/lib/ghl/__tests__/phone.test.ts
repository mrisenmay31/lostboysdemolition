import { describe, expect, it } from "vitest";

import { toE164Phone } from "../phone";

describe("toE164Phone", () => {
  it("normalizes a bare 10-digit US number", () => {
    expect(toE164Phone("8011231234")).toBe("+18011231234");
  });

  it("normalizes a dashed 10-digit US number", () => {
    expect(toE164Phone("801-123-1234")).toBe("+18011231234");
  });

  it("normalizes a parenthesized 10-digit US number", () => {
    expect(toE164Phone("(801) 123-1234")).toBe("+18011231234");
  });

  it("normalizes a spaced 11-digit US number with leading country code", () => {
    expect(toE164Phone("1 801 123 1234")).toBe("+18011231234");
  });

  it("leaves an already-E.164 US number unchanged", () => {
    expect(toE164Phone("+18011231234")).toBe("+18011231234");
  });

  it("strips formatting from an already-E.164 international number", () => {
    expect(toE164Phone("+44 20 7946 0958")).toBe("+442079460958");
  });

  it("keeps a 15-digit +-prefixed number (E.164 max length)", () => {
    expect(toE164Phone("+123456789012345")).toBe("+123456789012345");
  });

  it("rejects a 16-digit +-prefixed number as too long", () => {
    expect(toE164Phone("+1234567890123456")).toBeNull();
  });

  it("returns null for a too-short number", () => {
    expect(toE164Phone("12345")).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(toE164Phone("")).toBeNull();
  });

  it("returns null for a blank string", () => {
    expect(toE164Phone("   ")).toBeNull();
  });

  it("returns null for null", () => {
    expect(toE164Phone(null)).toBeNull();
  });

  it("returns null for undefined", () => {
    expect(toE164Phone(undefined)).toBeNull();
  });
});
