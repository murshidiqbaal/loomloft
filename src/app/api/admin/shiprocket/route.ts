import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getOrderById } from "@/lib/db/orders";
import {
  buildShiprocketOrderPayload,
  callShiprocketEdgeFunction,
  getDefaultPickupSettings,
  getShipmentByOrderId,
  inspectShiprocketPayload,
  recordShipmentSyncState,
  saveDefaultPickupSettings,
  validateShiprocketInputs,
  type ShiprocketPickupLocation,
  type ShiprocketShipmentRow,
} from "@/lib/shiprocket";

export const dynamic = "force-dynamic";

const BOOKING_ACTIONS = new Set([
  "create_order",
  "assign_awb",
  "generate_label",
  "schedule_pickup",
  "generate_manifest",
  "cancel",
]);

function isDryRunEnabled(body: Record<string, unknown>): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return process.env.SHIPROCKET_DRY_RUN === "true" || body.dry_run === true;
}

export async function GET(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const orderId = req.nextUrl.searchParams.get("orderId");
  if (!orderId) {
    return NextResponse.json({ success: false, error: "Missing orderId" }, { status: 400 });
  }

  const [shipment, defaults] = await Promise.all([
    getShipmentByOrderId(orderId),
    getDefaultPickupSettings(),
  ]);

  return NextResponse.json({
    success: true,
    shipment,
    defaultPickupLocation: defaults.pickupLocation,
    defaultPickupPostcode: defaults.pickupPostcode,
    dryRun: process.env.NODE_ENV !== "production" && process.env.SHIPROCKET_DRY_RUN === "true",
  });
}

export async function POST(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const orderId = String(body.orderId || "");
    const dryRun = isDryRunEnabled(body);

    if (action === "get_pickup_locations") {
      const [res, defaults] = await Promise.all([
        callShiprocketEdgeFunction({ action: "get_pickup_locations" }),
        getDefaultPickupSettings(),
      ]);
      return NextResponse.json(
        {
          ...res.data,
          defaultPickupLocation: defaults.pickupLocation,
          defaultPickupPostcode: defaults.pickupPostcode,
        },
        { status: res.status }
      );
    }

    if (action === "save_default_pickup") {
      const pickupLocation = String(body.pickup_location || "").trim();
      const pickupPostcode = String(body.pickup_postcode || "").trim();
      if (!pickupLocation) {
        return NextResponse.json(
          { success: false, error: "pickup_location is required" },
          { status: 400 }
        );
      }
      const saved = await saveDefaultPickupSettings(pickupLocation, pickupPostcode);
      return NextResponse.json({ success: saved, pickupLocation, pickupPostcode });
    }

    if (action === "serviceability") {
      const deliveryPin = String(body.delivery_postcode || "").trim();
      const pickupPin = String(body.pickup_postcode || "").trim();
      const weight = Number(body.weight || 0);
      if (!/^\d{6}$/.test(deliveryPin) || !/^\d{6}$/.test(pickupPin)) {
        return NextResponse.json(
          { success: false, error: "Both origin and delivery PIN codes must be 6 digits." },
          { status: 400 }
        );
      }
      if (!weight || weight <= 0) {
        return NextResponse.json(
          { success: false, error: "Package weight must be greater than 0 kg." },
          { status: 400 }
        );
      }
    }

    if (action === "preview_payload" || action === "create_order") {
      if (!orderId) {
        return NextResponse.json({ success: false, error: "Missing orderId" }, { status: 400 });
      }

      const order = await getOrderById(orderId);
      if (!order) {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
      }

      const defaults = await getDefaultPickupSettings();
      const pkg = {
        weight_kg: Number(body.weight_kg || 0),
        length_cm: Number(body.length_cm || 0),
        breadth_cm: Number(body.breadth_cm || 0),
        height_cm: Number(body.height_cm || 0),
        pickup_location: String(
          body.pickup_location || defaults.pickupLocation || ""
        ).trim(),
        pickup_postcode: body.pickup_postcode
          ? String(body.pickup_postcode)
          : defaults.pickupPostcode || undefined,
      };

      const registeredLocations = Array.isArray(body.registered_locations)
        ? (body.registered_locations as ShiprocketPickupLocation[])
        : undefined;

      if (action === "preview_payload") {
        const validation = inspectShiprocketPayload(order, pkg, registeredLocations);
        const payload = buildShiprocketOrderPayload(order, pkg);
        return NextResponse.json({
          success: true,
          dry_run: true,
          validation,
          preview: payload,
        });
      }

      const validationError = validateShiprocketInputs(order, pkg);
      if (validationError) {
        return NextResponse.json(
          { success: false, error: validationError },
          { status: 400 }
        );
      }

      const existing = await getShipmentByOrderId(orderId);
      if (
        existing?.shiprocket_shipment_id ||
        existing?.shiprocket_order_id ||
        existing?.sync_status === "SYNCED"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "This order has already been synced to Shiprocket.",
            shipment: existing,
          },
          { status: 409 }
        );
      }

      const payload = buildShiprocketOrderPayload(order, pkg);

      if (dryRun) {
        return NextResponse.json({
          success: true,
          dry_run: true,
          message: "DRY_RUN: Simulated shipment creation (no real Shiprocket booking made).",
          preview: payload,
        });
      }

      await recordShipmentSyncState({
        order_id: order.id,
        order_number: order.order_number,
        sync_status: "SYNCING",
        sync_error: null,
        ...pkg,
      });

      const result = await callShiprocketEdgeFunction({
        action: "create_order",
        order_id: order.id,
        order_number: order.order_number,
        ...pkg,
        payload,
      });

      if (!result.data.success) {
        const errText = String(
          result.data.error || result.data.message || `HTTP ${result.status}`
        );
        const failedRow = await recordShipmentSyncState({
          order_id: order.id,
          order_number: order.order_number,
          sync_status: "FAILED",
          sync_error: errText,
          ...pkg,
        });
        return NextResponse.json(
          { ...result.data, shipment: failedRow },
          { status: result.status >= 400 ? result.status : 400 }
        );
      }

      const syncedShp = result.data.shipment as ShiprocketShipmentRow | undefined;
      const savedRow = await recordShipmentSyncState({
        order_id: order.id,
        order_number: order.order_number,
        sync_status: "SYNCED",
        sync_error: null,
        shiprocket_order_id: syncedShp?.shiprocket_order_id ?? undefined,
        shiprocket_shipment_id: syncedShp?.shiprocket_shipment_id ?? undefined,
      });

      return NextResponse.json(
        { ...result.data, shipment: savedRow || syncedShp },
        { status: result.status }
      );
    }

    if (dryRun && BOOKING_ACTIONS.has(action)) {
      return NextResponse.json({
        success: true,
        dry_run: true,
        action,
        message: `DRY_RUN: Simulated "${action}" (no real courier booking or pickup scheduled).`,
      });
    }

    const result = await callShiprocketEdgeFunction(body);
    return NextResponse.json(result.data, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Shiprocket request failed",
      },
      { status: 500 }
    );
  }
}
