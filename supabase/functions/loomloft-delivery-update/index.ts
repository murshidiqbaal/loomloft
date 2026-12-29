// Supabase Edge Function: loomloft-delivery-update
// JWT verification: Must be DISABLED (--no-verify-jwt) because Shiprocket sends external
// webhooks without a Supabase JWT; authenticated independently via x-api-key == SHIPROCKET_WEBHOOK_SECRET.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return json({ ok: false, error: "Method not allowed" }, 405);
  }

  const expectedSecret = Deno.env.get("SHIPROCKET_WEBHOOK_SECRET");
  const incomingSecret =
    req.headers.get("x-api-key") ||
    req.headers.get("x-shiprocket-secret") ||
    "";

  if (!expectedSecret || incomingSecret !== expectedSecret) {
    return json({ ok: false, error: "Unauthorized webhook" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const rawBody = await req.text();
    const payload = rawBody.trim()
      ? (JSON.parse(rawBody) as Record<string, unknown>)
      : {};

    const awb = String(payload.awb || payload.awb_code || "").trim();
    const srShipmentId = payload.shipment_id ? Number(payload.shipment_id) : null;
    const srOrderId = payload.sr_order_id ? Number(payload.sr_order_id) : null;
    const orderNumber = String(payload.order_id || payload.channel_order_id || "").trim();

    // Handle legitimate Shiprocket connectivity-test payloads without requiring an AWB
    if (!awb && !srShipmentId && !srOrderId && !orderNumber) {
      return json({
        ok: true,
        test: true,
        message: "LOOMLOFT delivery webhook authenticated and reachable.",
      });
    }

    const currentStatus = String(
      payload.current_status || payload.shipment_status || "IN_TRANSIT"
    ).trim();
    const timestamp = String(
      payload.current_timestamp || payload.etd || new Date().toISOString()
    ).trim();

    const identifierKey = awb || String(srShipmentId || srOrderId || orderNumber);
    const eventHash = `${identifierKey}::${currentStatus}::${timestamp}`;

    const { data: existingEvent, error: dedupErr } = await supabase
      .from("shiprocket_webhook_events")
      .select("event_hash")
      .eq("event_hash", eventHash)
      .maybeSingle();

    if (dedupErr) {
      return json({ ok: false, error: `Deduplication check failed: ${dedupErr.message}` }, 500);
    }

    if (existingEvent) {
      return json({ ok: true, duplicate: true });
    }

    // Match shipment using available Shiprocket identifiers
    let shipment: Record<string, unknown> | null = null;
    const lookupAttempts: Array<{ col: string; val: string | number }> = [];
    if (awb) lookupAttempts.push({ col: "awb_number", val: awb });
    if (srShipmentId) lookupAttempts.push({ col: "shiprocket_shipment_id", val: srShipmentId });
    if (srOrderId) lookupAttempts.push({ col: "shiprocket_order_id", val: srOrderId });
    if (orderNumber) lookupAttempts.push({ col: "order_number", val: orderNumber });

    for (const attempt of lookupAttempts) {
      const { data, error: lookupErr } = await supabase
        .from("shipments")
        .select("*")
        .eq(attempt.col, attempt.val)
        .maybeSingle();

      if (lookupErr) {
        return json({ ok: false, error: `Shipment lookup failed: ${lookupErr.message}` }, 500);
      }
      if (data) {
        shipment = data as Record<string, unknown>;
        break;
      }
    }

    if (shipment) {
      const scans = Array.isArray(payload.scans)
        ? payload.scans
        : Array.isArray(shipment.tracking_history)
          ? shipment.tracking_history
          : [];

      const etd = payload.etd ? String(payload.etd) : shipment.expected_delivery;
      const now = new Date().toISOString();

      const { error: shipUpdateErr } = await supabase
        .from("shipments")
        .update({
          ...(awb && !shipment.awb_number ? { awb_number: awb } : {}),
          shipment_status: currentStatus,
          expected_delivery: etd ?? null,
          last_tracking_update: {
            status: currentStatus,
            timestamp,
            location: payload.current_location || payload.location || null,
          },
          tracking_history: scans,
          updated_at: now,
        })
        .eq("id", String(shipment.id));

      if (shipUpdateErr) {
        return json({ ok: false, error: `Shipment update failed: ${shipUpdateErr.message}` }, 500);
      }

      const mappedOrderStatus = mapShiprocketStatusToOrderStatus(currentStatus);
      const shipmentOrderId = String(shipment.order_id || "");
      const shipmentOrderNumber = String(shipment.order_number || "");

      const orderUpdateQuery = UUID_REGEX.test(shipmentOrderId)
        ? supabase
          .from("customer_orders")
          .update({ order_status: mappedOrderStatus, updated_at: now })
          .eq("id", shipmentOrderId)
        : supabase
          .from("customer_orders")
          .update({ order_status: mappedOrderStatus, updated_at: now })
          .eq("order_number", shipmentOrderNumber);

      const { error: orderUpdateErr } = await orderUpdateQuery;
      if (orderUpdateErr) {
        return json({ ok: false, error: `Order status update failed: ${orderUpdateErr.message}` }, 500);
      }
    }

    // Only mark event as processed AFTER shipment & order updates succeed
    const { error: insertEventErr } = await supabase.from("shiprocket_webhook_events").insert({
      event_hash: eventHash,
      awb_number: awb || null,
      status: currentStatus,
      payload,
    });

    if (insertEventErr && insertEventErr.code !== "23505") {
      return json({ ok: false, error: `Webhook log failed: ${insertEventErr.message}` }, 500);
    }

    return json({ ok: true, matched: Boolean(shipment) });
  } catch (err) {
    return json(
      { ok: false, error: err instanceof Error ? err.message : "Webhook error" },
      500
    );
  }
});
