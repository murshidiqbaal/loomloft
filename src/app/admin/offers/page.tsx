"use client";

import React, { useEffect, useState } from "react";
import { Percent, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface OfferRecord {
  id: string;
  name: string;
  badge_text: string;
  type: "PERCENTAGE" | "FIXED";
  discount_value: number;
  start_at: string;
  end_at: string;
  status: "ACTIVE" | "PAUSED" | "SCHEDULED";
  scope: string;
}

export default function AdminOffersPage() {
  const { showToast } = useStore();
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    badge_text: "",
    type: "PERCENTAGE" as "PERCENTAGE" | "FIXED",
    discount_value: 10,
    start_at: "",
    end_at: "",
    scope: "All Handloom Weaves",
  });

  const loadOffers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/offers");
      const data = await res.json();
      if (data.success && Array.isArray(data.offers)) {
        setOffers(data.offers);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => loadOffers());
  }, []);

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const res = await fetch("/api/admin/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, status: "ACTIVE" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create offer");
      }
      showToast("Offer created in Supabase", "success");
      setModalOpen(false);
      loadOffers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save offer", "error");
    }
  };

  const toggleOfferStatus = async (off: OfferRecord) => {
    const nextStatus = off.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    try {
      const res = await fetch("/api/admin/offers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: off.id, status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setOffers((prev) =>
          prev.map((o) => (o.id === off.id ? { ...o, status: nextStatus } : o))
        );
        showToast("Offer status updated", "info");
      }
    } catch {
      showToast("Failed to update offer", "error");
    }
  };

  const deleteOffer = async (id: string) => {
    try {
      const res = await fetch("/api/admin/offers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        setOffers((prev) => prev.filter((o) => o.id !== id));
        showToast("Offer deleted", "info");
      }
    } catch {
      showToast("Failed to delete offer", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#12372a] text-[#f5b92e] border border-[#e5a110]/30 text-[10px] font-serif uppercase tracking-widest font-semibold mb-2">
            <Percent className="w-3 h-3 text-[#f5b92e]" />
            <span>Supabase Offers &amp; Privileges</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white">
            OFFERS &amp; DISCOUNTS ({offers.length})
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Create and manage live promotional offers stored in Supabase.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-5 py-2.5 bg-gradient-to-r from-[#e5a110] to-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center space-x-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Offer</span>
        </button>
      </div>

      <div className="rounded-2xl bg-[#091811] border border-[#e5a110]/20 shadow-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-stone-400">
            Loading offers from Supabase...
          </div>
        ) : offers.length === 0 ? (
          <div className="p-10 text-center text-xs text-stone-400">
            No offers created in Supabase yet. Click &ldquo;Create New Offer&rdquo; to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#051009] border-b border-white/10 text-[11px] font-serif uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-4 px-5">Offer Name &amp; Badge</th>
                  <th className="py-4 px-5">Discount</th>
                  <th className="py-4 px-5">Scope</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {offers.map((off) => (
                  <tr key={off.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-5">
                      <span className="font-semibold text-white block">{off.name}</span>
                      {off.badge_text && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#e5a110]/15 text-[#f5b92e] border border-[#e5a110]/30 font-bold">
                          {off.badge_text}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 font-mono text-white">
                      {off.type === "PERCENTAGE"
                        ? `${off.discount_value}%`
                        : `₹${off.discount_value}`}
                    </td>
                    <td className="py-4 px-5 text-stone-300">{off.scope}</td>
                    <td className="py-4 px-5">
                      <button
                        onClick={() => toggleOfferStatus(off)}
                        className={`px-2.5 py-1 rounded text-[10px] font-mono uppercase cursor-pointer ${
                          off.status === "ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-stone-700 text-stone-300"
                        }`}
                      >
                        {off.status}
                      </button>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => deleteOffer(off.id)}
                        className="p-1.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#072618] border border-[#e5a110]/35 rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h2 className="font-serif text-lg font-bold text-white">Create New Offer</h2>
              <button onClick={() => setModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateOffer} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Offer Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
              />
              <input
                type="text"
                placeholder="Badge Text (e.g. 15% OFF)"
                value={form.badge_text}
                onChange={(e) => setForm({ ...form, badge_text: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value as "PERCENTAGE" | "FIXED" })
                  }
                  className="px-3 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed (₹)</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={form.discount_value}
                  onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })}
                  className="px-3 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white font-mono"
                />
              </div>
              <input
                type="text"
                placeholder="Scope (e.g. All Sarees)"
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-700 text-xs text-stone-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#e5a110] text-[#04160d] text-xs font-serif font-bold uppercase rounded-xl cursor-pointer"
                >
                  Save Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
