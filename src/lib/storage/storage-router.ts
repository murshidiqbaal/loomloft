import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import {
  getStorageConfig,
  isNeonStorageConfigured,
  isSupabaseStorageConfigured,
} from "./storage-config";
import type {
  AssetType,
  StorageConfig,
  StorageDestination,
  StorageMetadataRecord,
  StorageProvider,
  StorageStats,
} from "./storage-types";

// In-process reservation counter to prevent simultaneous burst uploads from skewing allocation
let _pendingReservations = { supabase: 0, neon: 0, resetAt: 0 };

function getActiveReservations() {
  if (Date.now() > _pendingReservations.resetAt) {
    _pendingReservations = { supabase: 0, neon: 0, resetAt: Date.now() + 30_000 };
  }
  return _pendingReservations;
}

export function reserveProviderSlot(provider: StorageProvider) {
  const res = getActiveReservations();
  res[provider] += 1;
}

/**
 * Fetches live image counts and storage statistics from Supabase PostgreSQL.
 * Gracefully reports tablesReady = false if the SQL migration hasn't been executed yet.
 */
export async function getStorageStats(): Promise<StorageStats> {
  const config = await getStorageConfig();

  const empty: StorageStats = {
    supabaseCount: 0,
    neonCount: 0,
    totalCount: 0,
    supabasePercent: 0,
    neonPercent: 0,
    targetSupabasePercent: config.supabaseAllocationPercent,
    targetNeonPercent: config.neonAllocationPercent,
    imbalanceCount: 0,
    failedCount: 0,
    missingCount: 0,
    totalBytesSupabase: 0,
    totalBytesNeon: 0,
    tablesReady: false,
    lastSuccessfulUpload: null,
  };

  if (!isSupabaseStorageConfigured()) {
    return empty;
  }

  try {
    const supabase = getSupabaseAdminClient();
    const [piRes, maRes] = await Promise.all([
      supabase
        .from("product_images")
        .select("storage_provider, file_size, upload_status, created_at"),
      supabase
        .from("media_assets")
        .select("storage_provider, file_size, upload_status, created_at"),
    ]);

    if (piRes.error || maRes.error) {
      return empty;
    }

    const rows = [...(piRes.data ?? []), ...(maRes.data ?? [])];
    let supabaseCount = 0;
    let neonCount = 0;
    let failedCount = 0;
    let missingCount = 0;
    let totalBytesSupabase = 0;
    let totalBytesNeon = 0;
    let lastSuccessfulUpload: string | null = null;

    for (const row of rows) {
      if (row.upload_status === "failed") {
        failedCount += 1;
        continue;
      }
      if (row.upload_status === "missing") {
        missingCount += 1;
      }

      if (row.storage_provider === "supabase") {
        supabaseCount += 1;
        totalBytesSupabase += Number(row.file_size || 0);
      } else if (row.storage_provider === "neon") {
        neonCount += 1;
        totalBytesNeon += Number(row.file_size || 0);
      }

      if (
        row.upload_status === "completed" &&
        row.created_at &&
        (!lastSuccessfulUpload || row.created_at > lastSuccessfulUpload)
      ) {
        lastSuccessfulUpload = row.created_at;
      }
    }

    const totalCount = supabaseCount + neonCount;
    const supabasePercent =
      totalCount > 0 ? Math.round((supabaseCount / totalCount) * 100) : 0;
    const neonPercent =
      totalCount > 0 ? 100 - supabasePercent : 0;

    const targetSupabaseCount = Math.round(
      (totalCount * config.supabaseAllocationPercent) / 100
    );
    const imbalanceCount = Math.abs(supabaseCount - targetSupabaseCount);

    return {
      supabaseCount,
      neonCount,
      totalCount,
      supabasePercent,
      neonPercent,
      targetSupabasePercent: config.supabaseAllocationPercent,
      targetNeonPercent: config.neonAllocationPercent,
      imbalanceCount,
      failedCount,
      missingCount,
      totalBytesSupabase,
      totalBytesNeon,
      tablesReady: true,
      lastSuccessfulUpload,
    };
  } catch {
    return empty;
  }
}

export interface RoutingDecision {
  provider: StorageProvider;
  reason: string;
  config: StorageConfig;
}

/**
 * Deterministic, concurrency-safe provider selection.
 * Never silently falls back to an unrequested provider when manual selection fails.
 */
export async function selectStorageProvider(options: {
  destination?: StorageDestination;
  assetType?: AssetType;
  batchOffset?: { supabasePlanned: number; neonPlanned: number };
}): Promise<RoutingDecision> {
  const config = await getStorageConfig();
  const destination = options.destination ?? "auto";
  const supabaseReady = config.supabaseEnabled && isSupabaseStorageConfigured();
  const neonReady = config.neonEnabled && isNeonStorageConfigured();

  // 1. Explicit manual selection
  if (destination === "supabase") {
    if (!supabaseReady) {
      throw new Error(
        "Supabase Storage is disabled or not configured. Enable it or choose Neon Object Storage."
      );
    }
    return { provider: "supabase", reason: "manual_selection", config };
  }

  if (destination === "neon") {
    if (!neonReady) {
      throw new Error(
        "Neon Object Storage is not configured or disabled. Add Neon S3 credentials in .env.local or use Supabase Storage fallback."
      );
    }
    return { provider: "neon", reason: "manual_selection", config };
  }

  // 2. Category override (when auto-routing)
  if (options.assetType && config.categoryOverrides[options.assetType]) {
    const override = config.categoryOverrides[options.assetType]!;
    if (override === "supabase" && supabaseReady) {
      return { provider: "supabase", reason: `category_override:${options.assetType}`, config };
    }
    if (override === "neon" && neonReady) {
      return { provider: "neon", reason: `category_override:${options.assetType}`, config };
    }
  }

  // 3. Availability check for Automatic mode
  if (!supabaseReady && !neonReady) {
    throw new Error("Neither Supabase Storage nor Neon Object Storage is available.");
  }
  if (supabaseReady && !neonReady) {
    if (config.fallbackProvider === "none") {
      throw new Error(
        "Neon Object Storage is unavailable and automatic fallback is disabled."
      );
    }
    return {
      provider: "supabase",
      reason: "neon_unconfigured_fallback_supabase",
      config,
    };
  }
  if (neonReady && !supabaseReady) {
    if (config.fallbackProvider === "none") {
      throw new Error(
        "Supabase Storage is unavailable and automatic fallback is disabled."
      );
    }
    return {
      provider: "neon",
      reason: "supabase_unconfigured_fallback_neon",
      config,
    };
  }

  // 4. Both providers ready — deterministic deficit calculation
  const stats = await getStorageStats();
  const reservations = getActiveReservations();
  const offset = options.batchOffset ?? { supabasePlanned: 0, neonPlanned: 0 };

  const effectiveSupabase =
    stats.supabaseCount + reservations.supabase + offset.supabasePlanned;
  const effectiveNeon =
    stats.neonCount + reservations.neon + offset.neonPlanned;
  const effectiveTotal = effectiveSupabase + effectiveNeon + 1;

  const targetSupabase =
    (effectiveTotal * config.supabaseAllocationPercent) / 100;
  const targetNeon =
    (effectiveTotal * config.neonAllocationPercent) / 100;

  const supabaseDeficit = targetSupabase - effectiveSupabase;
  const neonDeficit = targetNeon - effectiveNeon;

  const chosen: StorageProvider =
    neonDeficit > supabaseDeficit ? "neon" : "supabase";

  reserveProviderSlot(chosen);

  return {
    provider: chosen,
    reason: `auto_allocation_deficit (supabase=${effectiveSupabase}, neon=${effectiveNeon}, target=${config.supabaseAllocationPercent}/${config.neonAllocationPercent})`,
    config,
  };
}

/**
 * Lists unified media records from both `product_images` and `media_assets`.
 */
export async function listAllMediaMetadata(filters?: {
  provider?: StorageProvider | "all";
  assetType?: AssetType | "all";
  search?: string;
}): Promise<{ records: StorageMetadataRecord[]; tablesReady: boolean }> {
  if (!isSupabaseStorageConfigured()) {
    return { records: [], tablesReady: false };
  }

  const supabase = getSupabaseAdminClient();
  const [piRes, maRes] = await Promise.all([
    supabase.from("product_images").select("*").order("created_at", { ascending: false }),
    supabase.from("media_assets").select("*").order("created_at", { ascending: false }),
  ]);

  if (piRes.error || maRes.error) {
    return { records: [], tablesReady: false };
  }

  const productRecords: StorageMetadataRecord[] = (piRes.data ?? []).map((r) => ({
    id: r.id,
    table: "product_images",
    assetType: "product",
    entityId: r.product_id,
    productId: r.product_id,
    storageProvider: r.storage_provider,
    storageBucket: r.storage_bucket,
    storageObjectKey: r.storage_object_key,
    publicUrl: r.image_url,
    fileName: r.file_name,
    mimeType: r.mime_type,
    fileSize: Number(r.file_size || 0),
    width: r.width,
    height: r.height,
    altText: r.alt_text || "",
    displayOrder: r.display_order ?? 0,
    isPrimary: Boolean(r.is_primary),
    uploadStatus: r.upload_status || "completed",
    checksum: r.checksum,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  const mediaRecords: StorageMetadataRecord[] = (maRes.data ?? []).map((r) => ({
    id: r.id,
    table: "media_assets",
    assetType: r.asset_type,
    entityId: r.entity_id,
    productId: null,
    storageProvider: r.storage_provider,
    storageBucket: r.storage_bucket,
    storageObjectKey: r.storage_object_key,
    publicUrl: r.public_url,
    fileName: r.file_name,
    mimeType: r.mime_type,
    fileSize: Number(r.file_size || 0),
    width: r.width,
    height: r.height,
    altText: r.alt_text || "",
    displayOrder: 0,
    isPrimary: Boolean(r.is_primary),
    uploadStatus: r.upload_status || "completed",
    checksum: r.checksum,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  let combined = [...productRecords, ...mediaRecords].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  if (filters?.provider && filters.provider !== "all") {
    combined = combined.filter((r) => r.storageProvider === filters.provider);
  }
  if (filters?.assetType && filters.assetType !== "all") {
    combined = combined.filter((r) => r.assetType === filters.assetType);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    combined = combined.filter(
      (r) =>
        r.fileName.toLowerCase().includes(q) ||
        r.storageObjectKey.toLowerCase().includes(q) ||
        r.altText.toLowerCase().includes(q) ||
        (r.entityId || "").toLowerCase().includes(q)
    );
  }

  return { records: combined, tablesReady: true };
}
