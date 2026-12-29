import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import {
  createPresignedUploadForDestination,
  MAX_FILE_SIZE_BYTES,
  validateAssetType,
  validateDestination,
  validateFileSize,
  validateMimeType,
  type AssetType,
  type StorageDestination,
} from "@/lib/storage";

const FOLDER_TO_ASSET_TYPE: Record<string, AssetType> = {
  products: "product",
  product: "product",
  "offer-products": "offer-product",
  "offer-product": "offer-product",
  categories: "general",
  collections: "collection",
  collection: "collection",
  banners: "banner",
  banner: "banner",
  logos: "logo",
  logo: "logo",
  homepage: "homepage",
  promotional: "promotional",
  general: "general",
};

export async function POST(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Admin authentication required." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      contentType,
      assetType: rawAssetType,
      folder,
      entityId,
      productCategory,
      fileSizeHint,
      destination = "auto",
      batchOffset,
    }: {
      contentType: string;
      assetType?: string;
      folder?: string;
      entityId?: string;
      productCategory?: string;
      fileSizeHint?: number;
      destination?: string;
      batchOffset?: { supabasePlanned: number; neonPlanned: number };
    } = body;

    if (!contentType || !validateMimeType(contentType)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid content type: "${contentType}". Allowed: image/jpeg, image/png, image/webp, image/avif.`,
        },
        { status: 400 }
      );
    }

    if (fileSizeHint !== undefined && !validateFileSize(fileSizeHint)) {
      return NextResponse.json(
        {
          success: false,
          error: `File size exceeds the ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB limit.`,
        },
        { status: 400 }
      );
    }

    if (!validateDestination(destination)) {
      return NextResponse.json(
        { success: false, error: `Invalid storage destination: "${destination}".` },
        { status: 400 }
      );
    }

    const mappedAssetType =
      rawAssetType && validateAssetType(rawAssetType)
        ? rawAssetType
        : FOLDER_TO_ASSET_TYPE[folder || "products"] || "product";

    const result = await createPresignedUploadForDestination({
      contentType,
      assetType: mappedAssetType,
      entityId,
      productCategory,
      destination: destination as StorageDestination,
      batchOffset,
    });

    return NextResponse.json({
      success: true,
      provider: result.provider,
      bucket: result.bucket,
      objectKey: result.objectKey,
      storagePath: result.objectKey,
      presignedUrl: result.presignedUrl,
      publicUrl: result.publicUrl,
      token: "token" in result ? result.token : undefined,
      expiresIn: result.expiresIn,
    });
  } catch (error: unknown) {
    console.error("[Dual Storage Presign] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to generate upload URL.",
      },
      { status: 500 }
    );
  }
}
