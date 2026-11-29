import { NextRequest, NextResponse } from "next/server";
import { isValidObjectKey } from "@/lib/storage/storage-validation";
import { getNeonSignedDownloadUrl } from "@/lib/storage/neon-storage";

export async function GET(req: NextRequest) {
  try {
    const key = new URL(req.url).searchParams.get("key") || "";
    if (!key || !isValidObjectKey(key)) {
      return NextResponse.json({ error: "Invalid object key." }, { status: 400 });
    }

    const signedUrl = await getNeonSignedDownloadUrl(key, 300);
    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: {
        "Cache-Control": "public, max-age=240, stale-while-revalidate=60",
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to resolve Neon object." },
      { status: 500 }
    );
  }
}
