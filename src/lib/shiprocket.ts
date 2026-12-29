import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";
import type { OrderRecord } from "@/types/ecommerce";

export type ShiprocketSyncStatus = "NOT_SYNCED" | "SYNCING" | "SYNCED" | "FAILED";

export interface ShiprocketPickupLocation {
  id: number;
  pickup_location: string;
  pin_code: string;
  city?: string;
  state?: string;
  status: number;
  is_primary_location: number;
  phone_verified: number;
}

export interface ShiprocketValidationResult {
  valid: boolean;
  missingFields: string[];
  customerError: string | null;
  sellerError: string | null;
  pickupLocationValid: boolean;
}

export interface ShiprocketShipmentRow {
  id: string;
  order_id: string;
  order_number: string;
  shiprocket_order_id?: number | null;
  shiprocket_shipment_id?: number | null;
  awb_number?: string | null;
  courier_company_id?: number | null;
  courier_name?: string | null;
  tracking_url?: string | null;
  shipping_charge?: number | null;
  label_url?: string | null;
  manifest_url?: string | null;
  shipment_status: string;
  sync_status?: ShiprocketSyncStatus;
  sync_error?: string | null;
  last_synced_at?: string | null;
  pickup_status: string;
  pickup_scheduled_date?: string | null;
  expected_delivery?: string | null;
  weight_kg: number;
  length_cm: number;
  breadth_cm: number;
  height_cm: number;
  pickup_location: string;
  pickup_postcode?: string | null;
  last_tracking_update?: Record<string, unknown> | null;
  tracking_history?: Record<string, unknown>[];
  created_at: string;
  updated_at: string;
}

const SHIPROCKET_BASE = "https://apiv2.shiprocket.in/v1/external";

export async function getDefaultPickupSettings(): Promise<{
  pickupLocation: string | null;
  pickupPostcode: string | null;
}> {
  if (!isSupabaseStorageConfigured()) {
    return { pickupLocation: null, pickupPostcode: null };
  }
  try {
    const supabase = getSupabaseAdminClient();
    const { data } = await supabase
      .from("storage_settings")
      .select("shiprocket_pickup_location, shiprocket_pickup_postcode")
      .eq("id", 1)
      .maybeSingle();
    return {
      pickupLocation: data?.shiprocket_pickup_location || null,
      pickupPostcode: data?.shiprocket_pickup_postcode || null,
    };
  } catch {
    return { pickupLocation: null, pickupPostcode: null };
  }
}

export async function saveDefaultPickupSettings(
  pickupLocation: string,
  pickupPostcode: string
): Promise<boolean> {
  if (!isSupabaseStorageConfigured()) return false;
  try {
    const supabase = getSupabaseAdminClient();
    const { error } = await supabase
      .from("storage_settings")
      .update({
        shiprocket_pickup_location: pickupLocation,
        shiprocket_pickup_postcode: pickupPostcode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    return !error;
  } catch {
    return false;
  }
}

export function isEligiblePickupLocation(loc: ShiprocketPickupLocation): boolean {
  return Number(loc.status ?? 0) === 1;
}

export function selectPreferredPickupLocation(
  locations: ShiprocketPickupLocation[],
  savedPickup?: string | null
): ShiprocketPickupLocation | null {
  const eligible = locations.filter(isEligiblePickupLocation);
  if (eligible.length === 0) return null;

  if (savedPickup) {
    const savedMatch = eligible.find(
      (l) => l.pickup_location.toLowerCase() === savedPickup.trim().toLowerCase()
    );
    if (savedMatch) return savedMatch;
  }

  return (
    eligible.find((l) => Number(l.is_primary_location ?? 0) === 1) ||
    eligible[0]
  );
}

export function classifyShiprocketError(rawMsg: string): {
  errorType: "SELLER_PICKUP_ERROR" | "CUSTOMER_ADDRESS_ERROR" | "SHIPROCKET_API_ERROR";
  friendlyMessage: string;
} {
  const lower = rawMsg.toLowerCase();
  if (
    lower.includes("billing/shipping address") ||
    lower.includes("pickup") ||
    lower.includes("company address") ||
    lower.includes("warehouse")
  ) {
    return {
      errorType: "SELLER_PICKUP_ERROR",
      friendlyMessage: `Seller Pickup / Company Address Error (${rawMsg}): Ensure your Shiprocket account has a Company Billing Address and an active Pickup Address configured in Shiprocket → Settings → Pickup Addresses, and select it in the Pickup Hub dropdown.`,
    };
  }
  if (
    lower.includes("pincode") ||
    lower.includes("phone") ||
    lower.includes("billing_address") ||
    lower.includes("shipping_address")
  ) {
    return {
      errorType: "CUSTOMER_ADDRESS_ERROR",
      friendlyMessage: `Customer Delivery Address Error: ${rawMsg}`,
    };
  }
  return {
    errorType: "SHIPROCKET_API_ERROR",
    friendlyMessage: rawMsg,
  };
}

export async function getShipmentByOrderId(
  orderId: string
): Promise<ShiprocketShipmentRow | null> {
  if (!isSupabaseStorageConfigured()) return null;
  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("shipments")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();
    if (error || !data) return null;
    return data as ShiprocketShipmentRow;
  } catch {
    return null;
  }
}

export async function getShipmentByOrderNumber(
  orderNumber: string
): Promise<ShiprocketShipmentRow | null> {
  if (!isSupabaseStorageConfigured()) return null;
  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("shipments")
      .select("*")
      .ilike("order_number", orderNumber.trim())
      .maybeSingle();
    if (error || !data) return null;
    return data as ShiprocketShipmentRow;
  } catch {
    return null;
  }
}

export async function recordShipmentSyncState(params: {
  order_id: string;
  order_number: string;
  sync_status: ShiprocketSyncStatus;
  sync_error?: string | null;
  shiprocket_order_id?: number | null;
  shiprocket_shipment_id?: number | null;
  shipment_status?: string;
  weight_kg?: number;
  length_cm?: number;
  breadth_cm?: number;
  height_cm?: number;
  pickup_location?: string;
  pickup_postcode?: string | null;
}) {
  if (!isSupabaseStorageConfigured()) return null;
  try {
    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();
    const { data } = await supabase
      .from("shipments")
      .upsert(
        {
          order_id: params.order_id,
          order_number: params.order_number,
          sync_status: params.sync_status,
          sync_error: params.sync_error ?? null,
          last_synced_at: now,
          ...(params.shiprocket_order_id !== undefined
            ? { shiprocket_order_id: params.shiprocket_order_id }
            : {}),
          ...(params.shiprocket_shipment_id !== undefined
            ? { shiprocket_shipment_id: params.shiprocket_shipment_id }
            : {}),
          ...(params.shipment_status ? { shipment_status: params.shipment_status } : {}),
          ...(params.weight_kg !== undefined ? { weight_kg: params.weight_kg } : {}),
          ...(params.length_cm !== undefined ? { length_cm: params.length_cm } : {}),
          ...(params.breadth_cm !== undefined ? { breadth_cm: params.breadth_cm } : {}),
          ...(params.height_cm !== undefined ? { height_cm: params.height_cm } : {}),
          ...(params.pickup_location ? { pickup_location: params.pickup_location } : {}),
          ...(params.pickup_postcode !== undefined
            ? { pickup_postcode: params.pickup_postcode }
            : {}),
          updated_at: now,
        },
        { onConflict: "order_id" }
      )
      .select()
      .maybeSingle();
    return (data as ShiprocketShipmentRow | null) ?? null;
  } catch {
    return null;
  }
}

export async function callShiprocketEdgeFunction(
  payload: Record<string, unknown>
): Promise<{ status: number; data: Record<string, unknown> }> {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const action = String(payload.action || "");
  const orderRef = String(payload.order_number || payload.order_id || "");

  if (!supabaseUrl || !serviceKey) {
    return {
      status: 500,
      data: {
        success: false,
        error: "Supabase URL or Service Role Key is missing.",
      },
    };
  }

  const endpointUrl = `${supabaseUrl}/functions/v1/shiprocket-api`;
  console.info(`[Shiprocket] Initiating action="${action}" order="${orderRef}" url="${endpointUrl}"`);

  let res: Response;
  try {
    res = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (networkErr) {
    const msg = networkErr instanceof Error ? networkErr.message : "Network error reaching Supabase Edge Function";
    console.error(`[Shiprocket] Network error action="${action}" order="${orderRef}": ${msg}`);
    return {
      status: 503,
      data: {
        success: false,
        error_type: "NETWORK_ERROR",
        error: `Network error contacting Shiprocket Edge Function: ${msg}`,
      },
    };
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  console.info(
    `[Shiprocket] Response status=${res.status} action="${action}" order="${orderRef}" success=${Boolean(data.success)}`
  );

  if (!res.ok || !data.success) {
    const rawMsg = String(data.error || data.message || `HTTP ${res.status}`);
    console.error(`[Shiprocket] Error action="${action}" order="${orderRef}": ${rawMsg}`);

    if (res.status === 404 && String(data.code || "") === "NOT_FOUND") {
      return {
        status: 502,
        data: {
          success: false,
          error_type: "EDGE_FUNCTION_NOT_FOUND",
          endpoint: endpointUrl,
          error: `Supabase Edge Function "shiprocket-api" is not deployed at ${endpointUrl}.`,
        },
      };
    }

    if (res.status === 401 || res.status === 403) {
      return {
        status: res.status,
        data: {
          success: false,
          error_type: "AUTH_ERROR",
          error: `Authentication failed (${res.status}): ${rawMsg}`,
        },
      };
    }

    const classified = classifyShiprocketError(rawMsg);
    return {
      status: res.status,
      data: {
        success: false,
        error_type: classified.errorType,
        error: classified.friendlyMessage,
        raw_error: rawMsg,
        data: data.data,
      },
    };
  }

  return { status: res.status, data };
}

export function inspectShiprocketPayload(
  order: OrderRecord,
  pkg: {
    weight_kg: number;
    length_cm: number;
    breadth_cm: number;
    height_cm: number;
    pickup_location?: string;
    pickup_postcode?: string;
  },
  registeredLocations?: ShiprocketPickupLocation[]
): ShiprocketValidationResult {
  const missingFields: string[] = [];
  let customerError: string | null = null;
  let sellerError: string | null = null;

  const pickupLoc = (pkg.pickup_location || "").trim();
  let pickupLocationValid = Boolean(pickupLoc);
  if (!pickupLoc) {
    missingFields.push("pickup_location");
    sellerError = "Seller pickup location is required.";
  } else if (registeredLocations && registeredLocations.length === 0) {
    pickupLocationValid = false;
    sellerError =
      "No registered pickup addresses found in Shiprocket. Add one in Shiprocket → Settings → Pickup Addresses.";
  } else if (
    registeredLocations &&
    registeredLocations.length > 0 &&
    !registeredLocations.some(
      (l) => l.pickup_location.toLowerCase() === pickupLoc.toLowerCase()
    )
  ) {
    pickupLocationValid = false;
    sellerError = `Pickup location "${pickupLoc}" is not registered in Shiprocket. Select a registered pickup hub from the dropdown.`;
  }

  const fullName = (order.shipping_address?.full_name || order.customer_name || "").trim();
  if (!fullName) missingFields.push("billing_customer_name");
  if (!order.shipping_address?.address_line_1?.trim()) missingFields.push("billing_address");
  if (!order.shipping_address?.city?.trim()) missingFields.push("billing_city");
  if (!order.shipping_address?.state?.trim()) missingFields.push("billing_state");
  if (!(order.shipping_address?.country || "India").trim()) missingFields.push("billing_country");
  if (!order.customer_email?.trim()) missingFields.push("billing_email");

  const deliveryPin = (order.shipping_address?.pincode || "").trim();
  if (!/^\d{6}$/.test(deliveryPin)) {
    missingFields.push("billing_pincode");
    customerError = `Invalid customer delivery PIN code "${deliveryPin}". Must be 6 digits.`;
  }

  const rawPhone = (order.shipping_address?.phone || order.customer_phone || "").replace(/\D/g, "");
  const phone10 = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;
  if (!/^\d{10}$/.test(phone10)) {
    missingFields.push("billing_phone");
    customerError = customerError || "Customer phone number must contain 10 digits.";
  }

  if (
    missingFields.some((f) =>
      ["billing_customer_name", "billing_address", "billing_city", "billing_state", "billing_email"].includes(f)
    )
  ) {
    customerError =
      customerError ||
      `Missing mandatory customer address/contact fields: ${missingFields.join(", ")}.`;
  }

  if (!pkg.weight_kg || pkg.weight_kg <= 0) {
    missingFields.push("weight");
    sellerError = sellerError || "Package weight must be greater than 0 kg.";
  }
  if (!pkg.length_cm || pkg.length_cm <= 0 || !pkg.breadth_cm || pkg.breadth_cm <= 0 || !pkg.height_cm || pkg.height_cm <= 0) {
    missingFields.push("dimensions");
    sellerError = sellerError || "Package dimensions (L × B × H) must be greater than 0 cm.";
  }

  return {
    valid: missingFields.length === 0 && !customerError && !sellerError,
    missingFields,
    customerError,
    sellerError,
    pickupLocationValid,
  };
}

export function validateShiprocketInputs(
  order: OrderRecord,
  pkg: {
    weight_kg: number;
    length_cm: number;
    breadth_cm: number;
    height_cm: number;
    pickup_location?: string;
    pickup_postcode?: string;
  }
): string | null {
  const res = inspectShiprocketPayload(order, pkg);
  if (res.customerError) return res.customerError;
  if (res.sellerError) return res.sellerError;
  if (!res.valid) return `Missing mandatory fields: ${res.missingFields.join(", ")}`;
  return null;
}

export function buildShiprocketOrderPayload(
  order: OrderRecord,
  pkg: {
    weight_kg: number;
    length_cm: number;
    breadth_cm: number;
    height_cm: number;
    pickup_location: string;
  },
  separateBillingAddress?: OrderRecord["shipping_address"] | null
) {
  const billingSource = separateBillingAddress || order.shipping_address;
  const shippingSource = order.shipping_address;

  const billingFullName = (billingSource.full_name || order.customer_name || "").trim();
  const bParts = billingFullName.split(/\s+/);
  const billingFirstName = bParts[0] || "";
  const billingLastName = bParts.slice(1).join(" ") || ".";

  const rawBillingPhone = (billingSource.phone || order.customer_phone || "").replace(/\D/g, "");
  const billingPhone10 = rawBillingPhone.length > 10 ? rawBillingPhone.slice(-10) : rawBillingPhone;

  const isSameAddress =
    !separateBillingAddress ||
    (billingSource.address_line_1 === shippingSource.address_line_1 &&
      billingSource.city === shippingSource.city &&
      billingSource.pincode === shippingSource.pincode &&
      billingSource.state === shippingSource.state);

  const orderDate = new Date(order.created_at || Date.now())
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");

  const isCod = order.payment_method === "COD" && order.payment_status !== "PAID";
  const channelIdRaw = process.env.SHIPROCKET_CHANNEL_ID;
  const channelId =
    channelIdRaw && /^\d+$/.test(channelIdRaw.trim()) ? Number(channelIdRaw.trim()) : undefined;

  const shippingFullName = (shippingSource.full_name || order.customer_name || "").trim();
  const sParts = shippingFullName.split(/\s+/);
  const shippingFirstName = sParts[0] || "";
  const shippingLastName = sParts.slice(1).join(" ") || ".";
  const rawShippingPhone = (shippingSource.phone || order.customer_phone || "").replace(/\D/g, "");
  const shippingPhone10 =
    rawShippingPhone.length > 10 ? rawShippingPhone.slice(-10) : rawShippingPhone;

  return {
    order_id: order.order_number,
    order_date: orderDate,
    pickup_location: pkg.pickup_location,
    ...(channelId ? { channel_id: channelId } : {}),
    billing_customer_name: billingFirstName,
    billing_last_name: billingLastName,
    billing_address: billingSource.address_line_1,
    billing_address_2: billingSource.address_line_2 || "",
    billing_city: billingSource.city,
    billing_pincode: billingSource.pincode,
    billing_state: billingSource.state,
    billing_country: billingSource.country || "India",
    billing_email: order.customer_email,
    billing_phone: billingPhone10,
    shipping_is_billing: isSameAddress,
    ...(!isSameAddress
      ? {
          shipping_customer_name: shippingFirstName,
          shipping_last_name: shippingLastName,
          shipping_address: shippingSource.address_line_1,
          shipping_address_2: shippingSource.address_line_2 || "",
          shipping_city: shippingSource.city,
          shipping_pincode: shippingSource.pincode,
          shipping_state: shippingSource.state,
          shipping_country: shippingSource.country || "India",
          shipping_email: order.customer_email,
          shipping_phone: shippingPhone10,
        }
      : {}),
    order_items: order.items.map((item) => ({
      name: item.product_name_snapshot,
      sku: item.sku_snapshot || item.product_id,
      units: item.quantity,
      selling_price: item.price_snapshot,
      discount: item.discount_amount || 0,
    })),
    payment_method: isCod ? "COD" : "Prepaid",
    sub_total: order.subtotal || order.total,
    length: pkg.length_cm,
    breadth: pkg.breadth_cm,
    height: pkg.height_cm,
    weight: pkg.weight_kg,
  };
}
