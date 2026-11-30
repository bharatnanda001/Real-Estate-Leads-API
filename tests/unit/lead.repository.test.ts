import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { InternalServerError } from "@/lib/utils/errors";
import { LeadRepository } from "@/repositories/lead.repository";

describe("LeadRepository", () => {
  it("applies status, source, deterministic ordering, and DB-level range pagination in list()", async () => {
    const rangeMock = vi.fn().mockResolvedValue({ data: [], error: null, count: 0 });
    const orderIdMock = vi.fn().mockReturnValue({ range: rangeMock });
    const orderCreatedMock = vi.fn().mockReturnValue({ order: orderIdMock });
    const eqSourceMock = vi.fn().mockReturnValue({ order: orderCreatedMock });
    const eqStatusMock = vi.fn().mockReturnValue({ eq: eqSourceMock, order: orderCreatedMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqStatusMock, order: orderCreatedMock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });

    const mockClient = { from: fromMock } as unknown as SupabaseClient;
    const repo = new LeadRepository(mockClient);

    const result = await repo.list({
      status: "qualified",
      source: "website",
      page: 3,
      limit: 15,
    });

    expect(fromMock).toHaveBeenCalledWith("leads");
    expect(selectMock).toHaveBeenCalledWith("*", { count: "exact" });
    expect(eqStatusMock).toHaveBeenCalledWith("status", "qualified");
    expect(eqSourceMock).toHaveBeenCalledWith("source", "website");
    expect(orderCreatedMock).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(orderIdMock).toHaveBeenCalledWith("id", { ascending: false });
    expect(rangeMock).toHaveBeenCalledWith(30, 44);
    expect(result).toEqual({ items: [], total: 0 });
  });

  it("masks raw database errors with InternalServerError", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "relation public.leads does not exist" },
    });
    const eqMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });

    const mockClient = { from: fromMock } as unknown as SupabaseClient;
    const repo = new LeadRepository(mockClient);

    await expect(repo.findById("550e8400-e29b-41d4-a716-446655440000")).rejects.toThrow(
      InternalServerError,
    );
    consoleSpy.mockRestore();
  });
});
