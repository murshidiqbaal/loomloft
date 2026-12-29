-- ============================================================================
-- LoomLoft Offer Products: Dedicated Storage Bucket + Database Table
-- ============================================================================

-- 1. Separate Supabase Storage Bucket for Offer Products
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'loomloft-offer-products',
  'loomloft-offer-products',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

DO $$ BEGIN
  CREATE POLICY "Public read loomloft-offer-products"
    ON storage.objects
    FOR SELECT
    USING (bucket_id = 'loomloft-offer-products');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Offer Products Table
CREATE TABLE IF NOT EXISTS public.offer_products (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  offer_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  original_price NUMERIC(12, 2),
  badge_text TEXT NOT NULL DEFAULT 'LIMITED OFFER',
  cta_label TEXT NOT NULL DEFAULT 'Explore Offer',
  cta_href TEXT NOT NULL DEFAULT '/products',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.offer_products ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Public read offer_products"
    ON public.offer_products
    FOR SELECT
    TO anon, authenticated
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
