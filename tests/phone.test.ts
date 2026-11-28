import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone } from "@/lib/phone";

describe("normalizePhone", () => {
  it.each([
    ["732-555-0100", "+17325550100"],
    ["(732) 555 0100", "+17325550100"],
    ["7325550100", "+17325550100"],
    ["1 732 555 0100", "+17325550100"],
    ["+1 (732) 555-0100", "+17325550100"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("%s -> %s", (input, out) => expect(normalizePhone(input)).toBe(out));

  it.each(["", "   ", "555-0100", "abc", "2 732 555 0100"])("rejects %j", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });

  it("handles null/undefined", () => {
    expect(normalizePhone(null)).toBeNull();
    expect(normalizePhone(undefined)).toBeNull();
  });
});

describe("formatPhone", () => {
  it("formats US numbers", () => expect(formatPhone("+17325550100")).toBe("(732) 555-0100"));
  it("leaves others as-is", () => expect(formatPhone("+442079460958")).toBe("+442079460958"));
  it("empty for null", () => expect(formatPhone(null)).toBe(""));
});
