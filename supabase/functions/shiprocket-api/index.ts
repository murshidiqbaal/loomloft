// Supabase Edge Function: shiprocket-api
// Securely authenticates and proxies Shiprocket API v2 operations.
// Required Secrets: SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// JWT verification: Enabled (accepts SUPABASE_SERVICE_ROLE_KEY Bearer JWT from Next.js server).
// Required Secrets: SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD
// Optional Secrets: SHIPROCKET_CHANNEL_ID, SHIPROCKET_DRY_RUN

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SHIPROCKET_BASE = "https://apiv2.shiprocket.in/v1/external";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function getShiprocketToken(
  supabase: ReturnType<typeof createClient>,
  forceRefresh = false
): Promise<string> {
  if (!forceRefresh) {
    const { data: cached } = await supabase
      .from("shiprocket_tokens")
      .select("token, expires_at")
      .eq("id", 1)
      .maybeSingle();

    if (cached?.token && cached?.expires_at) {
      const expiresMs = new Date(cached.expires_at).getTime();
      if (expiresMs > Date.now() + 60 * 60 * 1000) {
        return cached.token;
      }
    }
  }

  const email = Deno.env.get("SHIPROCKET_EMAIL");
  const password = Deno.env.get("SHIPROCKET_PASSWORD");

  if (!email || !password) {
    throw new Error("Missing SHIPROCKET_EMAIL or SHIPROCKET_PASSWORD secret in Supabase.");
  }

  const authRes = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const authData = await authRes.json();
  const authData = (await authRes.json().catch(() => ({}))) as Record<string, unknown>;
  if (!authRes.ok || !authData?.token) {
    throw new Error(authData?.message || "Shiprocket authentication failed.");
    throw new Error(String(authData?.message || "Shiprocket authentication failed."));
  }

  // Shiprocket tokens remain valid for 10 days; cache for 9 days
  const expiresAt = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from("shiprocket_tokens").upsert(
    {
      id: 1,
      token: authData.token,
      token: String(authData.token),
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  return authData.token;
  return String(authData.token);
}

async function srFetch(
  supabase: ReturnType<typeof createClient>,
  path: string,
  init: RequestInit = {},
  retryOn401 = true
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const token = await getShiprocketToken(supabase, false);
  const res = await fetch(`${SHIPROCKET_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });

  if (res.status === 401 && retryOn401) {
    const freshToken = await getShiprocketToken(supabase, true);
    const retryRes = await fetch(`${SHIPROCKET_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${freshToken}`,
        ...(init.headers || {}),
      },
    });
    const retryData = (await retryRes.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: retryRes.ok, status: retryRes.status, data: retryData };
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authHeader = req.headers.get("authorization") || "";

  if (!serviceKey || authHeader !== `Bearer ${serviceKey}`) {
    return jsonResponse({ success: false, error: "Unauthorized" }, 401);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const dryRun = Deno.env.get("SHIPROCKET_DRY_RUN") === "true";

    const bookingActions = new Set([
      "create_order",
      "assign_awb",
      "generate_label",
      "schedule_pickup",
      "generate_manifest",
      "cancel",
    ]);

    if (dryRun && bookingActions.has(action)) {
      return jsonResponse({
        success: true,
        dry_run: true,
        action,
        message: `SHIPROCKET_DRY_RUN is enabled: "${action}" simulated without contacting Shiprocket booking APIs.`,
      });
    }

    // 1. Test / Verify Authentication
    if (action === "auth") {
      await getShiprocketToken(supabase, true);
      return jsonResponse({ success: true, authenticated: true });
    }

    // 1b. Fetch Registered Pickup Locations from Shiprocket
    if (action === "get_pickup_locations") {
      const res = await srFetch(supabase, "/settings/company/pickup", { method: "GET" });
      if (!res.ok) {
        return jsonResponse(
          {
            success: false,
            error_type: "SELLER_PICKUP_ERROR",
            error: String(res.data?.message || "Failed to fetch Shiprocket pickup locations"),
            data: res.data,
          },
          res.status
        );
      }

      const dataObj = (res.data?.data as Record<string, unknown>) || {};
      const rawList = Array.isArray(dataObj.shipping_address)
        ? (dataObj.shipping_address as Record<string, unknown>[])
        : [];

      const locations = rawList.map((loc) => ({
        id: Number(loc.id || 0),
        pickup_location: String(loc.pickup_location || ""),
        name: String(loc.name || ""),
        email: String(loc.email || ""),
        phone: String(loc.phone || ""),
        address: String(loc.address || ""),
        city: String(loc.city || ""),
        state: String(loc.state || ""),
        country: String(loc.country || "India"),
        pin_code: String(loc.pin_code || ""),
        status: Number(loc.status ?? 1),
      }));

      return jsonResponse({ success: true, locations });
    }

    // 2. Check Courier Serviceability & Shipping Rates
    if (action === "serviceability") {
      const params = new URLSearchParams({
        pickup_postcode: String(body.pickup_postcode || "682017"),
        delivery_postcode: String(body.delivery_postcode || ""),
        weight: String(body.weight || "0.65"),
        cod: String(body.cod ? 1 : 0),
      });
      if (body.length) params.set("length", String(body.length));
      if (body.breadth) params.set("breadth", String(body.breadth));
      if (body.height) params.set("height", String(body.height));

      const res = await srFetch(supabase, `/courier/serviceability/?${params.toString()}`, {
        method: "GET",
      });
      if (!res.ok) {
        return jsonResponse(
          { success: false, error: String(res.data?.message || "Serviceability check failed"), data: res.data },
          res.status
        );
      }
      return jsonResponse({ success: true, data: res.data });
    }

    // 3. Create Shipment (Adhoc Order) — blocks duplicate creation
    // 3. Create Order in Shiprocket — blocks duplicate shipments & persists sync status
    if (action === "create_order") {
      const orderId = String(body.order_id || "");
      if (!orderId) {
        return jsonResponse({ success: false, error: "order_id is required" }, 400);
      }

      const { data: existing } = await supabase
        .from("shipments")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle();

      if (existing?.shiprocket_shipment_id) {
        return jsonResponse({
          success: false,
          error: "A Shiprocket shipment already exists for this order.",
          shipment: existing,
        }, 409);
        if (existing?.shiprocket_shipment_id || existing?.shiprocket_order_id || existing?.sync_status === "SYNCED") {
          return jsonResponse(
            {
              success: false,
              error: "A Shiprocket order/shipment already exists for this order.",
              shipment: existing,
            },
            409
          );
        }

        const payloadObj = ((body.payload as Record<string, unknown>) || {}) as Record<string, unknown>;
        const envChannelId = Deno.env.get("SHIPROCKET_CHANNEL_ID");
        if (!payloadObj.channel_id && envChannelId && /^\d+$/.test(envChannelId.trim())) {
          payloadObj.channel_id = Number(envChannelId.trim());
        }

        const pickupLoc = String(body.pickup_location || payloadObj.pickup_location || "").trim();
        if (!pickupLoc) {
          return jsonResponse(
            {
              success: false,
              error_type: "SELLER_PICKUP_ERROR",
              error: "pickup_location is required. Select a registered Shiprocket pickup location.",
            },
            400
          );
        }

        const endpointPath = payloadObj.channel_id ? "/orders/create" : "/orders/create/adhoc";
        const orderNumber = String(body.order_number || payloadObj.order_id || orderId);
        const now = new Date().toISOString();

        console.info(
          `[shiprocket-api] POST ${SHIPROCKET_BASE}${endpointPath} order="${orderNumber}" pickup="${pickupLoc}" has_channel_id=${Boolean(payloadObj.channel_id)}`
        );

        const res = await srFetch(supabase, endpointPath, {
          method: "POST",
          body: JSON.stringify(payloadObj),
        });

        console.info(
          `[shiprocket-api] status=${res.status} order="${orderNumber}" sr_order_id=${String(res.data?.order_id ?? "none")} sr_shipment_id=${String(res.data?.shipment_id ?? "none")}`
        );

        if (!res.ok || !res.data?.shipment_id) {
          const errMsg = String(res.data?.message || "Failed to create Shiprocket order");
          await supabase.from("shipments").upsert(
            {
              order_id: orderId,
              order_number: orderNumber,
              sync_status: "FAILED",
              sync_error: errMsg,
              last_synced_at: now,
              updated_at: now,
            },
            { onConflict: "order_id" }
          );
          return jsonResponse(
            { success: false, error: errMsg, data: res.data },
            res.status >= 400 ? res.status : 400
          );
        }

        const shipmentRow = {
          order_id: orderId,
          order_number: orderNumber,
          shiprocket_order_id: Number(res.data.order_id),
          shiprocket_shipment_id: Number(res.data.shipment_id),
          awb_number: res.data.awb_code ? String(res.data.awb_code) : null,
          courier_name: res.data.courier_name ? String(res.data.courier_name) : null,
          shipment_status: String(res.data.status || "NEW"),
          sync_status: "SYNCED",
          sync_error: null,
          last_synced_at: now,
          weight_kg: Number(body.weight_kg || 0.65),
          length_cm: Number(body.length_cm || 32),
          breadth_cm: Number(body.breadth_cm || 26),
          height_cm: Number(body.height_cm || 6),
          pickup_location: pickupLoc,
          pickup_postcode: body.pickup_postcode ? String(body.pickup_postcode) : null,
          updated_at: now,
        };
          sync_status: "SYNCED",
          sync_error: null,
          last_synced_at: now,
          weight_kg: Number(body.weight_kg || 0.65),
          length_cm: Number(body.length_cm || 32),
          breadth_cm: Number(body.breadth_cm || 26),
          height_cm: Number(body.height_cm || 6),
          pickup_location: String(body.pickup_location || "Primary"),
          pickup_postcode: body.pickup_postcode ? String(body.pickup_postcode) : null,
          updated_at: new Date().toISOString(),
          updated_at: now,
        };

        const { data: saved } = await supabase
          .from("shipments")
          .upsert(shipmentRow, { onConflict: "order_id" })
          .select()
          .single();

        return jsonResponse({ success: true, shipment: saved, raw: res.data });
      }

      // 4. Assign AWB & Selected Courier
      if (action === "assign_awb") {
        const shipmentId = Number(body.shipment_id);
        const courierId = body.courier_id ? Number(body.courier_id) : undefined;
        const payload: Record<string, unknown> = { shipment_id: shipmentId };
        if (courierId) payload.courier_id = courierId;

        const res = await srFetch(supabase, "/courier/assign/awb", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        const responseObj = (res.data?.response as Record<string, unknown>) || {};
        const awbData = (responseObj?.data as Record<string, unknown>) || {};

        if (!res.ok || !awbData?.awb_code) {
          return jsonResponse(
            {
              success: false,
              error: String(res.data?.message || awbData?.awb_assign_error || "Failed to assign AWB"),
              data: res.data,
            },
            res.status >= 400 ? res.status : 400
          );
        }

        const awbCode = String(awbData.awb_code);
        const courierName = awbData.courier_name ? String(awbData.courier_name) : undefined;
        const trackingUrl = `https://shiprocket.co/tracking/${awbCode}`;

        const { data: saved } = await supabase
          .from("shipments")
          .update({
            awb_number: awbCode,
            courier_company_id: awbData.courier_company_id ? Number(awbData.courier_company_id) : courierId ?? null,
            courier_name: courierName ?? null,
            tracking_url: trackingUrl,
            shipment_status: "AWB_ASSIGNED",
            updated_at: new Date().toISOString(),
          })
          .eq("shiprocket_shipment_id", shipmentId)
          .select()
          .maybeSingle();

        return jsonResponse({ success: true, shipment: saved, raw: res.data });
      }

      // 5. Generate Shipping Label
      if (action === "generate_label") {
        const shipmentId = Number(body.shipment_id);
        const res = await srFetch(supabase, "/courier/generate/label", {
          method: "POST",
          body: JSON.stringify({ shipment_id: [shipmentId] }),
        });

        if (!res.ok || !res.data?.label_url) {
          return jsonResponse(
            { success: false, error: String(res.data?.message || "Failed to generate label"), data: res.data },
            res.status >= 400 ? res.status : 400
          );
        }

        const { data: saved } = await supabase
          .from("shipments")
          .update({
            label_url: String(res.data.label_url),
            updated_at: new Date().toISOString(),
          })
          .eq("shiprocket_shipment_id", shipmentId)
          .select()
          .maybeSingle();

        return jsonResponse({ success: true, shipment: saved, label_url: res.data.label_url });
      }

      // 6. Schedule Pickup
      if (action === "schedule_pickup") {
        const shipmentId = Number(body.shipment_id);
        const pickupDate = body.pickup_date ? String(body.pickup_date) : undefined;
        const payload: Record<string, unknown> = { shipment_id: [shipmentId] };
        if (pickupDate) payload.pickup_date = [pickupDate];

        const res = await srFetch(supabase, "/courier/generate/pickup", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          return jsonResponse(
            { success: false, error: String(res.data?.message || "Failed to schedule pickup"), data: res.data },
            res.status
          );
        }

        const resp = (res.data?.response as Record<string, unknown>) || {};
        const scheduledDate = String(resp.pickup_scheduled_date || pickupDate || "");

        const { data: saved } = await supabase
          .from("shipments")
          .update({
            pickup_status: "SCHEDULED",
            pickup_scheduled_date: scheduledDate || null,
            shipment_status: "PICKUP_SCHEDULED",
            updated_at: new Date().toISOString(),
          })
          .eq("shiprocket_shipment_id", shipmentId)
          .select()
          .maybeSingle();

        return jsonResponse({ success: true, shipment: saved, raw: res.data });
      }

      // 7. Generate Manifest
      if (action === "generate_manifest") {
        const shipmentId = Number(body.shipment_id);
        const res = await srFetch(supabase, "/manifests/generate", {
          method: "POST",
          body: JSON.stringify({ shipment_id: [shipmentId] }),
        });

        if (!res.ok) {
          return jsonResponse(
            { success: false, error: String(res.data?.message || "Failed to generate manifest"), data: res.data },
            res.status
          );
        }

        const manifestUrl = res.data?.manifest_url ? String(res.data.manifest_url) : null;
        const { data: saved } = await supabase
          .from("shipments")
          .update({
            ...(manifestUrl ? { manifest_url: manifestUrl } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("shiprocket_shipment_id", shipmentId)
          .select()
          .maybeSingle();

        return jsonResponse({ success: true, shipment: saved, manifest_url: manifestUrl, raw: res.data });
      }

      // 8. Track Shipment
      if (action === "track") {
        const awb = body.awb ? String(body.awb) : "";
        const shipmentId = body.shipment_id ? Number(body.shipment_id) : 0;
        const path = awb
          ? `/courier/track/awb/${encodeURIComponent(awb)}`
          : `/courier/track/shipment/${shipmentId}`;

        const res = await srFetch(supabase, path, { method: "GET" });
        if (!res.ok) {
          return jsonResponse(
            { success: false, error: String(res.data?.message || "Failed to fetch tracking"), data: res.data },
            res.status
          );
        }

        const trackingData = (res.data?.tracking_data as Record<string, unknown>) || {};
        const shipmentTracks = Array.isArray(trackingData.shipment_track)
          ? (trackingData.shipment_track as Record<string, unknown>[])
          : [];
        const activities = Array.isArray(trackingData.shipment_track_activities)
          ? (trackingData.shipment_track_activities as Record<string, unknown>[])
          : [];
        const currentStatus = String(
          shipmentTracks[0]?.current_status || trackingData.track_status || "IN_TRANSIT"
        );
        const etd = trackingData.etd ? String(trackingData.etd) : undefined;

        const filterField = awb ? "awb_number" : "shiprocket_shipment_id";
        const filterValue = awb || shipmentId;

        const { data: saved } = await supabase
          .from("shipments")
          .update({
            shipment_status: currentStatus,
            ...(etd ? { expected_delivery: etd } : {}),
            last_tracking_update: activities[0] ?? shipmentTracks[0] ?? null,
            tracking_history: activities,
            updated_at: new Date().toISOString(),
          })
          .eq(filterField, filterValue)
          .select()
          .maybeSingle();

        return jsonResponse({ success: true, shipment: saved, tracking: trackingData });
      }

      // 9. Cancel Shipment / Order
      if (action === "cancel") {
        const shiprocketOrderId = Number(body.shiprocket_order_id);
        const res = await srFetch(supabase, "/orders/cancel", {
          method: "POST",
          body: JSON.stringify({ ids: [shiprocketOrderId] }),
        });

        if (!res.ok) {
          return jsonResponse(
            { success: false, error: String(res.data?.message || "Cancellation failed"), data: res.data },
            res.status
          );
        }

        const { data: saved } = await supabase
          .from("shipments")
          .update({
            shipment_status: "CANCELLED",
            updated_at: new Date().toISOString(),
          })
          .eq("shiprocket_order_id", shiprocketOrderId)
          .select()
          .maybeSingle();

        return jsonResponse({ success: true, shipment: saved, raw: res.data });
      }

      return jsonResponse({ success: false, error: `Unknown action: ${action}` }, 400);
    } catch (err) {
      return jsonResponse(
        { success: false, error: err instanceof Error ? err.message : "Shiprocket function error" },
        500
      );
    }
  });
