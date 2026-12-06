-- ============================================================================
-- LoomLoft Supabase Keep-Alive (Heartbeat) & Product Storage Setup
-- ============================================================================

-- 1. Project Heartbeat Table
CREATE TABLE IF NOT EXISTS public.project_heartbeat (
  id INTEGER PRIMARY KEY,
  project_name TEXT NOT NULL,
  last_ping TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active'
);

-- Seed the single fixed heartbeat record (id = 1)
INSERT INTO public.project_heartbeat (id, project_name, status, last_ping)
VALUES (1, 'LOOMLOFT', 'active', NOW())
ON CONFLICT (id) DO UPDATE
SET project_name = EXCLUDED.project_name,
    status = EXCLUDED.status,
    last_ping = NOW();

-- Enable Row Level Security (no public/anon insert or update policies)
ALTER TABLE public.project_heartbeat ENABLE ROW LEVEL SECURITY;

-- 2. Supabase Storage Bucket: loomloft-products (10 MB max per file, public read)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'loomloft-products',
  'loomloft-products',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

-- Public read access for published product images in loomloft-products
DO $$ BEGIN
  CREATE POLICY "Public read loomloft-products"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'loomloft-products');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
