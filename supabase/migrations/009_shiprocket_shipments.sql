-- ============================================================================
-- LoomLoft Shiprocket Logistics Integration (Supabase PostgreSQL + RLS)
-- ============================================================================

-- 1. Shipments Table (1:1 per order, prevents duplicate Shiprocket shipments)
CREATE TABLE IF NOT EXISTS public.shipments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id TEXT UNIQUE NOT NULL,
  order_number TEXT NOT NULL,
  shiprocket_order_id BIGINT,
  shiprocket_shipment_id BIGINT,
  awb_number TEXT,
  courier_company_id INTEGER,
  courier_name TEXT,
  tracking_url TEXT,
  shipping_charge NUMERIC(12, 2),
  label_url TEXT,
  manifest_url TEXT,
  shipment_status TEXT NOT NULL DEFAULT 'PENDING',
  pickup_status TEXT NOT NULL DEFAULT 'NOT_SCHEDULED',
  pickup_scheduled_date TEXT,
  expected_delivery TEXT,
  weight_kg NUMERIC(8, 3) NOT NULL DEFAULT 0.65,
  length_cm NUMERIC(8, 2) NOT NULL DEFAULT 32,
  breadth_cm NUMERIC(8, 2) NOT NULL DEFAULT 26,
  height_cm NUMERIC(8, 2) NOT NULL DEFAULT 6,
  pickup_location TEXT NOT NULL DEFAULT 'Primary',
  pickup_postcode TEXT,
  last_tracking_update JSONB,
  tracking_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON public.shipments (order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order_number ON public.shipments (order_number);
CREATE INDEX IF NOT EXISTS idx_shipments_awb ON public.shipments (awb_number);
CREATE INDEX IF NOT EXISTS idx_shipments_sr_shipment_id ON public.shipments (shiprocket_shipment_id);

-- 2. Server-Only Shiprocket Auth Token Cache (Never exposed to clients)
CREATE TABLE IF NOT EXISTS public.shiprocket_tokens (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Webhook Idempotency Log
CREATE TABLE IF NOT EXISTS public.shiprocket_webhook_events (
  event_hash TEXT PRIMARY KEY,
  awb_number TEXT,
  status TEXT,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Enable Row Level Security
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shiprocket_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shiprocket_webhook_events ENABLE ROW LEVEL SECURITY;

-- Customers can only view shipments belonging to their own authenticated email orders.
-- Anonymous visitors and other customers cannot read shipments, tokens, or webhook events.
DROP POLICY IF EXISTS "Customers view own shipments" ON public.shipments;
CREATE POLICY "Customers view own shipments"
  ON public.shipments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.customer_orders co
      WHERE co.id::text = shipments.order_id
        AND lower(co.customer_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );
