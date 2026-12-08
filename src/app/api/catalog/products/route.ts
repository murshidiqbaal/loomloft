import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";
import type { Product } from "@/data/mockData";

export const dynamic = "force-dynamic";

function normalizeStory(raw: unknown, origin: string): Product["story"] {
  const defaults: Product["story"] = {
    thread: "Hand-reeled indigenous silk spun on traditional charkha.",
    craft: "Woven on wooden pit looms with generational interlocking technique.",
    originCluster: origin || "India",
    artisanNote: "Handcrafted by master guild weavers.",
    careInstructions: [
      "Specialist dry clean only",
      "Store wrapped in breathable unbleached muslin",
    ],
  };

  let parsed = raw;
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }

  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    return {
      thread: typeof obj.thread === "string" && obj.thread ? obj.thread : defaults.thread,
      craft: typeof obj.craft === "string" && obj.craft ? obj.craft : defaults.craft,
      originCluster:
        typeof obj.originCluster === "string" && obj.originCluster
          ? obj.originCluster
          : defaults.originCluster,
      artisanNote:
        typeof obj.artisanNote === "string" && obj.artisanNote
          ? obj.artisanNote
          : defaults.artisanNote,
      careInstructions: Array.isArray(obj.careInstructions)
        ? obj.careInstructions.map(String)
        : defaults.careInstructions,
    };
  }
  return defaults;
}

function mapRowToProduct(r: Record<string, unknown>): Product {
  const origin = String(r.origin || "");
  return {
    id: String(r.id || ""),
    slug: String(r.slug || ""),
    name: String(r.name || ""),
    sku: String(r.sku || ""),
    price: Number(r.price || 0),
    originalPrice: r.original_price ? Number(r.original_price) : undefined,
    category: String(r.category || "Handloom") as Product["category"],
    collection: String(r.collection || ""),
    fabric: String(r.fabric || ""),
    origin,
    weaveTechnique: String(r.weave_technique || ""),
    description: String(r.description || ""),
    story: normalizeStory(r.story, origin),
    sizes: Array.isArray(r.sizes) ? r.sizes.map(String) : ["Free Size"],
    colors: Array.isArray(r.colors) ? (r.colors as Product["colors"]) : [],
    images: Array.isArray(r.images) ? r.images.map(String) : [],
    stock: Number(r.stock ?? 0),
    rating: Number(r.rating ?? 5),
    reviewCount: Number(r.review_count ?? 0),
    badge: r.badge ? String(r.badge) : undefined,
    isFeatured: Boolean(r.is_featured),
    isNewArrival: Boolean(r.is_new_arrival),
    isBestSeller: Boolean(r.is_best_seller),
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
  };
}

export async function GET() {
  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json({ success: true, tablesReady: false, products: [] });
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({
        success: true,
        tablesReady: false,
        products: [],
        warning: error.message,
      });
    }

    return NextResponse.json({
      success: true,
      tablesReady: true,
      products: (data ?? []).map(mapRowToProduct),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to load products" },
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
    if (!isSupabaseStorageConfigured()) {
      return NextResponse.json({ success: true, tablesReady: false });
    }

    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();
    const id = body.id || `prod-${Date.now()}`;

    const { data, error } = await supabase
      .from("products")
      .insert({
        id,
        slug: body.slug,
        name: body.name,
        sku: body.sku,
        price: Number(body.price || 0),
        original_price: body.originalPrice ? Number(body.originalPrice) : null,
        category: body.category || "Handloom",
        collection: body.collection || "Heritage Series",
        fabric: body.fabric || "",
        origin: body.origin || "",
        weave_technique: body.weaveTechnique || "",
        description: body.description || "",
        story: body.story || "",
        sizes: body.sizes ?? ["Free Size"],
        colors: body.colors ?? [],
        images: body.images ?? [],
        stock: Number(body.stock ?? 0),
        rating: Number(body.rating ?? 5),
        review_count: Number(body.reviewCount ?? 0),
        badge: body.badge || "",
        is_featured: Boolean(body.isFeatured),
        is_new_arrival: Boolean(body.isNewArrival ?? true),
        is_best_seller: Boolean(body.isBestSeller),
        tags: body.tags ?? [],
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({
        success: false,
        tablesReady: false,
        error: error.message,
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      tablesReady: true,
      product: mapRowToProduct(data),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Create product failed" },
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
      return NextResponse.json({ success: false, error: "Product id is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("products")
      .update({
        slug: body.slug,
        name: body.name,
        sku: body.sku,
        price: body.price !== undefined ? Number(body.price) : undefined,
        original_price: body.originalPrice !== undefined ? Number(body.originalPrice) : undefined,
        category: body.category,
        collection: body.collection,
        fabric: body.fabric,
        origin: body.origin,
        weave_technique: body.weaveTechnique,
        description: body.description,
        story: body.story,
        sizes: body.sizes,
        colors: body.colors,
        images: body.images,
        stock: body.stock !== undefined ? Number(body.stock) : undefined,
        badge: body.badge,
        is_featured: body.isFeatured,
        is_new_arrival: body.isNewArrival,
        is_best_seller: body.isBestSeller,
        tags: body.tags,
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
      product: mapRowToProduct(data),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Update product failed" },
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
      return NextResponse.json({ success: false, error: "Product id is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deleted: id });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Delete product failed" },
      { status: 500 }
    );
  }
}
