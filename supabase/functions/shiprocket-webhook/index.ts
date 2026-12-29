// Supabase Edge Function: shiprocket-webhook
// Receives Shiprocket tracking webhooks, validates secret, deduplicates events,
// and updates public.shipments and public.customer_orders.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function mapShiprocketStatusToOrderStatus(srStatus: string): string {
  const s = srStatus.toUpperCase();
  if (s.includes("DELIVERED")) return "DELIVERED";
  if (s.includes("OUT FOR DELIVERY")) return "OUT_FOR_DELIVERY";
  if (s.includes("IN TRANSIT") || s.includes("DISPATCHED")) return "IN_TRANSIT";
  if (s.includes("PICKED UP") || s.includes("SHIPPED")) return "SHIPPED";
  if (s.includes("CANCEL")) return "CANCELLED";
  if (s.includes("RTO") || s.includes("RETURN")) return "RETURNED";
  return "PROCESSING";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  const expectedSecret = Deno.env.get("SHIPROCKET_WEBHOOK_SECRET");
  const incomingSecret =
    req.headers.get("x-api-key") ||
    req.headers.get("x-shiprocket-secret") ||
    "";

  if (!expectedSecret || incomingSecret !== expectedSecret) {
    return new Response(JSON.stringify({ error: "Unauthorized webhook" }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const payload = (await req.json()) as Record<string, unknown>;
    const awb = String(payload.awb || payload.awb_code || "").trim();
    const currentStatus = String(
      payload.current_status || payload.shipment_status || "IN_TRANSIT"
    ).trim();
    const timestamp = String(
      payload.current_timestamp || payload.etd || new Date().toISOString()
    ).trim();

    if (!awb) {
      return new Response(JSON.stringify({ ok: true, ignored: "Missing AWB" }), { status: 200 });
    }

    const eventHash = `${awb}::${currentStatus}::${timestamp}`;
    const { data: existingEvent } = await supabase
      .from("shiprocket_webhook_events")
      .select("event_hash")
      .eq("event_hash", eventHash)
      .maybeSingle();

    if (existingEvent) {
      return new Response(JSON.stringify({ ok: true, duplicate: true }), { status: 200 });
    }

    await supabase.from("shiprocket_webhook_events").insert({
      event_hash: eventHash,
      awb_number: awb,
      status: currentStatus,
      payload,
    });

    const { data: shipment } = await supabase
      .from("shipments")
      .select("*")
      .eq("awb_number", awb)
      .maybeSingle();

    if (shipment) {
      const scans = Array.isArray(payload.scans)
        ? payload.scans
        : Array.isArray(shipment.tracking_history)
          ? shipment.tracking_history
          : [];

      const etd = payload.etd ? String(payload.etd) : shipment.expected_delivery;

      await supabase
        .from("shipments")
        .update({
          shipment_status: currentStatus,
          expected_delivery: etd ?? null,
          last_tracking_update: {
            status: currentStatus,
            timestamp,
            location: payload.current_location || payload.location || null,
          },
          tracking_history: scans,
          updated_at: new Date().toISOString(),
        })
        .eq("id", shipment.id);

      const mappedOrderStatus = mapShiprocketStatusToOrderStatus(currentStatus);
      await supabase
        .from("customer_orders")
        .update({
          order_status: mappedOrderStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", shipment.order_id);
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : "Webhook error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
