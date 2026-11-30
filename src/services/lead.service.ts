import { ConflictError, NotFoundError, UnprocessableEntityError } from "@/lib/utils/errors";
import { normalizeCanadianPhone, normalizeEmail } from "@/lib/utils/phone";
import type { CreateLeadInput, UpdateLeadInput } from "@/lib/validation/lead-schema";
import { LeadRepository } from "@/repositories/lead.repository";
import type {
  Lead,
  LeadListFilters,
  LeadNote,
  LeadRepositoryPort,
  LeadStatus,
  PaginatedLeads,
} from "@/types/lead";

export const ALLOWED_STATUS_TRANSITIONS: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ["contacted"],
  contacted: ["qualified", "closed_lost"],
  qualified: ["closed_won", "closed_lost"],
  closed_won: [],
  closed_lost: [],
};

export class LeadService {
  private readonly repository: LeadRepositoryPort;

  constructor(repository: LeadRepositoryPort = new LeadRepository()) {
    this.repository = repository;
  }

  async createLead(input: CreateLeadInput): Promise<Lead> {
    const normalizedPhone = normalizeCanadianPhone(input.phone);
    const email = input.email ?? null;
    const normalizedEmail = email ? normalizeEmail(email) : null;

    const existing = await this.repository.findDuplicate(normalizedPhone, normalizedEmail);

    if (existing) {
      const matchedFields: string[] = [];
      if (existing.normalized_phone === normalizedPhone) {
        matchedFields.push("phone");
      }
      if (normalizedEmail && existing.normalized_email === normalizedEmail) {
        matchedFields.push("email");
      }

      throw new ConflictError("A lead with matching contact details already exists", {
        existingLeadId: existing.id,
        matchedOn: matchedFields,
      });
    }

    return this.repository.create({
      name: input.name,
      phone: input.phone,
      normalized_phone: normalizedPhone,
      email,
      normalized_email: normalizedEmail,
      source: input.source,
      budget: input.budget ?? null,
      looking_for: input.looking_for ?? null,
    });
  }

  async getLeadById(id: string): Promise<Lead> {
    const lead = await this.repository.findById(id);
    if (!lead) {
      throw new NotFoundError(`Lead '${id}' was not found`);
    }
    return lead;
  }

  async listLeads(filters: LeadListFilters): Promise<PaginatedLeads> {
    const { items, total } = await this.repository.list(filters);
    const totalPages = total === 0 ? 0 : Math.ceil(total / filters.limit);

    return {
      items,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages,
      },
    };
  }

  async updateLead(id: string, input: UpdateLeadInput): Promise<Lead> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Lead '${id}' was not found`);
    }

    const updates: { status?: LeadStatus; notes?: LeadNote[] } = {};

    if (input.status !== undefined) {
      this.assertValidStatusTransition(existing.status, input.status);
      updates.status = input.status;
    }

    if (input.note !== undefined) {
      const existingNotes = Array.isArray(existing.notes) ? existing.notes : [];
      updates.notes = [
        ...existingNotes,
        {
          content: input.note,
          created_at: new Date().toISOString(),
        },
      ];
    }

    const updated = await this.repository.update(id, updates);
    if (!updated) {
      throw new NotFoundError(`Lead '${id}' was not found`);
    }

    return updated;
  }

  private assertValidStatusTransition(currentStatus: LeadStatus, nextStatus: LeadStatus): void {
    const allowedTargets = ALLOWED_STATUS_TRANSITIONS[currentStatus];

    if (allowedTargets.length === 0) {
      throw new UnprocessableEntityError(
        `Lead is in terminal status '${currentStatus}' and cannot transition to '${nextStatus}'`,
        { currentStatus, requestedStatus: nextStatus, allowedTransitions: [] },
      );
    }

    if (!allowedTargets.includes(nextStatus)) {
      throw new UnprocessableEntityError(
        `Invalid status transition from '${currentStatus}' to '${nextStatus}'`,
        {
          currentStatus,
          requestedStatus: nextStatus,
          allowedTransitions: allowedTargets,
        },
      );
    }
  }
}
