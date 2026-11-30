import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Lead, LeadNote, LeadStatus } from "@/types/lead";

const mockFindById = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@/repositories/lead.repository", () => ({
  LeadRepository: vi.fn().mockImplementation(function () {
    return {
      findDuplicate: vi.fn(),
      create: vi.fn(),
      findById: mockFindById,
      list: vi.fn(),
      update: mockUpdate,
    };
  }),
}));

import { PATCH } from "@/app/api/leads/[id]/route";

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

describe("PATCH /api/leads/:id", () => {
  const originalApiKey = process.env.API_KEY;
  const validId = "550e8400-e29b-41d4-a716-446655440000";

  beforeEach(() => {
    process.env.API_KEY = "test-api-key";
  });

  afterEach(() => {
    vi.clearAllMocks();
    if (originalApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = originalApiKey;
    }
  });

  it("returns 401 when x-api-key is invalid", async () => {
    const req = new Request(`http://localhost/api/leads/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "wrong" },
      body: JSON.stringify({ status: "contacted" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: validId }) });
    expect(res.status).toBe(401);
  });

  it("returns 400 on invalid UUID or empty body", async () => {
    const badIdReq = new Request("http://localhost/api/leads/invalid-id", {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({ status: "contacted" }),
    });
    expect((await PATCH(badIdReq, { params: Promise.resolve({ id: "invalid-id" }) })).status).toBe(
      400,
    );

    const emptyBodyReq = new Request(`http://localhost/api/leads/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({}),
    });
    expect((await PATCH(emptyBodyReq, { params: Promise.resolve({ id: validId }) })).status).toBe(
      400,
    );
  });

  it("returns 404 when lead does not exist", async () => {
    mockFindById.mockResolvedValue(null);
    const req = new Request(`http://localhost/api/leads/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({ status: "contacted" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: validId }) });
    expect(res.status).toBe(404);
  });

  it("returns 422 on invalid status transition or closed lead status update", async () => {
    mockFindById.mockResolvedValue(makeLead({ status: "new" }));
    const invalidTransitionReq = new Request(`http://localhost/api/leads/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({ status: "closed_won" }),
    });
    expect(
      (await PATCH(invalidTransitionReq, { params: Promise.resolve({ id: validId }) })).status,
    ).toBe(422);

    mockFindById.mockResolvedValue(makeLead({ status: "closed_won" }));
    const closedReq = new Request(`http://localhost/api/leads/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({ status: "qualified" }),
    });
    expect((await PATCH(closedReq, { params: Promise.resolve({ id: validId }) })).status).toBe(422);
  });

  it("returns 200 on valid status transition and appends note preserving history", async () => {
    const existingNote: LeadNote = {
      content: "Initial contact",
      created_at: "2026-11-30T10:00:00.000Z",
    };
    const existing = makeLead({ status: "new", notes: [existingNote] });
    mockFindById.mockResolvedValue(existing);
    mockUpdate.mockImplementation(
      async (_id: string, updates: { status?: LeadStatus; notes?: LeadNote[] }) =>
        makeLead({
          status: updates.status ?? existing.status,
          notes: updates.notes ?? existing.notes,
        }),
    );

    const req = new Request(`http://localhost/api/leads/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-api-key": "test-api-key" },
      body: JSON.stringify({ status: "contacted", note: "Scheduled showing for Friday" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: validId }) });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.status).toBe("contacted");
    expect(json.data.notes).toHaveLength(2);
    expect(json.data.notes[0]).toEqual(existingNote);
    expect(json.data.notes[1].content).toBe("Scheduled showing for Friday");
  });
});
