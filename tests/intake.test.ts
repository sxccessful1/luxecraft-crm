import { describe, expect, it } from "vitest";
import { bearerToken, parseMetaLead, readBody } from "@/lib/intake";

describe("parseMetaLead", () => {
  it("cleans up a typical Meta lead", () => {
    const r = parseMetaLead({
      lead_id: "1234567890",
      created_time: "2026-11-28T20:05:00+0000",
      full_name: "  Jane   Doe ",
      phone: "+1 732-555-0100",
      email: "Jane@Example.com",
      vehicle: "2021 Tesla Model 3",
      timeline: "Within 2 weeks",
      zip: "07728",
      campaign: "LC-CER-01 (free wheels & glass)",
    });
    expect(r).toEqual({
      ok: true,
      lead: {
        externalId: "1234567890",
        name: "Jane Doe",
        phone: "+17325550100",
        email: "jane@example.com",
        address: "07728",
        service: "Ceramic coating",
        notes:
          "Meta lead · LC-CER-01 (free wheels & glass)\nVehicle: 2021 Tesla Model 3\nTimeline: Within 2 weeks\nZip: 07728\nSubmitted: Sat, Nov 28, 3:05 PM",
      },
    });
  });

  it("keeps a bad phone or email in the notes instead of the contact", () => {
    const r = parseMetaLead({ full_name: "Sam", phone: "555", email: "not-an-email" });
    expect(r.ok && r.lead.phone).toBeNull();
    expect(r.ok && r.lead.email).toBeNull();
    expect(r.ok && r.lead.notes).toContain("Phone as typed: 555");
    expect(r.ok && r.lead.notes).toContain("Email as typed: not-an-email");
  });

  it("works with Make's empty strings", () => {
    const r = parseMetaLead({ lead_id: "", full_name: "Sam", phone: "7325550100", email: "", vehicle: "", zip: "" });
    expect(r).toMatchObject({ ok: true, lead: { externalId: null, email: null, address: null, notes: "Meta lead" } });
  });

  it("rejects a lead with nothing to contact", () => {
    expect(parseMetaLead({ full_name: " ", phone: "", email: "" }).ok).toBe(false);
  });

  it.each([null, "text", [1, 2], 42])("rejects non-object body %j", (body) => {
    expect(parseMetaLead(body).ok).toBe(false);
  });

  it("ignores objects pretending to be text", () => {
    const r = parseMetaLead({ full_name: { $ne: null }, phone: "7325550100" });
    expect(r.ok && r.lead.name).toBeNull();
  });

  it("caps very long values", () => {
    const r = parseMetaLead({ full_name: "x".repeat(500), phone: "7325550100" });
    expect(r.ok && r.lead.name?.length).toBe(120);
  });
});

describe("readBody", () => {
  it("reads Make's form fields, including quotes and ampersands", () => {
    const raw = new URLSearchParams({ full_name: 'Jo "JJ" O\'Neil', campaign: "LC-CER-01 (free wheels & glass)" }).toString();
    expect(readBody(raw, "application/x-www-form-urlencoded; charset=utf-8")).toEqual({
      full_name: 'Jo "JJ" O\'Neil',
      campaign: "LC-CER-01 (free wheels & glass)",
    });
  });
  it("reads JSON", () => expect(readBody('{"a":"b"}', "application/json")).toEqual({ a: "b" }));
  it("bad JSON is undefined", () => expect(readBody("{nope", "application/json")).toBeUndefined());
});

describe("bearerToken", () => {
  it("reads the token", () => expect(bearerToken("Bearer abc123")).toBe("abc123"));
  it("is case-insensitive on the word Bearer", () => expect(bearerToken("bearer abc123")).toBe("abc123"));
  it.each([null, "", "abc123", "Bearer", "Basic abc123", "Bearer a b"])("rejects %j", (h) => expect(bearerToken(h)).toBeNull());
});
