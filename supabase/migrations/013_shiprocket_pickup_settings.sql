-- ============================================================================
-- LoomLoft Store Default Shiprocket Pickup Location (extends storage_settings)
-- ============================================================================

ALTER TABLE public.storage_settings
  ADD COLUMN IF NOT EXISTS shiprocket_pickup_location TEXT,
  ADD COLUMN IF NOT EXISTS shiprocket_pickup_postcode TEXT;
