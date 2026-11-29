import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getStorageUsage } from "@/lib/storage";

export async function GET() {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const usage = await getStorageUsage();

    return NextResponse.json({
      success: true,
      ...usage,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Health check failed.",
      },
      { status: 500 }
    );
  }
}
