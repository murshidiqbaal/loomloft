"use client";

import React, { useEffect, useState } from "react";
import { formatPrice } from "@/lib/utils";
import { Users, Search, RefreshCw } from "lucide-react";

interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  registered_at: string;
  orders_count: number;
  total_spent: number;
  last_order_at: string;
  status: string;
}

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers");
      const data = await res.json();
      if (data.success && Array.isArray(data.customers)) {
        setCustomers(data.customers);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => loadCustomers());
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#12372a] text-[#f5b92e] border border-[#e5a110]/30 text-[10px] font-serif uppercase tracking-widest font-semibold mb-2">
            <Users className="w-3 h-3 text-[#f5b92e]" />
            <span>Supabase Patron Directory</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white">
            PATRON ACCOUNTS ({customers.length})
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Live customer profiles and order totals fetched from Supabase.
          </p>
        </div>

        <button
          onClick={loadCustomers}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-[#072618] border border-stone-700 text-xs text-stone-200 flex items-center gap-2 cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex items-center justify-between p-4 rounded-2xl bg-[#091811] border border-white/10">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#f5b92e] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patron by name, email, phone..."
            className="w-full pl-10 pr-4 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#e5a110]"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-[#091811] border border-[#e5a110]/20 shadow-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-stone-400">
            Loading customers from Supabase...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-stone-400">
            No customer accounts recorded in Supabase yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#051009] border-b border-white/10 text-[11px] font-serif uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-4 px-5">Customer</th>
                  <th className="py-4 px-5">Phone</th>
                  <th className="py-4 px-5">Orders</th>
                  <th className="py-4 px-5">Total Spent</th>
                  <th className="py-4 px-5">Last Order</th>
                  <th className="py-4 px-5">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-white/5">
                    <td className="py-4 px-5">
                      <span className="font-semibold text-white block">{c.name}</span>
                      <span className="text-[11px] text-stone-400">{c.email}</span>
                    </td>
                    <td className="py-4 px-5 font-mono text-stone-300">{c.phone}</td>
                    <td className="py-4 px-5 font-mono text-[#f5b92e]">{c.orders_count}</td>
                    <td className="py-4 px-5 font-serif font-bold text-white">
                      {formatPrice(c.total_spent)}
                    </td>
                    <td className="py-4 px-5 text-stone-400">{c.last_order_at}</td>
                    <td className="py-4 px-5 text-stone-400">{c.registered_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
