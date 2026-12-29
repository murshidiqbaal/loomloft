import { randomUUID } from "crypto";
import {
  OrderRecord,
  OrderStatus,
  TrackingUpdateRecord,
  OrderStatusHistoryRecord,
  ShipmentRecord,
  OrderItemSnapshot,
  AdminActivityLogRecord,
  isValidTransition,
} from "@/types/ecommerce";
import { uploadTrackingDocument } from "../appwrite-server";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";
import {
  buildShiprocketOrderPayload,
  callShiprocketEdgeFunction,
  getDefaultPickupSettings,
  recordShipmentSyncState,
  validateShiprocketInputs,
  type ShiprocketShipmentRow,
} from "@/lib/shiprocket";

declare global {
  var __loomloft_orders: OrderRecord[] | undefined;
  var __loomloft_activity_logs: AdminActivityLogRecord[] | undefined;
}

function getOrdersStore(): OrderRecord[] {
  if (!global.__loomloft_orders) {
    global.__loomloft_orders = [];
  }
  return global.__loomloft_orders;
}

function getActivityLogsStore(): AdminActivityLogRecord[] {
  if (!global.__loomloft_activity_logs) {
    global.__loomloft_activity_logs = [];
  }
  return global.__loomloft_activity_logs;
}

async function broadcastOrderRealtime(orderId: string) {
  try {
    const supabase = getSupabaseAdminClient();
    const channel = supabase.channel("loomloft-orders-realtime");
    await channel.httpSend("order_changed", { orderId, ts: Date.now() });
    await supabase.removeChannel(channel);
  } catch {
    // Non-blocking realtime broadcast
  }
}

function mapShiprocketRowToShipment(
  s: ShiprocketShipmentRow | null | undefined
): ShipmentRecord | undefined {
  if (!s) return undefined;
  return {
    id: s.id,
    order_id: s.order_id,
    courier_name: s.courier_name || "Shiprocket",
    tracking_number: s.awb_number || "",
    tracking_url: s.tracking_url || undefined,
    status: (s.shipment_status || "PENDING") as OrderStatus,
    expected_delivery: s.expected_delivery || undefined,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
}

function mapDbOrderRow(
  row: Record<string, unknown>,
  items: Record<string, unknown>[],
  shipmentRow?: ShiprocketShipmentRow | null,
  dbTrackingRows?: Record<string, unknown>[]
): OrderRecord {
  const id = String(row.id || "");
  const orderNumber = String(row.order_number || "");
  const status = String(row.order_status || "PENDING") as OrderStatus;
  const createdAt = String(row.created_at || new Date().toISOString());
  const updatedAt = String(row.updated_at || createdAt);
  const addr = (row.shipping_address as OrderRecord["shipping_address"]) || {
    full_name: String(row.customer_name || ""),
    phone: String(row.customer_phone || ""),
    address_line_1: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
  };

  const mappedItems: OrderItemSnapshot[] = items.map((it) => ({
    id: String(it.id || ""),
    order_id: id,
    product_id: String(it.product_id || ""),
    product_name_snapshot: String(it.product_name || ""),
    sku_snapshot: String(it.sku || ""),
    image_snapshot: String(it.image_url || "/logo.png"),
    price_snapshot: Number(it.price || 0),
    discount_amount: 0,
    quantity: Number(it.quantity || 1),
    subtotal: Number(it.price || 0) * Number(it.quantity || 1),
    selected_size: it.selected_size ? String(it.selected_size) : undefined,
    selected_color: it.selected_color ? String(it.selected_color) : undefined,
  }));

  const trackingUpdates: TrackingUpdateRecord[] =
    dbTrackingRows && dbTrackingRows.length > 0
      ? dbTrackingRows.map((t) => ({
          id: String(t.id || ""),
          order_id: id,
          status: String(t.status || "PENDING") as OrderStatus,
          title: String(t.title || ""),
          description: String(t.description || ""),
          location: t.location ? String(t.location) : undefined,
          courier_name: t.courier_name ? String(t.courier_name) : undefined,
          tracking_number: t.tracking_number ? String(t.tracking_number) : undefined,
          tracking_url: t.tracking_url ? String(t.tracking_url) : undefined,
          expected_delivery: t.expected_delivery ? String(t.expected_delivery) : undefined,
          updated_by: String(t.updated_by || "system"),
          updated_by_name: String(t.updated_by_name || "Automated Dispatch"),
          created_at: String(t.created_at || createdAt),
        }))
      : [
          {
            id: `trk-placed-${id}`,
            order_id: id,
            status: "PENDING",
            title: "ORDER PLACED",
            description: "Your order has been received at the LoomLoft Atelier.",
            location: "LoomLoft Central Guild",
            updated_by: "system",
            updated_by_name: "Automated Dispatch",
            created_at: createdAt,
          },
        ];

  if (shipmentRow && Array.isArray(shipmentRow.tracking_history)) {
    for (let i = 0; i < shipmentRow.tracking_history.length; i++) {
      const act = shipmentRow.tracking_history[i];
      trackingUpdates.push({
        id: `trk-sr-${id}-${i}`,
        order_id: id,
        shipment_id: shipmentRow.id,
        status: String(act["sr-status-label"] || act.activity || status) as OrderStatus,
        title: String(act.activity || act.status || shipmentRow.shipment_status),
        description: String(act.activity || act.location || "Courier milestone updated"),
        location: act.location ? String(act.location) : undefined,
        courier_name: shipmentRow.courier_name || undefined,
        tracking_number: shipmentRow.awb_number || undefined,
        tracking_url: shipmentRow.tracking_url || undefined,
        expected_delivery: shipmentRow.expected_delivery || undefined,
        updated_by: "shiprocket",
        updated_by_name: "Shiprocket Logistics",
        created_at: String(act.date || act.timestamp || shipmentRow.updated_at),
      });
    }
  }

  return {
    id,
    order_number: orderNumber,
    customer_id: row.customer_id ? String(row.customer_id) : "",
    customer_name: String(row.customer_name || ""),
    customer_email: String(row.customer_email || ""),
    customer_phone: String(row.customer_phone || ""),
    status,
    payment_status: String(row.payment_status || "PENDING") as OrderRecord["payment_status"],
    payment_method: String(row.payment_method || "COD") as OrderRecord["payment_method"],
    subtotal: Number(row.subtotal || 0),
    discount: Number(row.discount || 0),
    shipping_fee: Number(row.shipping_fee || 0),
    tax: 0,
    total: Number(row.total || 0),
    shipping_address: addr,
    customer_note: row.customer_note ? String(row.customer_note) : undefined,
    items: mappedItems,
    shipment: mapShiprocketRowToShipment(shipmentRow),
    tracking_updates: trackingUpdates,
    status_history: [
      {
        id: `hist-placed-${id}`,
        order_id: id,
        status,
        title: status.replace(/_/g, " "),
        description: `Order recorded via ${String(row.payment_method || "COD")}`,
        updated_by: "system",
        updated_by_name: "Storefront",
        created_at: createdAt,
      },
    ],
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

/**
 * Creates a new customer order, persists customer/address/order/items/tracking in Supabase,
 * broadcasts real-time update, and syncs unshipped order to Shiprocket when configured.
 */
export async function createOrder(payload: {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: OrderRecord["shipping_address"];
  items: Array<{
    product_id: string;
    product_name: string;
    sku: string;
    image: string;
    price: number;
    quantity: number;
    selected_size?: string;
    selected_color?: string;
  }>;
  payment_method: OrderRecord["payment_method"];
  payment_reference?: string;
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  customer_note?: string;
}): Promise<OrderRecord> {
  const orderId = randomUUID();
  const orderNumber = `LL-2026-${String(Date.now()).slice(-6)}`;
  const now = new Date().toISOString();
  const paymentStatus = payload.payment_method === "COD" ? "PENDING" : "PAID";

  if (isSupabaseStorageConfigured()) {
    const supabase = getSupabaseAdminClient();

    // 1. Upsert Customer Profile
    let customerProfileId: string | null = null;
    const { data: existingProfile } = await supabase
      .from("customer_profiles")
      .select("id")
      .ilike("email", payload.customer_email.trim())
      .maybeSingle();

    if (existingProfile?.id) {
      customerProfileId = String(existingProfile.id);
      await supabase
        .from("customer_profiles")
        .update({
          full_name: payload.customer_name,
          phone: payload.customer_phone,
          updated_at: now,
        })
        .eq("id", customerProfileId);
    } else {
      const newProfileId = randomUUID();
      const { data: insertedProfile } = await supabase
        .from("customer_profiles")
        .insert({
          id: newProfileId,
          email: payload.customer_email.trim().toLowerCase(),
          full_name: payload.customer_name,
          phone: payload.customer_phone,
          created_at: now,
          updated_at: now,
        })
        .select("id")
        .maybeSingle();
      if (insertedProfile?.id) {
        customerProfileId = String(insertedProfile.id);
      }
    }

    // 2. Save Delivery Address if not already saved
    if (customerProfileId && payload.shipping_address?.address_line_1) {
      const { data: existingAddr } = await supabase
        .from("customer_addresses")
        .select("id")
        .eq("customer_id", customerProfileId)
        .eq("pincode", payload.shipping_address.pincode || "")
        .maybeSingle();

      if (!existingAddr) {
        await supabase.from("customer_addresses").insert({
          id: randomUUID(),
          customer_id: customerProfileId,
          full_name: payload.shipping_address.full_name || payload.customer_name,
          phone: payload.shipping_address.phone || payload.customer_phone,
          address_line_1: payload.shipping_address.address_line_1,
          address_line_2: payload.shipping_address.address_line_2 || "",
          city: payload.shipping_address.city,
          state: payload.shipping_address.state,
          pincode: payload.shipping_address.pincode,
          country: payload.shipping_address.country || "India",
          address_type: payload.shipping_address.address_type || "HOME",
          is_default: true,
          created_at: now,
          updated_at: now,
        });
      }
    }

    // 3. Insert Order into customer_orders
    const { error: orderErr } = await supabase.from("customer_orders").insert({
      id: orderId,
      order_number: orderNumber,
      customer_id: customerProfileId,
      customer_name: payload.customer_name,
      customer_email: payload.customer_email,
      customer_phone: payload.customer_phone,
      shipping_address: payload.shipping_address,
      payment_method: payload.payment_method,
      payment_status: paymentStatus,
      order_status: "PENDING",
      subtotal: payload.subtotal,
      discount: payload.discount,
      shipping_fee: payload.shipping_fee,
      total: payload.total,
      customer_note: payload.customer_note ?? null,
      created_at: now,
      updated_at: now,
    });

    if (orderErr) {
      throw new Error(`Failed to save order to Supabase: ${orderErr.message}`);
    }

    // 4. Insert Order Items into customer_order_items
    if (payload.items.length > 0) {
      const { error: itemsErr } = await supabase.from("customer_order_items").insert(
        payload.items.map((item) => ({
          id: randomUUID(),
          order_id: orderId,
          product_id: item.product_id,
          product_name: item.product_name,
          sku: item.sku || `SKU-${item.product_id}`,
          image_url: item.image,
          price: item.price,
          quantity: item.quantity,
          selected_size: item.selected_size ?? null,
          selected_color: item.selected_color ?? null,
          created_at: now,
        }))
      );
      if (itemsErr) {
        throw new Error(`Failed to save order items to Supabase: ${itemsErr.message}`);
      }
    }

    // 5. Insert Initial Tracking Event
    await supabase
      .from("order_tracking_events")
      .insert({
        id: `trk-${Date.now()}`,
        order_id: orderId,
        status: "PENDING",
        title: "ORDER PLACED",
        description: "Your order has been received at the LoomLoft Atelier.",
        location: "LoomLoft Central Guild",
        updated_by: "system",
        updated_by_name: "Automated Dispatch",
        created_at: now,
      })
      .then(() => {}, () => {});

    await broadcastOrderRealtime(orderId);
  }

  const itemSnapshots: OrderItemSnapshot[] = payload.items.map((item, idx) => ({
    id: `item-${Date.now()}-${idx}`,
    order_id: orderId,
    product_id: item.product_id,
    product_name_snapshot: item.product_name,
    sku_snapshot: item.sku || `SKU-${item.product_id}`,
    image_snapshot: item.image,
    price_snapshot: item.price,
    discount_amount: 0,
    quantity: item.quantity,
    subtotal: item.price * item.quantity,
    selected_size: item.selected_size,
    selected_color: item.selected_color,
  }));

  const newOrder: OrderRecord = {
    id: orderId,
    order_number: orderNumber,
    customer_id: "",
    customer_name: payload.customer_name,
    customer_email: payload.customer_email,
    customer_phone: payload.customer_phone,
    status: "PENDING",
    payment_status: paymentStatus,
    payment_method: payload.payment_method,
    payment_reference: payload.payment_reference,
    subtotal: payload.subtotal,
    discount: payload.discount,
    shipping_fee: payload.shipping_fee,
    tax: 0,
    total: payload.total,
    shipping_address: payload.shipping_address,
    customer_note: payload.customer_note,
    items: itemSnapshots,
    tracking_updates: [
      {
        id: `trk-${Date.now()}`,
        order_id: orderId,
        status: "PENDING",
        title: "ORDER PLACED",
        description: "Your order has been received at the LoomLoft Atelier.",
        location: "LoomLoft Central Guild",
        updated_by: "system",
        updated_by_name: "Automated Dispatch",
        created_at: now,
      },
    ],
    status_history: [
      {
        id: `hist-${Date.now()}`,
        order_id: orderId,
        status: "PENDING",
        title: "Order Placed",
        description: `Order placed via ${payload.payment_method}. Total: ₹${payload.total.toLocaleString("en-IN")}`,
        location: "LoomLoft Central Guild",
        updated_by: "system",
        updated_by_name: "Automated Dispatch",
        created_at: now,
      },
    ],
    created_at: now,
    updated_at: now,
  };

  getOrdersStore().unshift(newOrder);

  // Sync unshipped order to Shiprocket Dashboard automatically when enabled & valid
  const isDryRun = process.env.SHIPROCKET_DRY_RUN === "true";
  const autoCreateDisabled = process.env.SHIPROCKET_AUTO_CREATE === "false";
  if (!isDryRun && !autoCreateDisabled && isSupabaseStorageConfigured()) {
    const defaults = await getDefaultPickupSettings();
    if (defaults.pickupLocation) {
      const defaultPkg = {
        weight_kg: 0.65,
        length_cm: 32,
        breadth_cm: 26,
        height_cm: 6,
        pickup_location: defaults.pickupLocation,
        pickup_postcode: defaults.pickupPostcode || undefined,
      };
      if (!validateShiprocketInputs(newOrder, defaultPkg)) {
        await recordShipmentSyncState({
          order_id: newOrder.id,
          order_number: newOrder.order_number,
          sync_status: "SYNCING",
          sync_error: null,
          ...defaultPkg,
        });
        try {
          const srPayload = buildShiprocketOrderPayload(newOrder, defaultPkg);
          const srResult = await callShiprocketEdgeFunction({
            action: "create_order",
            order_id: newOrder.id,
            order_number: newOrder.order_number,
            ...defaultPkg,
            payload: srPayload,
          });
          if (!srResult.data.success) {
            await recordShipmentSyncState({
              order_id: newOrder.id,
              order_number: newOrder.order_number,
              sync_status: "FAILED",
              sync_error: String(srResult.data.error || srResult.data.message || `HTTP ${srResult.status}`),
            });
          } else {
            const savedShp = srResult.data.shipment as ShiprocketShipmentRow | undefined;
            await recordShipmentSyncState({
              order_id: newOrder.id,
              order_number: newOrder.order_number,
              sync_status: "SYNCED",
              sync_error: null,
              shiprocket_order_id: savedShp?.shiprocket_order_id ?? undefined,
              shiprocket_shipment_id: savedShp?.shiprocket_shipment_id ?? undefined,
            });
          }
        } catch (err) {
          await recordShipmentSyncState({
            order_id: newOrder.id,
            order_number: newOrder.order_number,
            sync_status: "FAILED",
            sync_error: err instanceof Error ? err.message : "Shiprocket sync error",
          });
        }
      }
    }
  }

  return newOrder;
}

/**
 * Retrieves all orders from Supabase PostgreSQL (with filters, search, sorting)
 */
export async function listOrders(filters?: {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: "newest" | "oldest" | "highest" | "lowest";
}): Promise<OrderRecord[]> {
  let list: OrderRecord[] = [];

  if (isSupabaseStorageConfigured()) {
    try {
      const supabase = getSupabaseAdminClient();
      const { data: orderRows, error } = await supabase
        .from("customer_orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(orderRows)) {
        const orderIds = orderRows.map((o) => String(o.id));
        const [{ data: itemRows }, { data: shipmentRows }] = await Promise.all([
          orderIds.length > 0
            ? supabase.from("customer_order_items").select("*").in("order_id", orderIds)
            : Promise.resolve({ data: [] as Record<string, unknown>[] }),
          orderIds.length > 0
            ? supabase.from("shipments").select("*").in("order_id", orderIds)
            : Promise.resolve({ data: [] as ShiprocketShipmentRow[] }),
        ]);

        const itemsByOrder = new Map<string, Record<string, unknown>[]>();
        for (const it of itemRows || []) {
          const oid = String(it.order_id);
          const arr = itemsByOrder.get(oid) || [];
          arr.push(it);
          itemsByOrder.set(oid, arr);
        }

        const shipmentByOrder = new Map<string, ShiprocketShipmentRow>();
        for (const s of (shipmentRows || []) as ShiprocketShipmentRow[]) {
          shipmentByOrder.set(String(s.order_id), s);
        }

        list = orderRows.map((row) => {
          const r = row as Record<string, unknown>;
          const id = String(r.id);
          return mapDbOrderRow(
            r,
            itemsByOrder.get(id) || [],
            shipmentByOrder.get(id)
          );
        });
      }
    } catch (err) {
      console.error("Failed to list orders from Supabase:", err);
    }
  } else {
    list = [...getOrdersStore()];
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q) ||
        o.customer_phone.includes(q)
    );
  }

  if (filters?.status && filters.status !== "ALL") {
    list = list.filter((o) => o.status === filters.status);
  }

  if (filters?.startDate) {
    list = list.filter((o) => o.created_at >= filters.startDate!);
  }

  if (filters?.endDate) {
    list = list.filter((o) => o.created_at <= filters.endDate!);
  }

  if (filters?.sortBy === "oldest") {
    list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  } else if (filters?.sortBy === "highest") {
    list.sort((a, b) => b.total - a.total);
  } else if (filters?.sortBy === "lowest") {
    list.sort((a, b) => a.total - b.total);
  } else {
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  return list;
}

/**
 * Retrieves a single order by ID or order_number
 */
export async function getOrderById(orderId: string): Promise<OrderRecord | null> {
  if (isSupabaseStorageConfigured()) {
    try {
      const supabase = getSupabaseAdminClient();
      const { data: row } = await supabase
        .from("customer_orders")
        .select("*")
        .or(`id.eq.${orderId},order_number.eq.${orderId}`)
        .maybeSingle();

      if (row) {
        const id = String(row.id);
        const [{ data: items }, { data: shipment }, { data: trackingRows }] =
          await Promise.all([
            supabase.from("customer_order_items").select("*").eq("order_id", id),
            supabase.from("shipments").select("*").eq("order_id", id).maybeSingle(),
            supabase
              .from("order_tracking_events")
              .select("*")
              .eq("order_id", id)
              .order("created_at", { ascending: true }),
          ]);
        return mapDbOrderRow(
          row as Record<string, unknown>,
          (items || []) as Record<string, unknown>[],
          shipment as ShiprocketShipmentRow | null,
          (trackingRows || []) as Record<string, unknown>[]
        );
      }
    } catch {
      // fall through
    }
  }

  const orders = getOrdersStore();
  const order = orders.find((o) => o.id === orderId || o.order_number === orderId);
  return order ? JSON.parse(JSON.stringify(order)) : null;
}

export async function getOrderByNumber(orderNumber: string): Promise<OrderRecord | null> {
  return getOrderById(orderNumber.trim());
}

/**
 * Public track order verification (requires Order Number + Email OR Phone)
 */
export async function getPublicTracking(orderNumber: string, emailOrPhone: string) {
  const cleanOrderNum = orderNumber.trim().toLowerCase();
  const cleanIdentifier = emailOrPhone.trim().toLowerCase();

  let order: OrderRecord | null = null;

  if (isSupabaseStorageConfigured()) {
    try {
      const supabase = getSupabaseAdminClient();
      const { data: row } = await supabase
        .from("customer_orders")
        .select("*")
        .ilike("order_number", orderNumber.trim())
        .maybeSingle();

      if (row) {
        const emailMatch = String(row.customer_email || "").toLowerCase() === cleanIdentifier;
        const phoneMatch =
          String(row.customer_phone || "").replace(/\D/g, "") ===
          cleanIdentifier.replace(/\D/g, "");
        if (emailMatch || phoneMatch) {
          const id = String(row.id);
          const [{ data: items }, { data: shipment }, { data: trackingRows }] =
            await Promise.all([
              supabase.from("customer_order_items").select("*").eq("order_id", id),
              supabase.from("shipments").select("*").eq("order_id", id).maybeSingle(),
              supabase
                .from("order_tracking_events")
                .select("*")
                .eq("order_id", id)
                .order("created_at", { ascending: true }),
            ]);
          order = mapDbOrderRow(
            row as Record<string, unknown>,
            (items || []) as Record<string, unknown>[],
            shipment as ShiprocketShipmentRow | null,
            (trackingRows || []) as Record<string, unknown>[]
          );
        }
      }
    } catch {
      // fall through
    }
  }

  if (!order) {
    const orders = getOrdersStore();
    order =
      orders.find((o) => {
        const matchesOrder = o.order_number.toLowerCase() === cleanOrderNum;
        const matchesEmail = o.customer_email.toLowerCase() === cleanIdentifier;
        const matchesPhone =
          o.customer_phone.replace(/\D/g, "") === cleanIdentifier.replace(/\D/g, "");
        return matchesOrder && (matchesEmail || matchesPhone);
      }) ?? null;
  }

  if (!order) return null;

  return {
    order_number: order.order_number,
    status: order.status,
    customer_name: order.customer_name,
    created_at: order.created_at,
    total: order.total,
    items_count: order.items.reduce((s, i) => s + i.quantity, 0),
    items: order.items.map((i) => ({
      product_name: i.product_name_snapshot,
      image: i.image_snapshot,
      quantity: i.quantity,
      selected_size: i.selected_size,
    })),
    shipping_address: {
      city: order.shipping_address.city,
      state: order.shipping_address.state,
      pincode: order.shipping_address.pincode,
    },
    shipment: order.shipment,
    tracking_updates: order.tracking_updates,
  };
}

/**
 * Adds a new tracking update milestone and updates order status in Supabase + realtime.
 */
export async function addTrackingUpdate(
  orderId: string,
  payload: {
    status: OrderStatus;
    title: string;
    description: string;
    location?: string;
    courier?: string;
    tracking_number?: string;
    tracking_url?: string;
    expected_delivery?: string;
    override_reason?: string;
    admin_id: string;
    admin_name: string;
  },
  documentFile?: File | null
): Promise<{ success: boolean; order?: OrderRecord; error?: string }> {
  const order = await getOrderById(orderId);
  if (!order) {
    return { success: false, error: "Order not found" };
  }

  if (!isValidTransition(order.status, payload.status) && !payload.override_reason) {
    return {
      success: false,
      error: `Invalid status transition from ${order.status} to ${payload.status}. Provide an override reason to force transition.`,
    };
  }

  let uploadedDoc = null;
  if (documentFile && documentFile.size > 0) {
    try {
      uploadedDoc = await uploadTrackingDocument(documentFile);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not upload to Appwrite Storage";
      return {
        success: false,
        error: `Document upload failed: ${msg}`,
      };
    }
  }

  const now = new Date().toISOString();

  const newTrackingUpdate: TrackingUpdateRecord = {
    id: `trk-${Date.now()}`,
    order_id: order.id,
    status: payload.status,
    title: payload.title || payload.status.replace(/_/g, " "),
    description: payload.description,
    location: payload.location,
    courier_name: payload.courier || order.shipment?.courier_name,
    tracking_number: payload.tracking_number || order.shipment?.tracking_number,
    tracking_url: payload.tracking_url || order.shipment?.tracking_url,
    expected_delivery: payload.expected_delivery || order.shipment?.expected_delivery,
    document_url: uploadedDoc?.document_url || null,
    document_name: uploadedDoc?.document_name || null,
    document_type: uploadedDoc?.document_type || null,
    document_file_id: uploadedDoc?.document_file_id || null,
    updated_by: payload.admin_id,
    updated_by_name: payload.admin_name,
    created_at: now,
  };

  const newHistoryRecord: OrderStatusHistoryRecord = {
    id: `hist-${Date.now()}`,
    order_id: order.id,
    status: payload.status,
    title: payload.title || payload.status.replace(/_/g, " "),
    description: payload.description,
    location: payload.location,
    updated_by: payload.admin_id,
    updated_by_name: payload.admin_name,
    tracking_update_id: newTrackingUpdate.id,
    created_at: now,
  };

  if (isSupabaseStorageConfigured()) {
    try {
      const supabase = getSupabaseAdminClient();
      await supabase
        .from("customer_orders")
        .update({ order_status: payload.status, updated_at: now })
        .eq("id", order.id);

      await supabase
        .from("order_tracking_events")
        .insert({
          id: newTrackingUpdate.id,
          order_id: order.id,
          status: payload.status,
          title: newTrackingUpdate.title,
          description: newTrackingUpdate.description,
          location: newTrackingUpdate.location ?? null,
          courier_name: newTrackingUpdate.courier_name ?? null,
          tracking_number: newTrackingUpdate.tracking_number ?? null,
          tracking_url: newTrackingUpdate.tracking_url ?? null,
          expected_delivery: newTrackingUpdate.expected_delivery ?? null,
          updated_by: payload.admin_id,
          updated_by_name: payload.admin_name,
          created_at: now,
        })
        .then(() => {}, () => {});

      if (payload.courier || payload.tracking_number || payload.expected_delivery) {
        await supabase.from("shipments").upsert(
          {
            order_id: order.id,
            order_number: order.order_number,
            courier_name: payload.courier || order.shipment?.courier_name || null,
            awb_number: payload.tracking_number || order.shipment?.tracking_number || null,
            tracking_url: payload.tracking_url || order.shipment?.tracking_url || null,
            expected_delivery: payload.expected_delivery || order.shipment?.expected_delivery || null,
            shipment_status: payload.status,
            updated_at: now,
          },
          { onConflict: "order_id" }
        );
      }

      await broadcastOrderRealtime(order.id);
    } catch (err) {
      console.error("Failed to update order status in Supabase:", err);
    }
  }

  order.tracking_updates.push(newTrackingUpdate);
  order.status_history.push(newHistoryRecord);
  order.status = payload.status;
  order.updated_at = now;

  getActivityLogsStore().unshift({
    id: `log-${Date.now()}`,
    admin_user_id: payload.admin_id,
    admin_name: payload.admin_name,
    action: payload.override_reason ? "ADMIN_STATUS_OVERRIDE" : "TRACKING_ADDED",
    entity_type: "TRACKING",
    entity_id: order.id,
    description: `Updated order ${order.order_number} to ${payload.status} (${payload.title})`,
    created_at: now,
  });

  return { success: true, order };
}

export async function getDashboardMetrics() {
  const orders = await listOrders();
  const todayStr = new Date().toISOString().split("T")[0];
  const todayOrders = orders.filter((o) => o.created_at.startsWith(todayStr));

  return {
    total_orders: orders.length,
    today_orders: todayOrders.length,
    pending_orders: orders.filter((o) => o.status === "PENDING").length,
    processing_orders: orders.filter((o) =>
      ["CONFIRMED", "PROCESSING", "PACKED"].includes(o.status)
    ).length,
    shipped_orders: orders.filter((o) =>
      ["SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(o.status)
    ).length,
    delivered_orders: orders.filter((o) => o.status === "DELIVERED").length,
    cancelled_orders: orders.filter((o) =>
      ["CANCELLED", "REFUNDED"].includes(o.status)
    ).length,
    total_customers: new Set(orders.map((o) => o.customer_email)).size,
    total_revenue: orders
      .filter((o) => !["CANCELLED", "REFUNDED"].includes(o.status))
      .reduce((sum, o) => sum + o.total, 0),
    today_revenue: todayOrders
      .filter((o) => !["CANCELLED", "REFUNDED"].includes(o.status))
      .reduce((sum, o) => sum + o.total, 0),
    recent_orders: orders.slice(0, 6),
    recent_activity: getActivityLogsStore().slice(0, 8),
  };
}
