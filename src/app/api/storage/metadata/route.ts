import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import {
  deleteImage,
  getStorageStats,
  isValidObjectKey,
  listAllMediaMetadata,
  validateAssetType,
  validateMimeType,
  validateProvider,
  type AssetType,
  type StorageProvider,
} from "@/lib/storage";

export async function GET(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const provider = (searchParams.get("provider") || "all") as StorageProvider | "all";
    const assetType = (searchParams.get("assetType") || "all") as AssetType | "all";
    const search = searchParams.get("search") || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 24)));

    const [{ records, tablesReady }, stats] = await Promise.all([
      listAllMediaMetadata({ provider, assetType, search }),
      getStorageStats(),
    ]);

    const total = records.length;
    const start = (page - 1) * pageSize;
    const items = records.slice(start, start + pageSize);

    return NextResponse.json({
      success: true,
      tablesReady,
      stats,
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch media metadata.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      assetType = "product",
      entityId,
      provider,
      bucket,
      objectKey,
      publicUrl,
      fileName,
      mimeType,
      fileSize = 0,
      altText = "",
      displayOrder = 0,
      isPrimary = false,
    } = body;

    if (!validateProvider(provider)) {
      return NextResponse.json({ success: false, error: "Invalid provider." }, { status: 400 });
    }
    if (!validateAssetType(assetType)) {
      return NextResponse.json({ success: false, error: "Invalid assetType." }, { status: 400 });
    }
    if (!validateMimeType(mimeType)) {
      return NextResponse.json({ success: false, error: "Invalid mimeType." }, { status: 400 });
    }
    if (!isValidObjectKey(objectKey)) {
      return NextResponse.json({ success: false, error: "Invalid objectKey." }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();

    if (assetType === "product" && entityId) {
      const { data, error } = await supabase
        .from("product_images")
        .insert({
          product_id: entityId,
          image_url: publicUrl,
          storage_provider: provider,
          storage_bucket: bucket,
          storage_object_key: objectKey,
          file_name: fileName,
          mime_type: mimeType,
          file_size: fileSize,
          alt_text: altText,
          display_order: displayOrder,
          is_primary: isPrimary,
          upload_status: "completed",
          created_at: now,
          updated_at: now,
        })
        .select("*")
        .single();

      if (error) {
        // If table doesn't exist yet, don't delete the uploaded file — report tablesReady: false
        if (error.message.includes("schema cache") || error.message.includes("does not exist")) {
          return NextResponse.json({
            success: true,
            tablesReady: false,
            warning: "Image uploaded to storage, but Supabase metadata tables are not created yet. Run supabase/migrations/001_dual_image_storage.sql.",
          });
        }
        await deleteImage({ provider, objectKey }).catch(() => {});
        throw new Error(error.message);
      }

      return NextResponse.json({ success: true, tablesReady: true, record: data });
    }

    const { data, error } = await supabase
      .from("media_assets")
      .insert({
        asset_type: assetType,
        entity_id: entityId ?? null,
        storage_provider: provider,
        storage_bucket: bucket,
        storage_object_key: objectKey,
        public_url: publicUrl,
        file_name: fileName,
        mime_type: mimeType,
        file_size: fileSize,
        alt_text: altText,
        is_primary: isPrimary,
        upload_status: "completed",
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (error) {
      if (error.message.includes("schema cache") || error.message.includes("does not exist")) {
        return NextResponse.json({
          success: true,
          tablesReady: false,
          warning: "Image uploaded to storage, but Supabase metadata tables are not created yet. Run supabase/migrations/001_dual_image_storage.sql.",
        });
      }
      await deleteImage({ provider, objectKey }).catch(() => {});
      throw new Error(error.message);
    }

    return NextResponse.json({ success: true, tablesReady: true, record: data });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to save media metadata.",
      },
      { status: 500 }
    );
  }
}
