import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/admin";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";

export async function GET() {
  try {
    const session = await verifyAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!isSupabaseStorageConfigured()) {
      return NextResponse.json({ success: true, customers: [] });
    }

    const supabase = getSupabaseAdminClient();
    const [profilesRes, ordersRes] = await Promise.all([
      supabase
        .from("customer_profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("customer_orders")
        .select("customer_email, total, created_at"),
    ]);

    if (profilesRes.error) {
      return NextResponse.json({
        success: true,
        customers: [],
        tablesReady: false,
      });
    }

    const orders = ordersRes.data ?? [];
    const customers = (profilesRes.data ?? []).map((p) => {
      const custOrders = orders.filter(
        (o) => o.customer_email?.toLowerCase() === p.email?.toLowerCase()
      );
      const totalSpent = custOrders.reduce(
        (sum, o) => sum + Number(o.total || 0),
        0
      );
      const lastOrderAt =
        custOrders.length > 0
          ? custOrders.sort((a, b) =>
              b.created_at.localeCompare(a.created_at)
            )[0].created_at.split("T")[0]
          : "—";

      return {
        id: p.id,
        name: p.full_name,
        email: p.email,
        phone: p.phone,
        registered_at: p.created_at ? p.created_at.split("T")[0] : "—",
        orders_count: custOrders.length,
        total_spent: totalSpent,
        last_order_at: lastOrderAt,
        status: "ACTIVE",
      };
    });

    return NextResponse.json({ success: true, customers, tablesReady: true });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to load customers",
      },
      { status: 500 }
    );
  }
}
