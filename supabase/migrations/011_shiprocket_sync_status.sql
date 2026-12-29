-- ============================================================================
-- LoomLoft Shiprocket Sync Status & Error Tracking
-- ============================================================================

ALTER TABLE public.shipments
  ADD COLUMN IF NOT EXISTS sync_status TEXT NOT NULL DEFAULT 'NOT_SYNCED'
    CHECK (sync_status IN ('NOT_SYNCED', 'SYNCING', 'SYNCED', 'FAILED')),
  ADD COLUMN IF NOT EXISTS sync_error TEXT,
  ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ;
