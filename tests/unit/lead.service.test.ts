import { describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError, UnprocessableEntityError } from "@/lib/utils/errors";
import { LeadService } from "@/services/lead.service";
import type { Lead, LeadRepositoryPort } from "@/types/lead";

function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    name: "Jane Doe",
    phone: "(416) 555-0123",
    normalized_phone: "+14165550123",
    email: "Jane@Example.com",
    normalized_email: "jane@example.com",
    source: "website",
    budget: 750000,
    looking_for: "Detached home",
    status: "new",
    notes: [],
    created_at: "2026-11-30T12:00:00.000Z",
    updated_at: "2026-11-30T12:00:00.000Z",
    ...overrides,
  };
}

function createMockRepo(): LeadRepositoryPort {
  return {
    findDuplicate: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockImplementation(async (record) => makeLead({ ...record })),
    findById: vi.fn().mockResolvedValue(null),
    list: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    update: vi.fn().mockResolvedValue(null),
  };
}

describe("LeadService", () => {
  describe("createLead", () => {
    it("normalizes phone and email and creates a new lead", async () => {
      const repo = createMockRepo();
      const service = new LeadService(repo);

      const created = await service.createLead({
        name: "Jane Doe",
        phone: "(416) 555-0123",
        email: "Jane@Example.COM",
        source: "website",
        budget: 750000,
        looking_for: "Condo",
      });

      expect(repo.findDuplicate).toHaveBeenCalledWith("+14165550123", "jane@example.com");
      expect(repo.create).toHaveBeenCalledWith({
        name: "Jane Doe",
        phone: "(416) 555-0123",
        normalized_phone: "+14165550123",
        email: "Jane@Example.COM",
        normalized_email: "jane@example.com",
        source: "website",
        budget: 750000,
        looking_for: "Condo",
      });
      expect(created.status).toBe("new");
    });

    it("throws ConflictError when duplicate phone exists", async () => {
      const repo = createMockRepo();
      vi.mocked(repo.findDuplicate).mockResolvedValue(makeLead());
      const service = new LeadService(repo);

      await expect(
        service.createLead({
          name: "Another Person",
          phone: "416-555-0123",
          source: "phone",
        }),
      ).rejects.toThrow(ConflictError);
    });

    it("throws ConflictError when duplicate email exists", async () => {
      const repo = createMockRepo();
      vi.mocked(repo.findDuplicate).mockResolvedValue(
        makeLead({ normalized_phone: "+16045550199", normalized_email: "jane@example.com" }),
      );
      const service = new LeadService(repo);

      await expect(
        service.createLead({
          name: "Jane Doe",
          phone: "416-555-0123",
          email: "JANE@example.com",
          source: "instagram",
        }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe("getLeadById", () => {
    it("returns the lead when found", async () => {
      const repo = createMockRepo();
      const existing = makeLead();
      vi.mocked(repo.findById).mockResolvedValue(existing);
      const service = new LeadService(repo);

      await expect(service.getLeadById(existing.id)).resolves.toEqual(existing);
    });

    it("throws NotFoundError when lead does not exist", async () => {
      const repo = createMockRepo();
      const service = new LeadService(repo);

      await expect(service.getLeadById("550e8400-e29b-41d4-a716-446655440000")).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe("listLeads", () => {
    it("computes pagination metadata accurately", async () => {
      const repo = createMockRepo();
      vi.mocked(repo.list).mockResolvedValue({ items: [makeLead()], total: 45 });
      const service = new LeadService(repo);

      const result = await service.listLeads({ page: 2, limit: 20, status: "new" });
      expect(result.pagination).toEqual({
        page: 2,
        limit: 20,
        total: 45,
        totalPages: 3,
      });
    });

    it("returns totalPages=0 when no leads match", async () => {
      const repo = createMockRepo();
      const service = new LeadService(repo);

      const result = await service.listLeads({ page: 1, limit: 20 });
      expect(result.pagination.totalPages).toBe(0);
    });
  });

  describe("updateLead", () => {
    it("allows valid status transitions", async () => {
      const repo = createMockRepo();
      const existing = makeLead({ status: "new" });
      vi.mocked(repo.findById).mockResolvedValue(existing);
      vi.mocked(repo.update).mockResolvedValue(makeLead({ status: "contacted" }));
      const service = new LeadService(repo);

      const updated = await service.updateLead(existing.id, { status: "contacted" });
      expect(updated.status).toBe("contacted");
      expect(repo.update).toHaveBeenCalledWith(existing.id, { status: "contacted" });
    });

    it("rejects invalid status transitions with UnprocessableEntityError", async () => {
      const repo = createMockRepo();
      const existing = makeLead({ status: "new" });
      vi.mocked(repo.findById).mockResolvedValue(existing);
      const service = new LeadService(repo);

      await expect(service.updateLead(existing.id, { status: "qualified" })).rejects.toThrow(
        UnprocessableEntityError,
      );
      expect(repo.update).not.toHaveBeenCalled();
    });

    it("rejects transitions out of terminal closed statuses", async () => {
      const repo = createMockRepo();
      vi.mocked(repo.findById).mockResolvedValue(makeLead({ status: "closed_won" }));
      const service = new LeadService(repo);

      await expect(
        service.updateLead("550e8400-e29b-41d4-a716-446655440000", { status: "qualified" }),
      ).rejects.toThrow(UnprocessableEntityError);

      vi.mocked(repo.findById).mockResolvedValue(makeLead({ status: "closed_lost" }));
      await expect(
        service.updateLead("550e8400-e29b-41d4-a716-446655440000", { status: "contacted" }),
      ).rejects.toThrow(UnprocessableEntityError);
    });

    it("appends notes while preserving previous note history", async () => {
      const repo = createMockRepo();
      const priorNote = { content: "Initial call", created_at: "2026-11-30T10:00:00.000Z" };
      const existing = makeLead({ status: "contacted", notes: [priorNote] });
      vi.mocked(repo.findById).mockResolvedValue(existing);
      vi.mocked(repo.update).mockImplementation(async (_id, updates) =>
        makeLead({
          status: updates.status ?? existing.status,
          notes: updates.notes ?? existing.notes,
        }),
      );
      const service = new LeadService(repo);

      const updated = await service.updateLead(existing.id, {
        status: "qualified",
        note: "Pre-approved for 800k",
      });

      expect(updated.status).toBe("qualified");
      expect(updated.notes).toHaveLength(2);
      expect(updated.notes[0]).toEqual(priorNote);
      expect(updated.notes[1]?.content).toBe("Pre-approved for 800k");
      expect(updated.notes[1]?.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it("throws NotFoundError when updating a nonexistent lead", async () => {
      const repo = createMockRepo();
      const service = new LeadService(repo);

      await expect(
        service.updateLead("550e8400-e29b-41d4-a716-446655440000", { note: "Test" }),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
