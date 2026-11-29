import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import {
  getStorageConfig,
  updateStorageConfig,
  validateAllocationPercentages,
} from "@/lib/storage";

export async function GET() {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const config = await getStorageConfig();
    return NextResponse.json({ success: true, config });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to load settings." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const supabaseAllocationPercent = Number(body.supabaseAllocationPercent);
    const neonAllocationPercent = Number(body.neonAllocationPercent);

    if (!validateAllocationPercentages(supabaseAllocationPercent, neonAllocationPercent)) {
      return NextResponse.json(
        {
          success: false,
          error: "Supabase and Neon allocation percentages must be integers totaling 100%.",
        },
        { status: 400 }
      );
    }

    const config = await updateStorageConfig({
      supabaseAllocationPercent,
      neonAllocationPercent,
      autoRoutingEnabled: Boolean(body.autoRoutingEnabled ?? true),
      supabaseEnabled: Boolean(body.supabaseEnabled ?? true),
      neonEnabled: Boolean(body.neonEnabled ?? true),
      fallbackProvider: body.fallbackProvider ?? "supabase",
      categoryOverrides: body.categoryOverrides ?? {},
    });

    return NextResponse.json({ success: true, config });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to save storage settings.",
      },
      { status: 500 }
    );
  }
}
