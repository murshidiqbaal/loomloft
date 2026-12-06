-- ============================================================================
-- LoomLoft 3-Bucket Storage Setup:
--   1. loomloft-sarees  (Sarees, Kanchipuram, Banarasi, Bridal, Zari)
--   2. loomloft-nighty  (Nighty, Nightwear, Loungewear, Slips)
--   3. loomloft-common  (All other categories & general media)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('loomloft-sarees', 'loomloft-sarees', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('loomloft-nighty', 'loomloft-nighty', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('loomloft-common', 'loomloft-common', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

DO $$ BEGIN
  CREATE POLICY "Public read loomloft-sarees" ON storage.objects FOR SELECT USING (bucket_id = 'loomloft-sarees');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read loomloft-nighty" ON storage.objects FOR SELECT USING (bucket_id = 'loomloft-nighty');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read loomloft-common" ON storage.objects FOR SELECT USING (bucket_id = 'loomloft-common');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
