-- ============================================================================
-- LoomLoft Realtime Orders & Tracking Events (Supabase PostgreSQL)
-- ============================================================================

-- 1. Persistent Order Tracking Events Table
CREATE TABLE IF NOT EXISTS public.order_tracking_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id UUID NOT NULL REFERENCES public.customer_orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT,
  courier_name TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  expected_delivery TEXT,
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_by_name TEXT NOT NULL DEFAULT 'Automated Dispatch',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_tracking_events_order_id
  ON public.order_tracking_events (order_id);

ALTER TABLE public.order_tracking_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers view own tracking events" ON public.order_tracking_events;
CREATE POLICY "Customers view own tracking events"
  ON public.order_tracking_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.customer_orders co
      WHERE co.id = order_tracking_events.order_id
        AND lower(co.customer_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

-- 2. Enable Supabase Realtime Publication on Orders & Shipments
ALTER TABLE public.customer_orders REPLICA IDENTITY FULL;
ALTER TABLE public.customer_order_items REPLICA IDENTITY FULL;
ALTER TABLE public.shipments REPLICA IDENTITY FULL;
ALTER TABLE public.order_tracking_events REPLICA IDENTITY FULL;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_orders;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_order_items;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.shipments;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.order_tracking_events;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
