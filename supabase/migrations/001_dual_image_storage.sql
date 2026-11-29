-- ============================================================================
-- LoomLoft Dual Image Storage Schema (Supabase PostgreSQL)
-- Providers: 'supabase' (Supabase Storage) | 'neon' (Neon Object Storage)
-- ============================================================================

-- 1. Product Images Table
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  storage_provider TEXT NOT NULL CHECK (storage_provider IN ('supabase', 'neon')),
  storage_bucket TEXT NOT NULL,
  storage_object_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  alt_text TEXT DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  upload_status TEXT NOT NULL DEFAULT 'completed' CHECK (upload_status IN ('pending', 'completed', 'failed', 'missing')),
  checksum TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (storage_provider, storage_object_key)
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images (product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_provider ON public.product_images (storage_provider);
CREATE INDEX IF NOT EXISTS idx_product_images_status ON public.product_images (upload_status);

-- 2. Reusable Media Assets Table (collections, banners, homepage, logos, etc.)
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_type TEXT NOT NULL CHECK (asset_type IN ('product', 'collection', 'banner', 'logo', 'homepage', 'promotional', 'general')),
  entity_id TEXT,
  storage_provider TEXT NOT NULL CHECK (storage_provider IN ('supabase', 'neon')),
  storage_bucket TEXT NOT NULL,
  storage_object_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  alt_text TEXT DEFAULT '',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  upload_status TEXT NOT NULL DEFAULT 'completed' CHECK (upload_status IN ('pending', 'completed', 'failed', 'missing')),
  checksum TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (storage_provider, storage_object_key)
);

CREATE INDEX IF NOT EXISTS idx_media_assets_type ON public.media_assets (asset_type);
CREATE INDEX IF NOT EXISTS idx_media_assets_provider ON public.media_assets (storage_provider);
CREATE INDEX IF NOT EXISTS idx_media_assets_entity ON public.media_assets (entity_id);

-- 3. Storage Allocation Settings Table (single-row config)
CREATE TABLE IF NOT EXISTS public.storage_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  supabase_allocation_percent INTEGER NOT NULL DEFAULT 50 CHECK (supabase_allocation_percent >= 0 AND supabase_allocation_percent <= 100),
  neon_allocation_percent INTEGER NOT NULL DEFAULT 50 CHECK (neon_allocation_percent >= 0 AND neon_allocation_percent <= 100),
  auto_routing_enabled BOOLEAN NOT NULL DEFAULT true,
  supabase_enabled BOOLEAN NOT NULL DEFAULT true,
  neon_enabled BOOLEAN NOT NULL DEFAULT true,
  fallback_provider TEXT CHECK (fallback_provider IN ('supabase', 'neon', 'none')) DEFAULT 'supabase',
  category_overrides JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT allocation_sum_100 CHECK (supabase_allocation_percent + neon_allocation_percent = 100)
);

INSERT INTO public.storage_settings (id, supabase_allocation_percent, neon_allocation_percent)
VALUES (1, 50, 50)
ON CONFLICT (id) DO NOTHING;

-- 4. Storage Migration & Audit Logs Table
CREATE TABLE IF NOT EXISTS public.storage_migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_table TEXT NOT NULL CHECK (asset_table IN ('product_images', 'media_assets')),
  asset_id UUID NOT NULL,
  source_provider TEXT NOT NULL CHECK (source_provider IN ('supabase', 'neon')),
  destination_provider TEXT NOT NULL CHECK (destination_provider IN ('supabase', 'neon')),
  source_key TEXT NOT NULL,
  destination_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'rolled_back')),
  file_size BIGINT DEFAULT 0,
  checksum_verified BOOLEAN DEFAULT false,
  dry_run BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_storage_migrations_created ON public.storage_migrations (created_at DESC);

-- 5. Row-Level Security (RLS)
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_migrations ENABLE ROW LEVEL SECURITY;

-- Public read access for storefront images
DO $$ BEGIN
  CREATE POLICY "Public read product_images" ON public.product_images FOR SELECT USING (upload_status = 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read media_assets" ON public.media_assets FOR SELECT USING (upload_status = 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
