import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import {
  deleteImage,
  isValidObjectKey,
  validateProvider,
  type StorageProvider,
} from "@/lib/storage";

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
      provider = "supabase",
      objectKey,
      storagePath,
      bucket,
      assetId,
      assetTable,
    }: {
      provider?: string;
      objectKey?: string;
      storagePath?: string;
      bucket?: string;
      assetId?: string;
      assetTable?: "product_images" | "media_assets";
    } = body;

    const targetKey = objectKey || storagePath;
    if (!targetKey || typeof targetKey !== "string") {
      return NextResponse.json(
        { success: false, error: "objectKey (or storagePath) is required." },
        { status: 400 }
      );
    }

    if (!validateProvider(provider)) {
      return NextResponse.json(
        { success: false, error: `Invalid provider: "${provider}".` },
        { status: 400 }
      );
    }

    if (!isValidObjectKey(targetKey)) {
      return NextResponse.json(
        { success: false, error: "Invalid object key path." },
        { status: 400 }
      );
    }

    await deleteImage({
      provider: provider as StorageProvider,
      objectKey: targetKey,
      bucket,
      assetId,
      assetTable,
    });

    return NextResponse.json({
      success: true,
      provider,
      deleted: targetKey,
    });
  } catch (error: unknown) {
    console.error("[Dual Storage Delete] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file.",
      },
      { status: 500 }
    );
  }
}
