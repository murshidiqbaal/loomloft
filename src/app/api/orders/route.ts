import { createOrder, listOrders } from "@/lib/db/orders";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const sortBy =
      (searchParams.get("sortBy") as "newest" | "oldest" | "highest" | "lowest" | null) ||
      "newest";

    const orders = await listOrders({ search, status, startDate, endDate, sortBy });
    return NextResponse.json({ success: true, orders, total: orders.length });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch orders";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const order = await createOrder(body);
    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create order";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
