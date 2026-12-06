/**
 * Centralized LoomLoft Dual Image Storage Service
 * Routes all storage operations across Supabase Storage and Neon Object Storage.
 */

import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import type {
  AllowedMimeType,
  AssetType,
  DirectUploadRequest,
  StorageDestination,
  StorageMetadataRecord,
  StorageProvider,
} from "./storage-types";
import {
  computeSha256,
  generateObjectKey,
  isValidObjectKey,
  validateFileSize,
  validateMimeType,
} from "./storage-validation";
import {
  resolveSupabaseBucket,
  checkSupabaseHealth,
  checkSupabaseObjectExists,
  createSupabasePresignedUpload,
  deleteFromSupabase,
  uploadToSupabase,
} from "./supabase-storage";
import {
  checkNeonHealth,
  checkNeonObjectExists,
  createNeonPresignedUpload,
  deleteFromNeon,
  getNeonPublicOrProxyUrl,
  uploadToNeon,
} from "./neon-storage";
import {
  getStorageStats,
  listAllMediaMetadata,
  selectStorageProvider,
} from "./storage-router";
import { getStorageConfig } from "./storage-config";
import { migrateAsset } from "./storage-migration";

export * from "./storage-types";
export * from "./storage-validation";
export * from "./storage-config";
export * from "./storage-router";
export * from "./storage-migration";
export * from "./url-resolver";

export async function uploadImage(req: DirectUploadRequest): Promise<StorageMetadataRecord> {
  if (!validateMimeType(req.contentType)) {
    throw new Error(`Unsupported MIME type: ${req.contentType}`);
  }
  if (!validateFileSize(req.buffer.length)) {
    throw new Error("File size exceeds 10 MB limit or is empty.");
  }

  const routing = await selectStorageProvider({
    destination: req.destination ?? "auto",
    assetType: req.assetType,
  });

  const provider = routing.provider;
  const objectKey = generateObjectKey(
    provider,
    req.assetType,
    req.contentType,
    req.entityId
  );

  const uploadRes =
    provider === "supabase"
      ? await uploadToSupabase(objectKey, req.buffer, req.contentType)
      : await uploadToNeon(objectKey, req.buffer, req.contentType);

  const checksum = computeSha256(req.buffer);
  const supabase = getSupabaseAdminClient();
  const now = new Date().toISOString();

  try {
    if (req.assetType === "product" && req.entityId) {
      const { data, error } = await supabase
        .from("product_images")
        .insert({
          product_id: req.entityId,
          image_url: uploadRes.publicUrl,
          storage_provider: provider,
          storage_bucket: uploadRes.bucket,
          storage_object_key: uploadRes.objectKey,
          file_name: req.fileName,
          mime_type: req.contentType,
          file_size: req.buffer.length,
          alt_text: req.altText ?? "",
          display_order: req.displayOrder ?? 0,
          is_primary: req.isPrimary ?? false,
          upload_status: "completed",
          checksum,
          created_at: now,
          updated_at: now,
        })
        .select("*")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to insert product_images record");
      }

      return {
        id: data.id,
        table: "product_images",
        assetType: "product",
        entityId: data.product_id,
        productId: data.product_id,
        storageProvider: provider,
        storageBucket: data.storage_bucket,
        storageObjectKey: data.storage_object_key,
        publicUrl: data.image_url,
        fileName: data.file_name,
        mimeType: data.mime_type,
        fileSize: Number(data.file_size),
        altText: data.alt_text || "",
        displayOrder: data.display_order,
        isPrimary: data.is_primary,
        uploadStatus: data.upload_status,
        checksum: data.checksum,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }

    const { data, error } = await supabase
      .from("media_assets")
      .insert({
        asset_type: req.assetType,
        entity_id: req.entityId ?? null,
        storage_provider: provider,
        storage_bucket: uploadRes.bucket,
        storage_object_key: uploadRes.objectKey,
        public_url: uploadRes.publicUrl,
        file_name: req.fileName,
        mime_type: req.contentType,
        file_size: req.buffer.length,
        alt_text: req.altText ?? "",
        is_primary: req.isPrimary ?? false,
        upload_status: "completed",
        checksum,
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to insert media_assets record");
    }

    return {
      id: data.id,
      table: "media_assets",
      assetType: data.asset_type,
      entityId: data.entity_id,
      productId: null,
      storageProvider: provider,
      storageBucket: data.storage_bucket,
      storageObjectKey: data.storage_object_key,
      publicUrl: data.public_url,
      fileName: data.file_name,
      mimeType: data.mime_type,
      fileSize: Number(data.file_size),
      altText: data.alt_text || "",
      displayOrder: 0,
      isPrimary: data.is_primary,
      uploadStatus: data.upload_status,
      checksum: data.checksum,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  } catch (dbErr) {
    // Prevent orphan files if metadata insert fails
    try {
      if (provider === "supabase") {
        await deleteFromSupabase(uploadRes.objectKey);
      } else {
        await deleteFromNeon(uploadRes.objectKey);
      }
    } catch {}
    throw dbErr;
  }
}

export async function uploadMultipleImages(
  requests: DirectUploadRequest[]
): Promise<StorageMetadataRecord[]> {
  const results: StorageMetadataRecord[] = [];
  for (const req of requests) {
    const res = await uploadImage(req);
    results.push(res);
  }
  return results;
}

export async function createPresignedUploadForDestination(params: {
  contentType: AllowedMimeType;
  assetType: AssetType;
  entityId?: string;
  productCategory?: string;
  destination?: StorageDestination;
  batchOffset?: { supabasePlanned: number; neonPlanned: number };
}) {
  const routing = await selectStorageProvider({
    destination: params.destination ?? "auto",
    assetType: params.assetType,
    batchOffset: params.batchOffset,
  });

  const objectKey = generateObjectKey(
    routing.provider,
    params.assetType,
    params.contentType,
    params.entityId,
    params.productCategory
  );

  if (routing.provider === "supabase") {
    const targetBucket = resolveSupabaseBucket(
      params.assetType,
      params.productCategory
    );
    return createSupabasePresignedUpload(objectKey, targetBucket);
  }
  return createNeonPresignedUpload(objectKey, params.contentType);
}

export async function deleteImage(params: {
  provider: StorageProvider;
  objectKey: string;
  bucket?: string;
  assetId?: string;
  assetTable?: "product_images" | "media_assets";
}): Promise<void> {
  if (!isValidObjectKey(params.objectKey)) {
    throw new Error(`Invalid object key: ${params.objectKey}`);
  }

  if (params.provider === "supabase") {
    await deleteFromSupabase(params.objectKey, params.bucket);
  } else {
    await deleteFromNeon(params.objectKey);
  }

  if (params.assetId && params.assetTable) {
    const supabase = getSupabaseAdminClient();
    await supabase.from(params.assetTable).delete().eq("id", params.assetId);
  }
}

export async function replaceImage(
  oldParams: {
    provider: StorageProvider;
    objectKey: string;
    assetId?: string;
    assetTable?: "product_images" | "media_assets";
  },
  newReq: DirectUploadRequest
): Promise<StorageMetadataRecord> {
  const uploaded = await uploadImage(newReq);
  await deleteImage(oldParams);
  return uploaded;
}

export async function checkImageExists(
  provider: StorageProvider,
  objectKey: string
) {
  return provider === "supabase"
    ? checkSupabaseObjectExists(objectKey)
    : checkNeonObjectExists(objectKey);
}

export function getImageUrl(provider: StorageProvider, objectKey: string): string {
  if (provider === "neon") {
    return getNeonPublicOrProxyUrl(objectKey);
  }
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "loomloft-media";
  return `${base}/storage/v1/object/public/${bucket}/${objectKey}`;
}

export async function getStorageProvider(
  assetId: string,
  assetTable: "product_images" | "media_assets"
): Promise<StorageProvider | null> {
  const supabase = getSupabaseAdminClient();
  const { data } = await supabase
    .from(assetTable)
    .select("storage_provider")
    .eq("id", assetId)
    .maybeSingle();
  return (data?.storage_provider as StorageProvider) ?? null;
}

export async function getImageMetadata(
  assetId: string,
  assetTable: "product_images" | "media_assets"
) {
  const { records } = await listAllMediaMetadata();
  return records.find((r) => r.id === assetId && r.table === assetTable) ?? null;
}

export async function getStorageUsage() {
  const [stats, config] = await Promise.all([getStorageStats(), getStorageConfig()]);
  const [supabaseHealth, neonHealth] = await Promise.all([
    checkSupabaseHealth(config.supabaseEnabled),
    checkNeonHealth(config.neonEnabled),
  ]);
  return { stats, config, health: { supabase: supabaseHealth, neon: neonHealth } };
}

export async function verifyImageIntegrity(
  provider: StorageProvider,
  objectKey: string,
  expectedSize?: number
): Promise<{ valid: boolean; exists: boolean; actualSize?: number }> {
  const check = await checkImageExists(provider, objectKey);
  if (!check.exists) {
    return { valid: false, exists: false };
  }
  if (expectedSize !== undefined && check.size !== undefined && check.size !== expectedSize) {
    return { valid: false, exists: true, actualSize: check.size };
  }
  return { valid: true, exists: true, actualSize: check.size };
}

export { migrateAsset as migrateImage, migrateAsset as moveImage };
