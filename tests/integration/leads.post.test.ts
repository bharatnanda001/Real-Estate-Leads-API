import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Lead, NewLeadRecord } from "@/types/lead";

const mockFindDuplicate = vi.fn();
const mockCreate = vi.fn();

vi.mock("@/repositories/lead.repository", () => ({
  LeadRepository: vi.fn().mockImplementation(function () {
    return {
      findDuplicate: mockFindDuplicate,
      create: mockCreate,
      findById: vi.fn(),
      list: vi.fn(),
      update: vi.fn(),
    };
  }),
}));

import { POST } from "@/app/api/leads/route";

function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    name: "Jane Doe",
    phone: "(416) 555-0123",
    normalized_phone: "+14165550123",
    email: "jane@example.com",
    normalized_email: "jane@example.com",
    source: "website",
    budget: 800000,
    looking_for: "2BR Condo",
    status: "new",
    notes: [],
    created_at: "2026-11-30T12:00:00.000Z",
    updated_at: "2026-11-30T12:00:00.000Z",
    ...overrides,
  };
}

describe("POST /api/leads", () => {
  const originalApiKey = process.env.API_KEY;

  beforeEach(() => {
    process.env.API_KEY = "test-api-key";
    mockFindDuplicate.mockResolvedValue(null);
    mockCreate.mockImplementation(async (record: NewLeadRecord) => makeLead({ ...record }));
  });

  afterEach(() => {
    vi.clearAllMocks();
    if (originalApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = originalApiKey;
    }
  });

  it("returns 401 when x-api-key is missing", async () => {
    const req = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Jane", phone: "416-555-0123", source: "website" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 201 when creating a valid lead", async () => {
    const req = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({
        name: "Jane Doe",
        phone: "(416) 555-0123",
        email: "Jane@Example.com",
        source: "website",
        budget: 800000,
        looking_for: "2BR Condo",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.normalized_phone).toBe("+14165550123");
    expect(json.data.normalized_email).toBe("jane@example.com");
    expect(json.data.status).toBe("new");
  });

  it("returns 400 on invalid JSON body or mass assignment attempt", async () => {
    const badJsonReq = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: "{bad json",
    });
    expect((await POST(badJsonReq)).status).toBe(400);

    const massAssignReq = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({
        name: "Jane",
        phone: "416-555-0123",
        source: "website",
        status: "closed_won",
      }),
    });
    expect((await POST(massAssignReq)).status).toBe(400);
  });

  it("returns 400 for missing name, missing phone, invalid Canadian phone, invalid email, invalid source, or negative budget", async () => {
    const invalidPayloads = [
      { phone: "416-555-0123", source: "website" }, // missing name
      { name: "Jane Doe", source: "website" }, // missing phone
      { name: "Jane Doe", phone: "212-555-0123", source: "website" }, // non-Canadian phone
      { name: "Jane Doe", phone: "416-555-0123", email: "not-an-email", source: "website" },
      { name: "Jane Doe", phone: "416-555-0123", source: "tiktok" },
      { name: "Jane Doe", phone: "416-555-0123", source: "website", budget: -500 },
    ];

    for (const payload of invalidPayloads) {
      const req = new Request("http://localhost/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
        body: JSON.stringify(payload),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("returns 409 when duplicate phone or email is detected", async () => {
    mockFindDuplicate.mockResolvedValue(makeLead());

    const phoneDupReq = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({
        name: "Jane Doe",
        phone: "4165550123",
        source: "referral",
      }),
    });

    const phoneRes = await POST(phoneDupReq);
    expect(phoneRes.status).toBe(409);
    const phoneJson = await phoneRes.json();
    expect(phoneJson.success).toBe(false);
    expect(phoneJson.error.code).toBe("DUPLICATE_LEAD");

    mockFindDuplicate.mockResolvedValue(
      makeLead({ normalized_phone: "+16045550199", normalized_email: "jane@example.com" }),
    );
    const emailDupReq = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({
        name: "Jane Doe",
        phone: "416-555-0123",
        email: "JANE@example.com",
        source: "facebook",
      }),
    });

    const emailRes = await POST(emailDupReq);
    expect(emailRes.status).toBe(409);
    const emailJson = await emailRes.json();
    expect(emailJson.error.code).toBe("DUPLICATE_LEAD");
    expect(emailJson.error.details.matchedOn).toEqual(["email"]);
  });
});
