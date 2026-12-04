import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, profile, address } = body;

    if (!isSupabaseStorageConfigured()) {
      return NextResponse.json({ success: true, persisted: false });
    }

    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();

    if (action === "upsert_profile" && profile?.email) {
      const { data, error } = await supabase
        .from("customer_profiles")
        .upsert(
          {
            email: profile.email.trim().toLowerCase(),
            full_name: profile.fullName.trim(),
            phone: profile.phone.trim(),
            updated_at: now,
          },
          { onConflict: "email" }
        )
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ success: true, persisted: false, warning: error.message });
      }
      return NextResponse.json({ success: true, persisted: true, profile: data });
    }

    if (action === "add_address" && profile?.email && address) {
      const { data: prof } = await supabase
        .from("customer_profiles")
        .upsert(
          {
            email: profile.email.trim().toLowerCase(),
            full_name: (profile.fullName || address.fullName || "").trim(),
            phone: (profile.phone || address.phone || "").trim(),
            updated_at: now,
          },
          { onConflict: "email" }
        )
        .select("id")
        .single();

      if (!prof?.id) {
        return NextResponse.json({ success: true, persisted: false });
      }

      if (address.isDefault) {
        await supabase
          .from("customer_addresses")
          .update({ is_default: false })
          .eq("customer_id", prof.id);
      }

      const { data, error } = await supabase
        .from("customer_addresses")
        .insert({
          customer_id: prof.id,
          full_name: address.fullName,
          phone: address.phone,
          address_line_1: address.addressLine1,
          address_line_2: address.addressLine2 || "",
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          country: address.country || "India",
          address_type: address.addressType || "HOME",
          is_default: Boolean(address.isDefault),
          created_at: now,
          updated_at: now,
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ success: true, persisted: false, warning: error.message });
      }
      return NextResponse.json({ success: true, persisted: true, address: data });
    }

    return NextResponse.json({ success: true, persisted: false });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Account sync failed",
      },
      { status: 500 }
    );
  }
}
