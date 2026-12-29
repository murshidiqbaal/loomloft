import {
  getSupabaseAdminClient,
  STORAGE_BUCKET,
  getPublicStorageUrl,
  generatePresignedUploadUrl,
  deleteStorageFile,
} from "@/lib/supabase/storage";
import type { AllowedMimeType, ProviderHealth } from "./storage-types";
import { isSupabaseStorageConfigured } from "./storage-config";

export const SUPABASE_MEDIA_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET || STORAGE_BUCKET;

export const SUPABASE_PRODUCTS_BUCKET =
  process.env.SUPABASE_PRODUCTS_BUCKET || "loomloft-products";

export const SUPABASE_SAREES_BUCKET = "loomloft-sarees";
export const SUPABASE_NIGHTY_BUCKET = "loomloft-nighty";
export const SUPABASE_COMMON_BUCKET = "loomloft-common";
export const SUPABASE_OFFER_PRODUCTS_BUCKET = "loomloft-offer-products";

/**
 * Routes uploads to the dedicated Supabase bucket:
 * - Offer Products -> loomloft-offer-products
 * - Nighty / Nightwear / Loungewear -> loomloft-nighty
 * - Sarees / Kanchipuram / Banarasi / Bridal / Zari / Silk -> loomloft-sarees
 * - Everything else -> loomloft-common
 */
export function resolveSupabaseBucket(
  assetType: string,
  productCategory?: string
): string {
  const hint = (productCategory || "").toLowerCase();
  if (assetType === "offer-product" || hint.includes("offer-product")) {
    return SUPABASE_OFFER_PRODUCTS_BUCKET;
  }
  if (
    hint.includes("nighty") ||
    hint.includes("nightwear") ||
    hint.includes("lounge") ||
    hint.includes("slip") ||
    hint.includes("robe")
  ) {
    return SUPABASE_NIGHTY_BUCKET;
  }
  if (
    assetType === "product" &&
    (hint.includes("saree") ||
      hint.includes("kanchi") ||
      hint.includes("banaras") ||
      hint.includes("bridal") ||
      hint.includes("zari") ||
      hint.includes("silk") ||
      hint.includes("festive"))
  ) {
    return SUPABASE_SAREES_BUCKET;
  }
  return SUPABASE_COMMON_BUCKET;
}

export function getSupabaseBucketPublicUrl(bucket: string, objectKey: string): string {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectKey}`;
}

export async function createSupabasePresignedUpload(
  objectKey: string,
  bucket: string = SUPABASE_MEDIA_BUCKET
) {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(objectKey, { upsert: false });

  if (error || !data) {
    throw new Error(`Supabase presign error: ${error?.message ?? "unknown"}`);
  }

  return {
    provider: "supabase" as const,
    bucket,
    objectKey,
    presignedUrl: data.signedUrl,
    publicUrl:
      bucket === SUPABASE_MEDIA_BUCKET
        ? getPublicStorageUrl(objectKey)
        : getSupabaseBucketPublicUrl(bucket, objectKey),
    token: data.token,
    expiresIn: 600,
  };
}

export async function uploadToSupabase(
  objectKey: string,
  buffer: Buffer,
  contentType: AllowedMimeType
): Promise<{ bucket: string; objectKey: string; publicUrl: string }> {
  const admin = getSupabaseAdminClient();
  const { error } = await admin.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .upload(objectKey, buffer, {
      contentType,
      upsert: false,
      cacheControl: "31536000",
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  return {
    bucket: SUPABASE_MEDIA_BUCKET,
    objectKey,
    publicUrl: getPublicStorageUrl(objectKey),
  };
}

export async function deleteFromSupabase(
  objectKey: string,
  bucket: string = SUPABASE_MEDIA_BUCKET
): Promise<void> {
  if (bucket === SUPABASE_MEDIA_BUCKET) {
    await deleteStorageFile(objectKey);
    return;
  }
  const admin = getSupabaseAdminClient();
  const { error } = await admin.storage.from(bucket).remove([objectKey]);
  if (error) {
    throw new Error(`Supabase delete failed: ${error.message}`);
  }
}

export async function downloadFromSupabase(objectKey: string): Promise<Buffer> {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .download(objectKey);

  if (error || !data) {
    throw new Error(
      `Supabase download failed for ${objectKey}: ${error?.message ?? "not found"}`
    );
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function checkSupabaseObjectExists(objectKey: string): Promise<{
  exists: boolean;
  size?: number;
}> {
  const admin = getSupabaseAdminClient();
  const parts = objectKey.split("/");
  const fileName = parts.pop() || "";
  const folderPath = parts.join("/");

  const { data, error } = await admin.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .list(folderPath, { search: fileName, limit: 5 });

  if (error || !data) {
    return { exists: false };
  }

  const match = data.find((item) => item.name === fileName);
  if (!match) return { exists: false };

  const size =
    typeof match.metadata?.size === "number" ? match.metadata.size : undefined;
  return { exists: true, size };
}

export async function checkSupabaseHealth(enabled: boolean): Promise<ProviderHealth> {
  const checkedAt = new Date().toISOString();
  if (!isSupabaseStorageConfigured()) {
    return {
      provider: "supabase",
      configured: false,
      enabled,
      connected: false,
      bucket: SUPABASE_MEDIA_BUCKET,
      accessMode: "unknown",
      message: "Supabase URL or Service Role Key is not configured.",
      checkedAt,
    };
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin.storage.getBucket(SUPABASE_MEDIA_BUCKET);
    if (error || !data) {
      return {
        provider: "supabase",
        configured: true,
        enabled,
        connected: false,
        bucket: SUPABASE_MEDIA_BUCKET,
        accessMode: "unknown",
        message: `Bucket "${SUPABASE_MEDIA_BUCKET}" check failed: ${error?.message ?? "not found"}`,
        checkedAt,
      };
    }

    return {
      provider: "supabase",
      configured: true,
      enabled,
      connected: true,
      bucket: SUPABASE_MEDIA_BUCKET,
      accessMode: data.public ? "public" : "private",
      message: `Connected to bucket "${SUPABASE_MEDIA_BUCKET}" (${data.public ? "public" : "private"}).`,
      checkedAt,
    };
  } catch (err) {
    return {
      provider: "supabase",
      configured: true,
      enabled,
      connected: false,
      bucket: SUPABASE_MEDIA_BUCKET,
      accessMode: "unknown",
      message: err instanceof Error ? err.message : "Supabase health check failed.",
      checkedAt,
    };
  }
}
