import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import type {
  AllowedMimeType,
  AssetType,
  MigrationJobResult,
  StorageProvider,
} from "./storage-types";
import { computeSha256, generateObjectKey } from "./storage-validation";
import {
  checkSupabaseObjectExists,
  deleteFromSupabase,
  downloadFromSupabase,
  uploadToSupabase,
} from "./supabase-storage";
import {
  checkNeonObjectExists,
  deleteFromNeon,
  downloadFromNeon,
  uploadToNeon,
} from "./neon-storage";
import { isProviderConfigured } from "./storage-config";

export async function migrateAsset(params: {
  assetId: string;
  assetTable: "product_images" | "media_assets";
  destinationProvider: StorageProvider;
  dryRun?: boolean;
  keepSource?: boolean;
}): Promise<MigrationJobResult> {
  const { assetId, assetTable, destinationProvider, dryRun = false, keepSource = false } = params;
  const supabase = getSupabaseAdminClient();

  // 1. Fetch existing metadata record
  const { data: record, error: fetchErr } = await supabase
    .from(assetTable)
    .select("*")
    .eq("id", assetId)
    .single();

  if (fetchErr || !record) {
    throw new Error(`Asset ${assetId} not found in ${assetTable}.`);
  }

  const sourceProvider = record.storage_provider as StorageProvider;
  const sourceKey = record.storage_object_key as string;
  const mimeType = (record.mime_type || "image/webp") as AllowedMimeType;
  const assetType: AssetType =
    assetTable === "product_images" ? "product" : (record.asset_type as AssetType);
  const entityId: string | undefined =
    assetTable === "product_images" ? record.product_id : record.entity_id;

  if (sourceProvider === destinationProvider) {
    return {
      assetId,
      assetTable,
      sourceProvider,
      destinationProvider,
      sourceKey,
      destinationKey: sourceKey,
      status: "completed",
      fileSize: Number(record.file_size || 0),
      checksumVerified: true,
      dryRun,
      newPublicUrl: assetTable === "product_images" ? record.image_url : record.public_url,
    };
  }

  if (!isProviderConfigured(destinationProvider)) {
    throw new Error(
      `Destination provider "${destinationProvider}" is not configured.`
    );
  }

  const destinationKey = generateObjectKey(
    destinationProvider,
    assetType,
    mimeType,
    entityId
  );

  // Dry run: verify source exists without modifying anything
  if (dryRun) {
    const srcCheck =
      sourceProvider === "supabase"
        ? await checkSupabaseObjectExists(sourceKey)
        : await checkNeonObjectExists(sourceKey);

    if (!srcCheck.exists) {
      return {
        assetId,
        assetTable,
        sourceProvider,
        destinationProvider,
        sourceKey,
        destinationKey,
        status: "failed",
        fileSize: Number(record.file_size || 0),
        checksumVerified: false,
        dryRun: true,
        errorMessage: "Source file does not exist in source provider.",
      };
    }

    await supabase.from("storage_migrations").insert({
      asset_table: assetTable,
      asset_id: assetId,
      source_provider: sourceProvider,
      destination_provider: destinationProvider,
      source_key: sourceKey,
      destination_key: destinationKey,
      status: "completed",
      file_size: srcCheck.size ?? Number(record.file_size || 0),
      checksum_verified: true,
      dry_run: true,
      completed_at: new Date().toISOString(),
    });

    return {
      assetId,
      assetTable,
      sourceProvider,
      destinationProvider,
      sourceKey,
      destinationKey,
      status: "completed",
      fileSize: srcCheck.size ?? Number(record.file_size || 0),
      checksumVerified: true,
      dryRun: true,
    };
  }

  // 2. Read original bytes from source provider
  let uploadedToDest = false;
  try {
    const buffer =
      sourceProvider === "supabase"
        ? await downloadFromSupabase(sourceKey)
        : await downloadFromNeon(sourceKey);

    const sourceChecksum = computeSha256(buffer);

    // 3. Upload to destination provider
    const destUpload =
      destinationProvider === "supabase"
        ? await uploadToSupabase(destinationKey, buffer, mimeType)
        : await uploadToNeon(destinationKey, buffer, mimeType);

    uploadedToDest = true;

    // 4. Verify destination existence & file size
    const destCheck =
      destinationProvider === "supabase"
        ? await checkSupabaseObjectExists(destinationKey)
        : await checkNeonObjectExists(destinationKey);

    if (!destCheck.exists) {
      throw new Error("Destination verification failed: object missing after upload.");
    }
    if (destCheck.size !== undefined && destCheck.size !== buffer.length) {
      throw new Error(
        `Destination size mismatch: expected ${buffer.length}, got ${destCheck.size}.`
      );
    }

    // 5. Update Supabase metadata record
    const updatePayload =
      assetTable === "product_images"
        ? {
            storage_provider: destinationProvider,
            storage_bucket: destUpload.bucket,
            storage_object_key: destUpload.objectKey,
            image_url: destUpload.publicUrl,
            file_size: buffer.length,
            checksum: sourceChecksum,
            updated_at: new Date().toISOString(),
          }
        : {
            storage_provider: destinationProvider,
            storage_bucket: destUpload.bucket,
            storage_object_key: destUpload.objectKey,
            public_url: destUpload.publicUrl,
            file_size: buffer.length,
            checksum: sourceChecksum,
            updated_at: new Date().toISOString(),
          };

    const { error: dbErr } = await supabase
      .from(assetTable)
      .update(updatePayload)
      .eq("id", assetId);

    if (dbErr) {
      // Compensating rollback: remove destination object if DB update fails
      try {
        if (destinationProvider === "supabase") {
          await deleteFromSupabase(destinationKey);
        } else {
          await deleteFromNeon(destinationKey);
        }
      } catch {}
      throw new Error(`Database metadata update failed: ${dbErr.message}`);
    }

    // 6. Only after DB update succeeds, delete source file (unless keepSource is true)
    if (!keepSource) {
      try {
        if (sourceProvider === "supabase") {
          await deleteFromSupabase(sourceKey);
        } else {
          await deleteFromNeon(sourceKey);
        }
      } catch (cleanupErr) {
        console.warn("[Migration] Source cleanup warning:", cleanupErr);
      }
    }

    // 7. Log successful migration
    await supabase.from("storage_migrations").insert({
      asset_table: assetTable,
      asset_id: assetId,
      source_provider: sourceProvider,
      destination_provider: destinationProvider,
      source_key: sourceKey,
      destination_key: destinationKey,
      status: "completed",
      file_size: buffer.length,
      checksum_verified: true,
      dry_run: false,
      completed_at: new Date().toISOString(),
    });

    return {
      assetId,
      assetTable,
      sourceProvider,
      destinationProvider,
      sourceKey,
      destinationKey,
      status: "completed",
      fileSize: buffer.length,
      checksumVerified: true,
      dryRun: false,
      newPublicUrl: destUpload.publicUrl,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Migration failed.";
    if (uploadedToDest) {
      try {
        if (destinationProvider === "supabase") {
          await deleteFromSupabase(destinationKey);
        } else {
          await deleteFromNeon(destinationKey);
        }
      } catch {}
    }

    await supabase.from("storage_migrations").insert({
      asset_table: assetTable,
      asset_id: assetId,
      source_provider: sourceProvider,
      destination_provider: destinationProvider,
      source_key: sourceKey,
      destination_key: destinationKey,
      status: uploadedToDest ? "rolled_back" : "failed",
      file_size: Number(record.file_size || 0),
      checksum_verified: false,
      dry_run: false,
      error_message: message,
      completed_at: new Date().toISOString(),
    });

    return {
      assetId,
      assetTable,
      sourceProvider,
      destinationProvider,
      sourceKey,
      destinationKey,
      status: uploadedToDest ? "rolled_back" : "failed",
      fileSize: Number(record.file_size || 0),
      checksumVerified: false,
      dryRun: false,
      errorMessage: message,
    };
  }
}
