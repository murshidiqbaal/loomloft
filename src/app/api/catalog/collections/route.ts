import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";
import type { CollectionItem } from "@/data/mockData";

export const dynamic = "force-dynamic";

function mapRowToCollection(r: Record<string, unknown>): CollectionItem {
  return {
    id: String(r.id || ""),
    slug: String(r.slug || ""),
    title: String(r.title || ""),
    subtitle: String(r.subtitle || ""),
    description: String(r.description || ""),
    image: String(r.image || ""),
    itemCount: Number(r.item_count ?? 0),
    tag: String(r.tag || "Signature"),
  };
}

export async function GET() {
  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json({ success: true, tablesReady: false, collections: [] });
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("collections")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({
        success: true,
        tablesReady: false,
        collections: [],
        warning: error.message,
      });
    }

    return NextResponse.json({
      success: true,
      tablesReady: true,
      collections: (data ?? []).map(mapRowToCollection),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to load collections" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();
    const id = body.id || `col-${Date.now()}`;

    const { data, error } = await supabase
      .from("collections")
      .insert({
        id,
        slug: body.slug,
        title: body.title,
        subtitle: body.subtitle || "",
        description: body.description || "",
        image: body.image || "",
        item_count: Number(body.itemCount ?? 0),
        tag: body.tag || "Signature",
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      collection: mapRowToCollection(data),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Create collection failed" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Collection id is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("collections")
      .update({
        slug: body.slug,
        title: body.title,
        subtitle: body.subtitle,
        description: body.description,
        image: body.image,
        item_count: body.itemCount !== undefined ? Number(body.itemCount) : undefined,
        tag: body.tag,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      collection: mapRowToCollection(data),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Update collection failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ success: false, error: "Collection id is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const { error } = await supabase.from("collections").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deleted: id });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Delete collection failed" },
      { status: 500 }
    );
  }
}
