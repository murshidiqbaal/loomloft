import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient, getSupabaseReadClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";
import {
  DEFAULT_BRAND_SECTIONS,
  type BrandSectionKey,
  type BrandSectionRecord,
} from "@/lib/brand-content";

export const dynamic = "force-dynamic";

function mapDbRow(r: Record<string, unknown>): BrandSectionRecord {
  const key = String(r.section_key || "") as BrandSectionKey;
  const fallback = DEFAULT_BRAND_SECTIONS[key];
  return {
    section_key: key,
    section_number: Number(r.section_number ?? fallback?.section_number ?? 1),
    title: String(r.title ?? fallback?.title ?? key),
    eyebrow: String(r.eyebrow ?? fallback?.eyebrow ?? ""),
    heading: String(r.heading ?? fallback?.heading ?? ""),
    description: String(r.description ?? fallback?.description ?? ""),
    supporting_text: String(r.supporting_text ?? fallback?.supporting_text ?? ""),
    cta_label: String(r.cta_label ?? fallback?.cta_label ?? ""),
    cta_href: String(r.cta_href ?? fallback?.cta_href ?? "/products"),
    media_urls: Array.isArray(r.media_urls)
      ? r.media_urls.map(String)
      : fallback?.media_urls ?? [],
    collection_labels: Array.isArray(r.collection_labels)
      ? r.collection_labels.map(String)
      : fallback?.collection_labels ?? [],
    is_visible: r.is_visible !== false,
    display_order: Number(r.display_order ?? fallback?.display_order ?? 1),
    status: r.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
    draft_data: (r.draft_data as Partial<BrandSectionRecord> | null) ?? null,
    updated_at: r.updated_at ? String(r.updated_at) : undefined,
  };
}

export async function GET(req: NextRequest) {
  const isAdminQuery = req.nextUrl.searchParams.get("admin") === "1";
  if (isAdminQuery) {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  const defaultsList = Object.values(DEFAULT_BRAND_SECTIONS).sort(
    (a, b) => a.display_order - b.display_order
  );

  const supabase = isAdminQuery
    ? isSupabaseStorageConfigured()
      ? getSupabaseAdminClient()
      : null
    : getSupabaseReadClient();

  if (!supabase) {
    return NextResponse.json({
      success: true,
      tablesReady: false,
      sections: defaultsList,
    });
  }

  try {
    let query = supabase
      .from("brand_sections")
      .select("*")
      .order("display_order", { ascending: true });

    if (!isAdminQuery) {
      query = query.eq("status", "PUBLISHED");
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return NextResponse.json({
        success: true,
        tablesReady: !error,
        sections: defaultsList,
      });
    }

    const byKey = new Map<string, BrandSectionRecord>();
    for (const d of defaultsList) byKey.set(d.section_key, d);
    for (const row of data) {
      const mapped = mapDbRow(row as Record<string, unknown>);
      if (!isAdminQuery) mapped.draft_data = undefined;
      byKey.set(mapped.section_key, mapped);
    }

    const merged = Array.from(byKey.values()).sort(
      (a, b) => a.display_order - b.display_order
    );

    return NextResponse.json({
      success: true,
      tablesReady: true,
      sections: merged,
    });
  } catch {
    return NextResponse.json({
      success: true,
      tablesReady: false,
      sections: defaultsList,
    });
  }
}

export async function PUT(req: NextRequest) {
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

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const sectionKey = String(body.section_key || "") as BrandSectionKey;
    const mode = body.mode === "draft" ? "draft" : "publish";

    if (!sectionKey || !DEFAULT_BRAND_SECTIONS[sectionKey]) {
      return NextResponse.json(
        { success: false, error: "Invalid section_key" },
        { status: 400 }
      );
    }

    const fallback = DEFAULT_BRAND_SECTIONS[sectionKey];
    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();

    const contentPayload = {
      title: String(body.title ?? fallback.title),
      eyebrow: String(body.eyebrow ?? fallback.eyebrow),
      heading: String(body.heading ?? fallback.heading),
      description: String(body.description ?? fallback.description),
      supporting_text: String(body.supporting_text ?? fallback.supporting_text),
      cta_label: String(body.cta_label ?? fallback.cta_label),
      cta_href: String(body.cta_href ?? fallback.cta_href),
      media_urls: Array.isArray(body.media_urls)
        ? body.media_urls.map(String)
        : fallback.media_urls,
      collection_labels: Array.isArray(body.collection_labels)
        ? body.collection_labels.map(String)
        : fallback.collection_labels,
      is_visible: body.is_visible !== false,
      display_order: Number(body.display_order ?? fallback.display_order),
    };

    if (mode === "draft") {
      const { data: existing } = await supabase
        .from("brand_sections")
        .select("*")
        .eq("section_key", sectionKey)
        .maybeSingle();

      const row = existing
        ? {
            ...existing,
            draft_data: contentPayload,
            updated_at: now,
          }
        : {
            ...fallback,
            draft_data: contentPayload,
            status: "PUBLISHED",
            updated_at: now,
          };

      const { data, error } = await supabase
        .from("brand_sections")
        .upsert(row, { onConflict: "section_key" })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }
      return NextResponse.json({
        success: true,
        mode: "draft",
        section: mapDbRow(data as Record<string, unknown>),
      });
    }

    // Publish mode
    const row = {
      section_key: sectionKey,
      section_number: fallback.section_number,
      ...contentPayload,
      status: "PUBLISHED",
      draft_data: null,
      updated_at: now,
    };

    const { data, error } = await supabase
      .from("brand_sections")
      .upsert(row, { onConflict: "section_key" })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      mode: "publish",
      section: mapDbRow(data as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to save brand section",
      },
      { status: 500 }
    );
  }
}
