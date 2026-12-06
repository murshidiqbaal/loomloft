-- ============================================================================
-- LoomLoft Offers & Privilege Discounts Table (Supabase PostgreSQL)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.offers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  badge_text TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'PERCENTAGE' CHECK (type IN ('PERCENTAGE', 'FIXED')),
  discount_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
  start_at TEXT NOT NULL DEFAULT '',
  end_at TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'SCHEDULED')),
  scope TEXT NOT NULL DEFAULT 'All Handloom Weaves',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Public read active offers" ON public.offers FOR SELECT USING (status = 'ACTIVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
