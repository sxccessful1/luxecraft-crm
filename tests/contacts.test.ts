import { describe, expect, it } from "vitest";
import { parseContactForm } from "@/lib/contacts";

function form(values: Record<string, string>) {
  const f = new FormData();
  Object.entries(values).forEach(([k, v]) => f.set(k, v));
  return f;
}

describe("parseContactForm", () => {
  it("cleans up a full contact", () => {
    const r = parseContactForm(form({
      name: "  Jane Doe ", phone: "732.555.0100", email: "Jane@Example.com",
      address: " 1 Main St ", lead_source: "meta", notes: "",
    }));
    expect(r).toEqual({ ok: true, data: {
      name: "Jane Doe", phone: "+17325550100", email: "jane@example.com",
      address: "1 Main St", lead_source: "meta", notes: null,
    }});
  });

  it("only name is required; source defaults to other", () => {
    const r = parseContactForm(form({ name: "Sam" }));
    expect(r.ok && r.data).toMatchObject({ name: "Sam", phone: null, email: null, lead_source: "other" });
  });

  it("requires a name", () => expect(parseContactForm(form({ name: "  " })).ok).toBe(false));
  it("rejects a bad phone", () => expect(parseContactForm(form({ name: "A", phone: "12345" })).ok).toBe(false));
  it("rejects a bad email", () => expect(parseContactForm(form({ name: "A", email: "nope" })).ok).toBe(false));
  it("rejects an unknown source", () => expect(parseContactForm(form({ name: "A", lead_source: "tiktok" })).ok).toBe(false));
});
