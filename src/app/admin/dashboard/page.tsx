"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { OrderRecord, OrderStatus } from "@/types/ecommerce";
import {
  ShoppingBag,
  TrendingUp,
  Package,
  Users,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Layers,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";

interface LowStockItem {
  id: string;
  name: string;
  sku: string;
  stock: number;
}

interface DashboardMetrics {
  total_orders: number;
  pending_orders: number;
  total_customers: number;
  total_products: number;
  low_stock_items: LowStockItem[];
  total_revenue: number;
  recent_orders: OrderRecord[];
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes, customersRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/catalog/products"),
        fetch("/api/admin/customers"),
      ]);
      const [data, prodData, custData] = await Promise.all([
        ordersRes.json(),
        productsRes.json(),
        customersRes.json(),
      ]);

      const orders: OrderRecord[] = data.success && data.orders ? data.orders : [];
      const productsList: LowStockItem[] =
        prodData.success && Array.isArray(prodData.products) ? prodData.products : [];
      const customersList =
        custData.success && Array.isArray(custData.customers) ? custData.customers : [];

      const totalRev = orders
        .filter((o) => !["CANCELLED", "REFUNDED"].includes(o.status))
        .reduce((sum, o) => sum + o.total, 0);

      const lowStockItems = productsList
        .filter((p) => Number(p.stock ?? 0) <= 3)
        .slice(0, 5);

      setMetrics({
        total_orders: orders.length,
        pending_orders: orders.filter((o) => o.status === "PENDING").length,
        total_customers: customersList.length,
        total_products: productsList.length,
        low_stock_items: lowStockItems,
        total_revenue: totalRev,
        recent_orders: orders.slice(0, 5),
      });
    } catch (err) {
      console.error("Failed to load dashboard metrics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => fetchMetrics());
  }, []);

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "bg-amber-950/70 text-amber-300 border-amber-600/40";
      case "CONFIRMED":
        return "bg-blue-950/70 text-blue-300 border-blue-600/40";
      case "PROCESSING":
      case "PACKED":
        return "bg-purple-950/70 text-purple-300 border-purple-600/40";
      case "SHIPPED":
      case "IN_TRANSIT":
      case "OUT_FOR_DELIVERY":
      case "DELIVERED":
        return "bg-emerald-950/70 text-emerald-300 border-emerald-500/50";
      case "CANCELLED":
      case "REFUNDED":
        return "bg-rose-950/70 text-rose-300 border-rose-600/40";
      default:
        return "bg-stone-800 text-stone-300 border-stone-600/40";
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Store Overview
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Manage your products, collections, and customer orders in one place.
          </p>
        </div>

        <button
          onClick={fetchMetrics}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-serif uppercase tracking-widest text-[#f5b92e] border border-[#e5a110]/30 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4 Simple Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#091811] border border-[#e5a110]/30 shadow-xl">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
              Total Sales
            </span>
            <div className="p-2 rounded-xl bg-[#e5a110]/15 text-[#f5b92e]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-2">
            {formatPrice(metrics?.total_revenue || 0)}
          </h2>
        </div>

        <div className="p-5 rounded-2xl bg-[#091811] border border-[#e5a110]/30 shadow-xl">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
              Orders
            </span>
            <div className="p-2 rounded-xl bg-[#12372a] text-[#f5b92e]">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-2">
            {metrics?.total_orders || 0}
          </h2>
          {Boolean(metrics?.pending_orders) && (
            <span className="text-[11px] text-amber-300 mt-1 block">
              {metrics?.pending_orders} pending
            </span>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[#091811] border border-[#e5a110]/30 shadow-xl">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
              Products
            </span>
            <div className="p-2 rounded-xl bg-emerald-950 text-emerald-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-2">
            {metrics?.total_products || 0}
          </h2>
        </div>

        <div className="p-5 rounded-2xl bg-[#091811] border border-[#e5a110]/30 shadow-xl">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
              Customers
            </span>
            <div className="p-2 rounded-xl bg-blue-950 text-blue-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-2">
            {metrics?.total_customers || 0}
          </h2>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/admin/products"
          className="p-4 rounded-2xl bg-[#091811] hover:bg-[#0e241a] border border-[#e5a110]/25 transition-all block group"
        >
          <Package className="w-5 h-5 text-[#f5b92e] mb-2 group-hover:scale-110 transition-transform" />
          <span className="font-serif text-sm font-bold text-white block">
            Manage Products
          </span>
          <span className="text-[11px] text-stone-400">Add or edit sarees &amp; items</span>
        </Link>

        <Link
          href="/admin/collections"
          className="p-4 rounded-2xl bg-[#091811] hover:bg-[#0e241a] border border-[#e5a110]/25 transition-all block group"
        >
          <Layers className="w-5 h-5 text-[#f5b92e] mb-2 group-hover:scale-110 transition-transform" />
          <span className="font-serif text-sm font-bold text-white block">
            Collections
          </span>
          <span className="text-[11px] text-stone-400">Organize weave groups</span>
        </Link>

        <Link
          href="/admin/orders"
          className="p-4 rounded-2xl bg-[#091811] hover:bg-[#0e241a] border border-[#e5a110]/25 transition-all block group"
        >
          <ShoppingBag className="w-5 h-5 text-[#f5b92e] mb-2 group-hover:scale-110 transition-transform" />
          <span className="font-serif text-sm font-bold text-white block">
            Orders
          </span>
          <span className="text-[11px] text-stone-400">View &amp; update deliveries</span>
        </Link>

        <Link
          href="/"
          target="_blank"
          className="p-4 rounded-2xl bg-[#091811] hover:bg-[#0e241a] border border-[#e5a110]/25 transition-all block group"
        >
          <ExternalLink className="w-5 h-5 text-[#f5b92e] mb-2 group-hover:scale-110 transition-transform" />
          <span className="font-serif text-sm font-bold text-white block">
            View Website
          </span>
          <span className="text-[11px] text-stone-400">See your live store</span>
        </Link>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl bg-[#091811] border border-[#e5a110]/20 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold uppercase tracking-wider text-white">
            Recent Orders
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-serif uppercase tracking-wider text-[#f5b92e] hover:text-white flex items-center space-x-1.5 transition-colors font-semibold"
          >
            <span>All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {metrics?.recent_orders && metrics.recent_orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] font-serif uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {metrics.recent_orders.map((ord: OrderRecord) => (
                  <tr key={ord.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#f5b92e]">
                      {ord.order_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-white block">{ord.customer_name}</span>
                      <span className="text-[10px] text-stone-400 block truncate max-w-[160px]">
                        {ord.customer_email}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-stone-300">
                      {new Date(ord.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      {formatPrice(ord.total)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-serif uppercase tracking-wider font-semibold border ${getStatusBadge(
                          ord.status
                        )}`}
                      >
                        {ord.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-[#e5a110]/15 hover:bg-[#e5a110] text-[#f5b92e] hover:text-[#04160d] font-semibold text-[11px] transition-all"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-stone-400 py-4">
            No orders yet. Customer orders will appear here once placed.
          </p>
        )}
      </div>

      {/* Live Low Stock Alert (Real Products Only) */}
      <div className="p-6 rounded-2xl bg-[#091811] border border-[#e5a110]/20 space-y-3">
        <div className="flex items-center space-x-2 text-[#f5b92e]">
          {metrics?.low_stock_items && metrics.low_stock_items.length > 0 ? (
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-white">
            Stock Alerts
          </h3>
        </div>

        {metrics?.low_stock_items && metrics.low_stock_items.length > 0 ? (
          <div className="space-y-2">
            {metrics.low_stock_items.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-black/30 border border-white/5 flex items-center justify-between"
              >
                <div>
                  <span className="font-medium text-xs text-white block">{item.name}</span>
                  <span className="text-[10px] text-stone-400 font-mono">SKU: {item.sku}</span>
                </div>
                <span className="text-xs font-bold text-amber-400">
                  {item.stock} left in stock
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-stone-400">
            All products currently have healthy stock levels.
          </p>
        )}
      </div>
    </div>
  );
}
