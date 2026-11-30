import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Lead } from "@/types/lead";

const mockList = vi.fn();

vi.mock("@/repositories/lead.repository", () => ({
  LeadRepository: vi.fn().mockImplementation(function () {
    return {
      findDuplicate: vi.fn(),
      create: vi.fn(),
      findById: vi.fn(),
      list: mockList,
      update: vi.fn(),
    };
  }),
}));

import { GET } from "@/app/api/leads/route";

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

describe("GET /api/leads", () => {
  const originalApiKey = process.env.API_KEY;

  beforeEach(() => {
    process.env.API_KEY = "test-api-key";
    mockList.mockResolvedValue({ items: [], total: 0 });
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
    const req = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": "wrong" },
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("uses default pagination page=1, limit=20", async () => {
    const lead = makeLead();
    mockList.mockResolvedValue({ items: [lead], total: 1 });

    const req = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": "test-api-key" },
    });
    const res = await GET(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toHaveLength(1);
    expect(json.meta.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    expect(mockList).toHaveBeenCalledWith({ page: 1, limit: 20 });
  });

  it("supports custom pagination, maximum limit=100, and combined filters", async () => {
    mockList.mockResolvedValue({ items: [], total: 150 });

    const req = new Request(
      "http://localhost/api/leads?status=qualified&source=instagram&page=2&limit=100",
      { headers: { "x-api-key": "test-api-key" } },
    );
    const res = await GET(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.meta.pagination).toEqual({
      page: 2,
      limit: 100,
      total: 150,
      totalPages: 2,
    });
    expect(mockList).toHaveBeenCalledWith({
      status: "qualified",
      source: "instagram",
      page: 2,
      limit: 100,
    });
  });

  it("supports status filter, source filter, and empty results", async () => {
    const statusReq = new Request("http://localhost/api/leads?status=contacted", {
      headers: { "x-api-key": "test-api-key" },
    });
    const statusRes = await GET(statusReq);
    expect(statusRes.status).toBe(200);
    expect(mockList).toHaveBeenLastCalledWith({ status: "contacted", page: 1, limit: 20 });

    const sourceReq = new Request("http://localhost/api/leads?source=referral", {
      headers: { "x-api-key": "test-api-key" },
    });
    const sourceRes = await GET(sourceReq);
    expect(sourceRes.status).toBe(200);
    expect(mockList).toHaveBeenLastCalledWith({ source: "referral", page: 1, limit: 20 });

    const emptyJson = await sourceRes.json();
    expect(emptyJson.data).toEqual([]);
    expect(emptyJson.meta.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });

  it("rejects invalid page and limit values with 400", async () => {
    const invalidUrls = [
      "http://localhost/api/leads?page=0",
      "http://localhost/api/leads?page=abc",
      "http://localhost/api/leads?limit=101",
      "http://localhost/api/leads?status=unknown",
    ];

    for (const url of invalidUrls) {
      const req = new Request(url, { headers: { "x-api-key": "test-api-key" } });
      const res = await GET(req);
      expect(res.status).toBe(400);
    }
  });
});
