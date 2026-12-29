import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient, getSupabaseReadClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";

export const dynamic = "force-dynamic";

export interface OfferProductRecord {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  offerPrice: number;
  originalPrice?: number;
  badgeText: string;
  ctaLabel: string;
  ctaHref: string;
  isActive: boolean;
  createdAt?: string;
}

function mapRow(r: Record<string, unknown>): OfferProductRecord {
  return {
    id: String(r.id || ""),
    title: String(r.title || ""),
    subtitle: String(r.subtitle || ""),
    description: String(r.description || ""),
    image: String(r.image || ""),
    offerPrice: Number(r.offer_price || 0),
    originalPrice: r.original_price ? Number(r.original_price) : undefined,
    badgeText: String(r.badge_text || "LIMITED OFFER"),
    ctaLabel: String(r.cta_label || "Explore Offer"),
    ctaHref: String(r.cta_href || "/products"),
    isActive: Boolean(r.is_active ?? true),
    createdAt: r.created_at ? String(r.created_at) : undefined,
  };
}

export async function GET(req: NextRequest) {
  const supabase = getSupabaseReadClient();
  if (!supabase) {
    return NextResponse.json({ success: true, tablesReady: false, offerProducts: [] });
  }

  try {
    const includeAll = req.nextUrl.searchParams.get("all") === "1";
    let query = supabase
      .from("offer_products")
      .select("*")
      .order("created_at", { ascending: false });

    if (!includeAll) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({
        success: true,
        tablesReady: false,
        offerProducts: [],
        warning: error.message,
      });
    }

    return NextResponse.json({
      success: true,
      tablesReady: true,
      offerProducts: (data ?? []).map(mapRow),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to load offer products",
      },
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
    if (!isSupabaseStorageConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();
    const id = body.id || `offer-prod-${Date.now()}`;

    const row = {
      id,
      title: String(body.title || "").trim(),
      subtitle: String(body.subtitle || "").trim(),
      description: String(body.description || "").trim(),
      image: String(body.image || "").trim(),
      offer_price: Number(body.offerPrice || 0),
      original_price: body.originalPrice ? Number(body.originalPrice) : null,
      badge_text: String(body.badgeText || "LIMITED OFFER").trim(),
      cta_label: String(body.ctaLabel || "Explore Offer").trim(),
      cta_href: String(body.ctaHref || "/products").trim(),
      is_active: body.isActive !== false,
      created_at: now,
      updated_at: now,
    };

    const { data, error } = await supabase
      .from("offer_products")
      .insert(row)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      offerProduct: mapRow(data as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to create offer product",
      },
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
    if (!isSupabaseStorageConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.title !== undefined) patch.title = String(body.title).trim();
    if (body.subtitle !== undefined) patch.subtitle = String(body.subtitle).trim();
    if (body.description !== undefined) patch.description = String(body.description).trim();
    if (body.image !== undefined) patch.image = String(body.image).trim();
    if (body.offerPrice !== undefined) patch.offer_price = Number(body.offerPrice);
    if (body.originalPrice !== undefined) {
      patch.original_price = body.originalPrice ? Number(body.originalPrice) : null;
    }
    if (body.badgeText !== undefined) patch.badge_text = String(body.badgeText).trim();
    if (body.ctaLabel !== undefined) patch.cta_label = String(body.ctaLabel).trim();
    if (body.ctaHref !== undefined) patch.cta_href = String(body.ctaHref).trim();
    if (body.isActive !== undefined) patch.is_active = Boolean(body.isActive);

    const { data, error } = await supabase
      .from("offer_products")
      .update(patch)
      .eq("id", String(body.id))
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      offerProduct: mapRow(data as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to update offer product",
      },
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
    if (!isSupabaseStorageConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const { error } = await supabase.from("offer_products").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to delete offer product",
      },
      { status: 500 }
    );
  }
}
