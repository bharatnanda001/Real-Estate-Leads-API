import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Lead } from "@/types/lead";

const mockFindById = vi.fn();

vi.mock("@/repositories/lead.repository", () => ({
  LeadRepository: vi.fn().mockImplementation(function () {
    return {
      findDuplicate: vi.fn(),
      create: vi.fn(),
      findById: mockFindById,
      list: vi.fn(),
      update: vi.fn(),
    };
  }),
}));

import { GET } from "@/app/api/leads/[id]/route";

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

describe("GET /api/leads/:id", () => {
  const originalApiKey = process.env.API_KEY;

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

  it("returns 401 when x-api-key is missing", async () => {
    const req = new Request("http://localhost/api/leads/550e8400-e29b-41d4-a716-446655440000");
    const res = await GET(req, {
      params: Promise.resolve({ id: "550e8400-e29b-41d4-a716-446655440000" }),
    });
    expect(res.status).toBe(401);
  });

  it("returns 400 when id is not a valid UUID", async () => {
    const req = new Request("http://localhost/api/leads/not-a-uuid", {
      headers: { "x-api-key": "test-api-key" },
    });
    const res = await GET(req, { params: Promise.resolve({ id: "not-a-uuid" }) });
    expect(res.status).toBe(400);
    expect(mockFindById).not.toHaveBeenCalled();
  });

  it("returns 404 when lead is not found", async () => {
    mockFindById.mockResolvedValue(null);
    const id = "550e8400-e29b-41d4-a716-446655440000";
    const req = new Request(`http://localhost/api/leads/${id}`, {
      headers: { "x-api-key": "test-api-key" },
    });
    const res = await GET(req, { params: Promise.resolve({ id }) });
    expect(res.status).toBe(404);
  });

  it("returns 200 with lead data when found", async () => {
    const lead = makeLead();
    mockFindById.mockResolvedValue(lead);
    const req = new Request(`http://localhost/api/leads/${lead.id}`, {
      headers: { "x-api-key": "test-api-key" },
    });
    const res = await GET(req, { params: Promise.resolve({ id: lead.id }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toEqual(lead);
  });
});
