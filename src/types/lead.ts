export type LeadSource = "website" | "instagram" | "facebook" | "phone" | "referral";

export type LeadStatus = "new" | "contacted" | "qualified" | "closed_won" | "closed_lost";

export interface LeadNote {
  content: string;
  created_at: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  normalized_phone: string;
  email: string | null;
  normalized_email: string | null;
  source: LeadSource;
  budget: number | null;
  looking_for: string | null;
  status: LeadStatus;
  notes: LeadNote[];
  created_at: string;
  updated_at: string;
}

export interface NewLeadRecord {
  name: string;
  phone: string;
  normalized_phone: string;
  email: string | null;
  normalized_email: string | null;
  source: LeadSource;
  budget: number | null;
  looking_for: string | null;
}

export interface LeadListFilters {
  status?: LeadStatus;
  source?: LeadSource;
  page: number;
  limit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedLeads {
  items: Lead[];
  pagination: PaginationMeta;
}

export interface LeadRepositoryPort {
  findDuplicate(normalizedPhone: string, normalizedEmail: string | null): Promise<Lead | null>;
  create(record: NewLeadRecord): Promise<Lead>;
  findById(id: string): Promise<Lead | null>;
  list(filters: LeadListFilters): Promise<{ items: Lead[]; total: number }>;
  update(id: string, updates: { status?: LeadStatus; notes?: LeadNote[] }): Promise<Lead | null>;
}
