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

export async function createSupabasePresignedUpload(objectKey: string) {
  const res = await generatePresignedUploadUrl(objectKey, 600);
  return {
    provider: "supabase" as const,
    bucket: SUPABASE_MEDIA_BUCKET,
    objectKey: res.storagePath,
    presignedUrl: res.presignedUrl,
    publicUrl: res.publicUrl,
    token: res.token,
    expiresIn: res.expiresIn,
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

export async function deleteFromSupabase(objectKey: string): Promise<void> {
  await deleteStorageFile(objectKey);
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
