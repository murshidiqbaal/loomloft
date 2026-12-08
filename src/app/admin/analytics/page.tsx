"use client";

import React, { useEffect, useState } from "react";
import { formatPrice } from "@/lib/utils";
import { BarChart3, RefreshCw } from "lucide-react";

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    aov: 0,
    deliveredCount: 0,
    totalProducts: 0,
    totalCollections: 0,
    categoryBreakdown: [] as { category: string; count: number; revenue: number }[],
  });

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes, collectionsRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/catalog/products"),
        fetch("/api/catalog/collections"),
      ]);
      const [oData, pData, cData] = await Promise.all([
        ordersRes.json(),
        productsRes.json(),
        collectionsRes.json(),
      ]);

      const orders = oData.success && oData.orders ? oData.orders : [];
      const products = pData.success && pData.products ? pData.products : [];
      const collections = cData.success && cData.collections ? cData.collections : [];

      const activeOrders = orders.filter(
        (o: { status?: string; total?: number }) => !["CANCELLED", "REFUNDED"].includes(o.status ?? "")
      );
      const totalRevenue = activeOrders.reduce(
        (sum: number, o: { total?: number }) => sum + Number(o.total || 0),
        0
      );
      const aov = activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;
      const deliveredCount = orders.filter((o: { status?: string }) => o.status === "DELIVERED").length;

      const byCat: Record<string, { count: number; revenue: number }> = {};
      for (const p of products) {
        const cat = p.category || "Other";
        if (!byCat[cat]) byCat[cat] = { count: 0, revenue: 0 };
        byCat[cat].count += 1;
        byCat[cat].revenue += Number(p.price || 0);
      }

      setStats({
        totalOrders: orders.length,
        totalRevenue,
        aov,
        deliveredCount,
        totalProducts: products.length,
        totalCollections: collections.length,
        categoryBreakdown: Object.entries(byCat).map(([category, v]) => ({
          category,
          count: v.count,
          revenue: v.revenue,
        })),
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => loadAnalytics());
  }, []);

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#12372a] text-[#f5b92e] border border-[#e5a110]/30 text-[10px] font-serif uppercase tracking-widest font-semibold mb-2">
            <BarChart3 className="w-3 h-3 text-[#f5b92e]" />
            <span>Live Supabase Telemetry</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white">
            COMMERCE ANALYTICS
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Real-time averages and catalogue distribution computed from Supabase records.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-[#072618] border border-stone-700 text-xs text-stone-200 flex items-center gap-2 cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#091811] border border-white/10 shadow-lg">
          <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
            Average Order Value (AOV)
          </span>
          <h2 className="text-2xl font-serif font-bold text-white mt-1">
            {formatPrice(stats.aov)}
          </h2>
          <span className="text-[10px] text-stone-400">
            Across {stats.totalOrders} total orders
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[#091811] border border-white/10 shadow-lg">
          <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
            Total Gross Revenue
          </span>
          <h2 className="text-2xl font-serif font-bold text-[#f5b92e] mt-1">
            {formatPrice(stats.totalRevenue)}
          </h2>
          <span className="text-[10px] text-stone-400">
            {stats.deliveredCount} delivered orders
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[#091811] border border-white/10 shadow-lg">
          <span className="text-[11px] font-serif uppercase tracking-wider text-stone-400">
            Live Catalogue Footprint
          </span>
          <h2 className="text-2xl font-serif font-bold text-white mt-1">
            {stats.totalProducts} Products
          </h2>
          <span className="text-[10px] text-stone-400">
            Across {stats.totalCollections} collections
          </span>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-[#091811] border border-[#e5a110]/20 space-y-4 shadow-xl">
        <h2 className="font-serif text-sm font-bold uppercase tracking-wider text-white">
          Catalogue Distribution by Category
        </h2>

        {stats.categoryBreakdown.length === 0 ? (
          <p className="text-xs text-stone-400 py-4">
            No products in Supabase yet to compute category analytics.
          </p>
        ) : (
          <div className="divide-y divide-white/5 text-xs">
            {stats.categoryBreakdown.map((ch) => (
              <div key={ch.category} className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-medium text-white block">{ch.category}</span>
                  <span className="text-[10px] text-stone-400">
                    {ch.count} listed products
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-serif font-bold text-[#f5b92e] block">
                    {formatPrice(ch.revenue)}
                  </span>
                  <span className="text-[10px] text-stone-400">Combined SKU value</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
