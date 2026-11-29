import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import {
  migrateImage,
  validateProvider,
  type MigrationJobResult,
  type StorageProvider,
} from "@/lib/storage";

export async function GET() {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("storage_migrations")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ success: true, tablesReady: false, logs: [] });
    }

    return NextResponse.json({ success: true, tablesReady: true, logs: data ?? [] });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to fetch logs." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const {
      items,
      destinationProvider,
      dryRun = false,
      keepSource = false,
    }: {
      items: { assetId: string; assetTable: "product_images" | "media_assets" }[];
      destinationProvider: string;
      dryRun?: boolean;
      keepSource?: boolean;
    } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "At least one asset must be selected." },
        { status: 400 }
      );
    }

    if (!validateProvider(destinationProvider)) {
      return NextResponse.json(
        { success: false, error: `Invalid destination provider: "${destinationProvider}".` },
        { status: 400 }
      );
    }

    const results: MigrationJobResult[] = [];
    for (const item of items.slice(0, 50)) {
      const res = await migrateImage({
        assetId: item.assetId,
        assetTable: item.assetTable,
        destinationProvider: destinationProvider as StorageProvider,
        dryRun,
        keepSource,
      });
      results.push(res);
    }

    return NextResponse.json({
      success: true,
      dryRun,
      total: results.length,
      completed: results.filter((r) => r.status === "completed").length,
      failed: results.filter((r) => r.status !== "completed").length,
      results,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Migration request failed.",
      },
      { status: 500 }
    );
  }
}
