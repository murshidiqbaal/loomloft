"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { OrderRecord } from "@/types/ecommerce";
import {
  isEligiblePickupLocation,
  selectPreferredPickupLocation,
  type ShiprocketPickupLocation,
  type ShiprocketShipmentRow,
  type ShiprocketValidationResult,
} from "@/lib/shiprocket";
import { formatPrice } from "@/lib/utils";
import {
  Truck,
  Package,
  Search,
  CheckCircle2,
  AlertCircle,
  FileDown,
  Calendar,
  MapPin,
  XCircle,
  RefreshCw,
  ClipboardList,
} from "lucide-react";

interface CourierRateOption {
  courier_company_id: number;
  courier_name: string;
  rate: number;
  etd?: string;
  estimated_delivery_days?: string;
  rating?: number;
}

interface ShiprocketPanelProps {
  order: OrderRecord;
  onRefreshOrder: () => void;
}

export default function ShiprocketPanel({
  order,
  onRefreshOrder,
}: ShiprocketPanelProps) {
  const [shipment, setShipment] = useState<ShiprocketShipmentRow | null>(null);
  const [loadingShipment, setLoadingShipment] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Registered Shiprocket pickup locations
  const [pickupLocations, setPickupLocations] = useState<ShiprocketPickupLocation[]>([]);
  const [pickupLoading, setPickupLoading] = useState(true);
  const [pickupFetchError, setPickupFetchError] = useState("");

  // Editable package details before shipment creation
  const [weightKg, setWeightKg] = useState("0.65");
  const [lengthCm, setLengthCm] = useState("32");
  const [breadthCm, setBreadthCm] = useState("26");
  const [heightCm, setHeightCm] = useState("6");
  const [pickupPostcode, setPickupPostcode] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");

  // Courier serviceability & selection
  const [rates, setRates] = useState<CourierRateOption[]>([]);
  const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
  const [previewJson, setPreviewJson] = useState<Record<string, unknown> | null>(null);
  const [previewValidation, setPreviewValidation] =
    useState<ShiprocketValidationResult | null>(null);

  const loadShipmentAndPickups = useCallback(async () => {
    setLoadingShipment(true);
    setPickupLoading(true);
    setPickupFetchError("");

    try {
      const [shipRes, pickupRes] = await Promise.all([
        fetch(`/api/admin/shiprocket?orderId=${encodeURIComponent(order.id)}`, {
          cache: "no-store",
        }),
        fetch("/api/admin/shiprocket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "get_pickup_locations" }),
        }),
      ]);

      const shipData = await shipRes.json();
      const pickupData = await pickupRes.json();

      const locs: ShiprocketPickupLocation[] =
        pickupData.success && Array.isArray(pickupData.locations)
          ? pickupData.locations
          : [];
      setPickupLocations(locs);

      if (!pickupData.success) {
        setPickupFetchError(
          String(
            pickupData.error ||
              "Could not load Shiprocket pickup locations. Ensure shiprocket-api is updated."
          )
        );
      }

      if (shipData.success && shipData.shipment) {
        const s = shipData.shipment as ShiprocketShipmentRow;
        setShipment(s);
        setWeightKg(String(s.weight_kg || 0.65));
        setLengthCm(String(s.length_cm || 32));
        setBreadthCm(String(s.breadth_cm || 26));
        setHeightCm(String(s.height_cm || 6));
        if (s.courier_company_id) setSelectedCourierId(s.courier_company_id);

        // Never let an outdated FAILED shipment record override with an invalid pickup location
        const isSynced = Boolean(s.shiprocket_shipment_id || s.shiprocket_order_id || s.sync_status === "SYNCED");
        const candidatePref = isSynced
          ? s.pickup_location
          : String(shipData.defaultPickupLocation || "");

        const chosen = selectPreferredPickupLocation(locs, candidatePref);
        if (chosen) {
          setPickupLocation(chosen.pickup_location);
          setPickupPostcode(chosen.pin_code);
        } else if (isSynced) {
          setPickupLocation(s.pickup_location || "");
          setPickupPostcode(s.pickup_postcode || "");
        } else {
          setPickupLocation("");
          setPickupPostcode("");
        }
      } else {
        const chosen = selectPreferredPickupLocation(
          locs,
          shipData.defaultPickupLocation ? String(shipData.defaultPickupLocation) : null
        );
        if (chosen) {
          setPickupLocation(chosen.pickup_location);
          setPickupPostcode(chosen.pin_code);
        } else {
          setPickupLocation("");
          setPickupPostcode("");
        }
      }
    } catch {
      setPickupFetchError("Network error loading Shiprocket pickup locations.");
    } finally {
      setLoadingShipment(false);
      setPickupLoading(false);
    }
  }, [order.id]);

  useEffect(() => {
    queueMicrotask(() => loadShipmentAndPickups());
  }, [loadShipmentAndPickups]);

  const handleSelectPickupLocation = async (selectedName: string) => {
    setPickupLocation(selectedName);
    const match = pickupLocations.find((l) => l.pickup_location === selectedName);
    const nextPin = match?.pin_code || "";
    if (nextPin) {
      setPickupPostcode(nextPin);
    }
    try {
      await fetch("/api/admin/shiprocket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_default_pickup",
          pickup_location: selectedName,
          pickup_postcode: nextPin,
        }),
      });
    } catch {
      // non-blocking
    }
  };

  const runAction = async (
    actionKey: string,
    payload: Record<string, unknown>,
    onSuccess?: (data: Record<string, unknown>) => void
  ) => {
    if (busyAction) return;
    setBusyAction(actionKey);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/admin/shiprocket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as Record<string, unknown>;
      if (!res.ok || !data.success) {
        setErrorMsg(String(data.error || `Action "${actionKey}" failed.`));
        if (data.shipment) {
          setShipment(data.shipment as ShiprocketShipmentRow);
        }
        return;
      }

      if (data.shipment) {
        setShipment(data.shipment as ShiprocketShipmentRow);
      }
      onSuccess?.(data);
      onRefreshOrder();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusyAction(null);
    }
  };

  const handlePreviewPayload = () =>
    runAction(
      "preview_payload",
      {
        action: "preview_payload",
        orderId: order.id,
        weight_kg: Number(weightKg || 0.65),
        length_cm: Number(lengthCm || 32),
        breadth_cm: Number(breadthCm || 26),
        height_cm: Number(heightCm || 6),
        pickup_location: pickupLocation,
        pickup_postcode: pickupPostcode,
        registered_locations: pickupLocations,
      },
      (data) => {
        setPreviewJson((data.preview as Record<string, unknown>) || null);
        setPreviewValidation(
          (data.validation as ShiprocketValidationResult) || null
        );
        setSuccessMsg("Dry-Run payload inspection complete (no real shipment created).");
      }
    );

  const handleCheckRates = () =>
    runAction(
      "serviceability",
      {
        action: "serviceability",
        pickup_postcode: pickupPostcode,
        delivery_postcode: order.shipping_address.pincode,
        weight: Number(weightKg || 0.65),
        length: Number(lengthCm || 32),
        breadth: Number(breadthCm || 26),
        height: Number(heightCm || 6),
        cod: order.payment_method === "COD" && order.payment_status !== "PAID",
      },
      (data) => {
        const inner = (data.data as Record<string, unknown>) || {};
        const innerData = (inner.data as Record<string, unknown>) || {};
        const list = Array.isArray(innerData.available_courier_companies)
          ? (innerData.available_courier_companies as CourierRateOption[])
          : [];
        setRates(list.slice(0, 8));
        if (list.length > 0 && !selectedCourierId) {
          setSelectedCourierId(list[0].courier_company_id);
        }
        setSuccessMsg(
          list.length > 0
            ? `Found ${list.length} serviceable courier(s) for PIN ${order.shipping_address.pincode}.`
            : "No couriers available for this PIN code."
        );
      }
    );

  const handleCreateShipment = () =>
    runAction(
      "create_order",
      {
        action: "create_order",
        orderId: order.id,
        weight_kg: Number(weightKg || 0.65),
        length_cm: Number(lengthCm || 32),
        breadth_cm: Number(breadthCm || 26),
        height_cm: Number(heightCm || 6),
        pickup_location: pickupLocation,
        pickup_postcode: pickupPostcode,
      },
      () => setSuccessMsg("Shiprocket order created successfully.")
    );

  const handleAssignAwb = () => {
    if (!shipment?.shiprocket_shipment_id) return;
    runAction(
      "assign_awb",
      {
        action: "assign_awb",
        shipment_id: shipment.shiprocket_shipment_id,
        courier_id: selectedCourierId || undefined,
      },
      () => setSuccessMsg("AWB assigned successfully.")
    );
  };

  const handleGenerateLabel = () => {
    if (!shipment?.shiprocket_shipment_id) return;
    runAction(
      "generate_label",
      {
        action: "generate_label",
        shipment_id: shipment.shiprocket_shipment_id,
      },
      () => setSuccessMsg("Shipping label generated.")
    );
  };

  const handleSchedulePickup = () => {
    if (!shipment?.shiprocket_shipment_id) return;
    runAction(
      "schedule_pickup",
      {
        action: "schedule_pickup",
        shipment_id: shipment.shiprocket_shipment_id,
      },
      () => setSuccessMsg("Courier pickup scheduled.")
    );
  };

  const handleGenerateManifest = () => {
    if (!shipment?.shiprocket_shipment_id) return;
    runAction(
      "generate_manifest",
      {
        action: "generate_manifest",
        shipment_id: shipment.shiprocket_shipment_id,
      },
      () => setSuccessMsg("Manifest generated.")
    );
  };

  const handleTrackShipment = () => {
    if (!shipment?.shiprocket_shipment_id && !shipment?.awb_number) return;
    runAction(
      "track",
      {
        action: "track",
        awb: shipment?.awb_number || undefined,
        shipment_id: shipment?.shiprocket_shipment_id || undefined,
      },
      () => setSuccessMsg("Live tracking refreshed from Shiprocket.")
    );
  };

  const handleCancelShipment = () => {
    if (!shipment?.shiprocket_order_id) return;
    runAction(
      "cancel",
      {
        action: "cancel",
        shiprocket_order_id: shipment.shiprocket_order_id,
      },
      () => setSuccessMsg("Shipment cancelled in Shiprocket.")
    );
  };

  const isCreated = Boolean(
    shipment?.shiprocket_shipment_id || shipment?.shiprocket_order_id
  );
  const isCancelled = shipment?.shipment_status?.toUpperCase() === "CANCELLED";
  const syncStatus =
    busyAction === "create_order"
      ? "SYNCING"
      : shipment?.sync_status || (isCreated ? "SYNCED" : "NOT_SYNCED");

  const syncBadgeMap = {
    NOT_SYNCED: {
      label: "Not Synced",
      classes: "bg-stone-900 text-stone-300 border-stone-600/40",
    },
    SYNCING: {
      label: "Syncing",
      classes: "bg-amber-950/70 text-amber-300 border-amber-500/40",
    },
    SYNCED: {
      label: "Synced",
      classes: "bg-emerald-950/70 text-emerald-300 border-emerald-500/40",
    },
    FAILED: {
      label: "Failed",
      classes: "bg-rose-950/70 text-rose-300 border-rose-500/40",
    },
  } as const;
  const activeSyncBadge = syncBadgeMap[syncStatus];

  const eligibleLocations = pickupLocations.filter(isEligiblePickupLocation);
  const noPickupConfigured =
    !pickupLoading && !pickupFetchError && eligibleLocations.length === 0;

  return (
    <div className="p-6 rounded-2xl bg-[#091811] border border-[#e5a110]/25 space-y-5 shadow-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-[#e5a110]/15 text-[#f5b92e]">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-sm font-bold uppercase tracking-wider text-white">
              Shiprocket Logistics
            </h2>
            <p className="text-[11px] text-stone-400">
              Courier rates, AWB assignment, shipping labels, and pickup scheduling.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span
            className={`px-3 py-1 rounded-full text-[10px] font-serif uppercase tracking-wider font-semibold border ${activeSyncBadge.classes}`}
          >
            {activeSyncBadge.label}
          </span>
          {shipment && isCreated && (
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-serif uppercase tracking-wider font-semibold border ${
                isCancelled
                  ? "bg-rose-950/70 text-rose-300 border-rose-500/40"
                  : "bg-emerald-950/70 text-emerald-300 border-emerald-500/40"
              }`}
            >
              {shipment.shipment_status}
            </span>
          )}
          <button
            type="button"
            onClick={loadShipmentAndPickups}
            disabled={loadingShipment || Boolean(busyAction)}
            className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-stone-300 border border-white/10 cursor-pointer"
            title="Refresh Shiprocket Pickup Locations"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#f5b92e] ${loadingShipment ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh Pickup Locations</span>
          </button>
        </div>
      </div>

      {/* Actionable Seller Pickup Warning */}
      {noPickupConfigured && (
        <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-500/45 text-amber-200 text-xs flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <strong className="block text-amber-100">
              No Registered Pickup Address Found in Shiprocket
            </strong>
            <span>
              Add a Pickup Address and Company Billing Address in{" "}
              <strong>Shiprocket Dashboard → Settings → Pickup Addresses</strong>, then click
              Refresh above.
            </span>
          </div>
        </div>
      )}

      {pickupFetchError && (
        <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/35 text-amber-200 text-xs flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{pickupFetchError}</span>
        </div>
      )}

      {(errorMsg || (syncStatus === "FAILED" && shipment?.sync_error)) && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <div className="space-y-1">
            <span className="block">{errorMsg || shipment?.sync_error}</span>
            {eligibleLocations.length > 0 && (
              <span className="block text-[11px] text-amber-200">
                Registered Shiprocket hubs:{" "}
                {eligibleLocations
                  .map((l) => `${l.pickup_location} (${l.pin_code}, ${l.city || ""})`)
                  .join(" • ")}
              </span>
            )}
            {shipment?.last_synced_at && (
              <span className="text-[10px] text-rose-300/70 block">
                Last attempt: {new Date(shipment.last_synced_at).toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-start space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Package Dimensions & Registered Pickup Hub Dropdown */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <div>
          <label className="block text-[10px] font-serif uppercase tracking-wider text-stone-400 mb-1">
            Weight (kg)
          </label>
          <input
            type="number"
            step="0.05"
            min="0.1"
            disabled={isCreated}
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white disabled:opacity-60"
          />
        </div>
        <div>
          <label className="block text-[10px] font-serif uppercase tracking-wider text-stone-400 mb-1">
            Length (cm)
          </label>
          <input
            type="number"
            min="1"
            disabled={isCreated}
            value={lengthCm}
            onChange={(e) => setLengthCm(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white disabled:opacity-60"
          />
        </div>
        <div>
          <label className="block text-[10px] font-serif uppercase tracking-wider text-stone-400 mb-1">
            Breadth (cm)
          </label>
          <input
            type="number"
            min="1"
            disabled={isCreated}
            value={breadthCm}
            onChange={(e) => setBreadthCm(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white disabled:opacity-60"
          />
        </div>
        <div>
          <label className="block text-[10px] font-serif uppercase tracking-wider text-stone-400 mb-1">
            Height (cm)
          </label>
          <input
            type="number"
            min="1"
            disabled={isCreated}
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white disabled:opacity-60"
          />
        </div>
        <div>
          <label className="block text-[10px] font-serif uppercase tracking-wider text-stone-400 mb-1">
            Origin PIN
          </label>
          <input
            type="text"
            disabled={isCreated}
            value={pickupPostcode}
            onChange={(e) => setPickupPostcode(e.target.value)}
            placeholder="Auto from hub"
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white disabled:opacity-60"
          />
        </div>
        <div>
          <label className="block text-[10px] font-serif uppercase tracking-wider text-stone-400 mb-1">
            Pickup Hub
          </label>
          {eligibleLocations.length > 0 ? (
            <select
              disabled={isCreated || pickupLoading}
              value={pickupLocation}
              onChange={(e) => handleSelectPickupLocation(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white disabled:opacity-60"
            >
              {eligibleLocations.map((loc) => (
                <option key={loc.id || loc.pickup_location} value={loc.pickup_location}>
                  {loc.pickup_location} ({loc.pin_code})
                  {Number(loc.is_primary_location) === 1 ? " ★" : ""}
                </option>
              ))}
            </select>
          ) : (
            <div className="w-full px-3 py-2 rounded-lg bg-black/40 border border-amber-500/30 text-[11px] text-amber-300">
              {pickupLoading ? "Loading hubs..." : "No eligible hub"}
            </div>
          )}
        </div>
      </div>

      {/* Active Shipment Summary */}
      {shipment && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-black/35 border border-white/10 text-xs">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
              Shiprocket ID
            </span>
            <span className="font-mono font-bold text-white">
              {shipment.shiprocket_shipment_id || "—"}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
              AWB Number
            </span>
            <span className="font-mono font-bold text-[#f5b92e]">
              {shipment.awb_number || "Not Assigned"}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
              Courier
            </span>
            <span className="font-semibold text-white">
              {shipment.courier_name || "Pending"}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
              Pickup Status
            </span>
            <span className="font-semibold text-emerald-300">
              {shipment.pickup_status}
              {shipment.pickup_scheduled_date ? ` (${shipment.pickup_scheduled_date})` : ""}
            </span>
          </div>
        </div>
      )}

      {/* Courier Rates Selection */}
      {rates.length > 0 && (
        <div className="space-y-2">
          <span className="text-[10px] font-serif uppercase tracking-wider text-[#f5b92e] block">
            Select Courier Partner
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {rates.map((r) => {
              const selected = selectedCourierId === r.courier_company_id;
              return (
                <button
                  key={r.courier_company_id}
                  type="button"
                  onClick={() => setSelectedCourierId(r.courier_company_id)}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    selected
                      ? "bg-[#e5a110]/15 border-[#e5a110] text-white"
                      : "bg-black/30 border-white/10 text-stone-300 hover:border-white/25"
                  }`}
                >
                  <div>
                    <span className="text-xs font-semibold block">{r.courier_name}</span>
                    <span className="text-[10px] text-stone-400">
                      ETD: {r.etd || `${r.estimated_delivery_days || "3-5"} days`}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#f5b92e]">
                    {formatPrice(r.rate)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleCheckRates}
          disabled={Boolean(busyAction)}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-stone-200 cursor-pointer disabled:opacity-50"
        >
          <Search className="w-3.5 h-3.5 text-[#f5b92e]" />
          <span>
            {busyAction === "serviceability" ? "Checking..." : "Check Courier Rates"}
          </span>
        </button>

        {!isCreated && (
          <button
            type="button"
            onClick={handlePreviewPayload}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[#e5a110]/30 text-xs text-[#f5b92e] cursor-pointer disabled:opacity-50"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>
              {busyAction === "preview_payload" ? "Previewing..." : "Preview Payload (Dry Run)"}
            </span>
          </button>
        )}

        {!isCreated && (
          <button
            type="button"
            onClick={handleCreateShipment}
            disabled={Boolean(busyAction) || syncStatus === "SYNCING" || noPickupConfigured}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Package className="w-3.5 h-3.5" />
            <span>
              {busyAction === "create_order"
                ? "Syncing..."
                : syncStatus === "FAILED"
                  ? "Retry Sync to Shiprocket"
                  : "Sync to Shiprocket"}
            </span>
          </button>
        )}

        {isCreated && !shipment?.awb_number && !isCancelled && (
          <button
            type="button"
            onClick={handleAssignAwb}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{busyAction === "assign_awb" ? "Assigning..." : "Assign AWB"}</span>
          </button>
        )}

        {isCreated && shipment?.awb_number && !isCancelled && (
          <>
            <button
              type="button"
              onClick={handleGenerateLabel}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-stone-200 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5 text-[#f5b92e]" />
              <span>
                {busyAction === "generate_label" ? "Generating..." : "Generate Label"}
              </span>
            </button>

            {shipment.label_url && (
              <a
                href={shipment.label_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-300 hover:text-white"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download Label</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleSchedulePickup}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-stone-200 cursor-pointer disabled:opacity-50"
            >
              <Calendar className="w-3.5 h-3.5 text-[#f5b92e]" />
              <span>
                {busyAction === "schedule_pickup" ? "Scheduling..." : "Schedule Pickup"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleGenerateManifest}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-stone-200 cursor-pointer disabled:opacity-50"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#f5b92e]" />
              <span>
                {busyAction === "generate_manifest" ? "Generating..." : "Generate Manifest"}
              </span>
            </button>

            {shipment.manifest_url && (
              <a
                href={shipment.manifest_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-300 hover:text-white"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download Manifest</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleTrackShipment}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-stone-200 cursor-pointer disabled:opacity-50"
            >
              <MapPin className="w-3.5 h-3.5 text-[#f5b92e]" />
              <span>{busyAction === "track" ? "Tracking..." : "Track Shipment"}</span>
            </button>
          </>
        )}

        {isCreated && !isCancelled && (
          <button
            type="button"
            onClick={handleCancelShipment}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-950/70 border border-rose-500/30 text-xs text-rose-300 cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>{busyAction === "cancel" ? "Cancelling..." : "Cancel Shipment"}</span>
          </button>
        )}
      </div>

      {previewJson && (
        <div className="p-4 rounded-xl bg-black/50 border border-[#e5a110]/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-serif uppercase tracking-wider text-[#f5b92e]">
              Dry-Run Shipment Payload &amp; Validation
            </span>
            <button
              type="button"
              onClick={() => {
                setPreviewJson(null);
                setPreviewValidation(null);
              }}
              className="text-[10px] text-stone-400 hover:text-white cursor-pointer"
            >
              Hide
            </button>
          </div>

          {previewValidation && (
            <div className="space-y-1.5 text-xs">
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-stone-200 border border-white/10">
                  pickup_location: {String(previewJson.pickup_location || "—")}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-stone-200 border border-white/10">
                  origin_pin: {pickupPostcode || "—"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                    previewValidation.valid
                      ? "bg-emerald-950/80 text-emerald-300 border border-emerald-500/40"
                      : "bg-rose-950/80 text-rose-300 border border-rose-500/40"
                  }`}
                >
                  Payload: {previewValidation.valid ? "VALID" : "INVALID"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                    previewValidation.pickupLocationValid
                      ? "bg-emerald-950/80 text-emerald-300 border border-emerald-500/40"
                      : "bg-amber-950/80 text-amber-300 border border-amber-500/40"
                  }`}
                >
                  Pickup Hub:{" "}
                  {previewValidation.pickupLocationValid ? "REGISTERED" : "NEEDS SETUP"}
                </span>
              </div>
              {previewValidation.missingFields.length > 0 && (
                <p className="text-rose-300 text-[11px]">
                  Missing mandatory fields: {previewValidation.missingFields.join(", ")}
                </p>
              )}
              {previewValidation.sellerError && (
                <p className="text-amber-300 text-[11px]">{previewValidation.sellerError}</p>
              )}
              {previewValidation.customerError && (
                <p className="text-rose-300 text-[11px]">{previewValidation.customerError}</p>
              )}
            </div>
          )}

          <pre className="text-[11px] font-mono text-stone-300 overflow-x-auto max-h-60">
            {JSON.stringify(previewJson, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
