-- Migration: 001_create_leads.sql
-- Description: Creates the leads table, constraints, indexes, RLS, and updated_at trigger.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) > 0),
  phone TEXT NOT NULL CHECK (char_length(btrim(phone)) > 0),
  normalized_phone TEXT NOT NULL CHECK (normalized_phone ~ '^\+1[2-9][0-9]{9}$'),
  email TEXT NULL,
  normalized_email TEXT NULL,
  source TEXT NOT NULL CHECK (source IN ('website', 'instagram', 'facebook', 'phone', 'referral')),
  budget NUMERIC NULL CHECK (budget IS NULL OR budget >= 0),
  looking_for TEXT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'closed_won', 'closed_lost')),
  notes JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(notes) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for filtering, deterministic pagination, and duplicate lookup
CREATE INDEX IF NOT EXISTS idx_leads_status
  ON public.leads (status);

CREATE INDEX IF NOT EXISTS idx_leads_source
  ON public.leads (source);

CREATE INDEX IF NOT EXISTS idx_leads_created_at_id
  ON public.leads (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_leads_normalized_phone
  ON public.leads (normalized_phone);

CREATE INDEX IF NOT EXISTS idx_leads_normalized_email
  ON public.leads (normalized_email)
  WHERE normalized_email IS NOT NULL;

-- Automatic updated_at maintenance
CREATE OR REPLACE FUNCTION public.set_leads_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_leads_set_updated_at ON public.leads;

CREATE TRIGGER trg_leads_set_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.set_leads_updated_at();

-- Defense-in-depth: enable RLS with no public/anon policies.
-- Server-side service_role key bypasses RLS.
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
