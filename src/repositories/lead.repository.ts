import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/database/supabase";
import { InternalServerError } from "@/lib/utils/errors";
import type {
  Lead,
  LeadListFilters,
  LeadNote,
  LeadRepositoryPort,
  LeadStatus,
  NewLeadRecord,
} from "@/types/lead";

export class LeadRepository implements LeadRepositoryPort {
  private readonly clientProvider: () => SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.clientProvider = client ? () => client : getSupabaseClient;
  }

  async findDuplicate(
    normalizedPhone: string,
    normalizedEmail: string | null,
  ): Promise<Lead | null> {
    const client = this.clientProvider();

    const phoneQuery = client
      .from("leads")
      .select("*")
      .eq("normalized_phone", normalizedPhone)
      .limit(1)
      .maybeSingle();

    const emailQuery = normalizedEmail
      ? client
          .from("leads")
          .select("*")
          .eq("normalized_email", normalizedEmail)
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null });

    const [phoneResult, emailResult] = await Promise.all([phoneQuery, emailQuery]);

    if (phoneResult.error) {
      console.error("Database error checking phone duplicate:", phoneResult.error);
      throw new InternalServerError("Failed to check duplicate lead");
    }

    if (phoneResult.data) {
      return phoneResult.data as Lead;
    }

    if (emailResult.error) {
      console.error("Database error checking email duplicate:", emailResult.error);
      throw new InternalServerError("Failed to check duplicate lead");
    }

    return (emailResult.data as Lead | null) ?? null;
  }

  async create(record: NewLeadRecord): Promise<Lead> {
    const client = this.clientProvider();

    const { data, error } = await client
      .from("leads")
      .insert({
        ...record,
        status: "new",
        notes: [],
      })
      .select("*")
      .single();

    if (error || !data) {
      console.error("Database error creating lead:", error);
      throw new InternalServerError("Failed to create lead");
    }

    return data as Lead;
  }

  async findById(id: string): Promise<Lead | null> {
    const client = this.clientProvider();

    const { data, error } = await client.from("leads").select("*").eq("id", id).maybeSingle();

    if (error) {
      console.error("Database error fetching lead by ID:", error);
      throw new InternalServerError("Failed to retrieve lead");
    }

    return (data as Lead | null) ?? null;
  }

  async list(filters: LeadListFilters): Promise<{ items: Lead[]; total: number }> {
    const client = this.clientProvider();

    let query = client.from("leads").select("*", { count: "exact" });

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.source) {
      query = query.eq("source", filters.source);
    }

    const from = (filters.page - 1) * filters.limit;
    const to = from + filters.limit - 1;

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("Database error listing leads:", error);
      throw new InternalServerError("Failed to list leads");
    }

    return {
      items: (data ?? []) as Lead[],
      total: count ?? 0,
    };
  }

  async update(
    id: string,
    updates: { status?: LeadStatus; notes?: LeadNote[] },
  ): Promise<Lead | null> {
    const client = this.clientProvider();

    const { data, error } = await client
      .from("leads")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Database error updating lead:", error);
      throw new InternalServerError("Failed to update lead");
    }

    return (data as Lead | null) ?? null;
  }
}
