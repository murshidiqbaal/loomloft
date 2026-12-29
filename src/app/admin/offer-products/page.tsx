"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useStore } from "@/context/StoreContext";
import SupabaseImageUploader, {
  type StorageImageEntry,
} from "@/components/admin/SupabaseImageUploader";
import { formatPrice } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import {
  Plus,
  Edit3,
  Trash2,
  X,
  Tag,
  RefreshCw,
  CheckCircle2,
  PauseCircle,
} from "lucide-react";

interface OfferProductItem {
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
}

export default function AdminOfferProductsPage() {
  const { showToast } = useStore();
  const [items, setItems] = useState<OfferProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OfferProductItem | null>(null);
  const [uploadedImages, setUploadedImages] = useState<StorageImageEntry[]>([]);

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    description: "",
    offerPrice: "",
    originalPrice: "",
    badgeText: "LIMITED OFFER",
    ctaLabel: "Explore Offer",
    ctaHref: "/products",
    isActive: true,
  });

  const loadOfferProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/offer-products?all=1", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.offerProducts)) {
        setItems(data.offerProducts);
      }
    } catch {
      showToast("Failed to load offer products", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    queueMicrotask(() => loadOfferProducts());
  }, [loadOfferProducts]);

  const handleImagesChange = useCallback((imgs: StorageImageEntry[]) => {
    setUploadedImages(imgs);
  }, []);

  const openCreate = () => {
    setEditing(null);
    setUploadedImages([]);
    setForm({
      title: "",
      subtitle: "",
      description: "",
      offerPrice: "",
      originalPrice: "",
      badgeText: "LIMITED OFFER",
      ctaLabel: "Explore Offer",
      ctaHref: "/products",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (item: OfferProductItem) => {
    setEditing(item);
    setUploadedImages(
      item.image
        ? [
            {
              localId: `img-${item.id}`,
              previewUrl: item.image,
              progress: 100,
              status: "done",
              storagePath: item.image,
              publicUrl: item.image,
              provider: "supabase",
              altText: item.title,
              isPrimary: true,
            },
          ]
        : []
    );
    setForm({
      title: item.title,
      subtitle: item.subtitle,
      description: item.description,
      offerPrice: String(item.offerPrice || ""),
      originalPrice: item.originalPrice ? String(item.originalPrice) : "",
      badgeText: item.badgeText || "LIMITED OFFER",
      ctaLabel: item.ctaLabel || "Explore Offer",
      ctaHref: item.ctaHref || "/products",
      isActive: item.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast("Please enter an offer product title", "error");
      return;
    }
    const image = uploadedImages[0]?.publicUrl || "";
    if (!image) {
      showToast("Please upload an offer product image", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        image,
        offerPrice: Number(form.offerPrice || 0),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
        badgeText: form.badgeText.trim() || "LIMITED OFFER",
        ctaLabel: form.ctaLabel.trim() || "Explore Offer",
        ctaHref: form.ctaHref.trim() || "/products",
        isActive: form.isActive,
      };

      const res = await fetch("/api/offer-products", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        showToast(
          editing ? "Offer product updated" : "Offer product published",
          "success"
        );
        setModalOpen(false);
        loadOfferProducts();
      } else {
        showToast(data.error || "Failed to save offer product", "error");
      }
    } catch {
      showToast("Network error saving offer product", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: OfferProductItem) => {
    try {
      const res = await fetch("/api/offer-products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setItems((prev) =>
          prev.map((x) => (x.id === item.id ? { ...x, isActive: !item.isActive } : x))
        );
        showToast(
          !item.isActive ? "Offer popup enabled" : "Offer popup paused",
          "info"
        );
      }
    } catch {
      showToast("Failed to update status", "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/offer-products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setItems((prev) => prev.filter((x) => x.id !== id));
        showToast("Offer product deleted", "info");
      } else {
        showToast(data.error || "Failed to delete", "error");
      }
    } catch {
      showToast("Failed to delete offer product", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Offer Products
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Stored in the dedicated <code className="text-[#f5b92e]">loomloft-offer-products</code> bucket. Appears as a welcome popup and quick-access icon on the website.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadOfferProducts}
            disabled={loading}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-serif uppercase tracking-widest text-[#f5b92e] border border-[#e5a110]/30 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={openCreate}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif uppercase tracking-widest font-bold transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Offer Product</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-2xl bg-[#091811] border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#091811] border border-[#e5a110]/25 text-center space-y-3">
          <Tag className="w-8 h-8 text-[#f5b92e] mx-auto opacity-80" />
          <h2 className="font-serif text-lg font-bold text-white">
            No Offer Products Yet
          </h2>
          <p className="text-xs text-stone-400 max-w-md mx-auto">
            Add an offer product to show a special deal popup when visitors first open your website.
          </p>
          <button
            onClick={openCreate}
            className="mt-2 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#e5a110] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Offer Product</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#091811] border border-[#e5a110]/25 overflow-hidden flex flex-col justify-between shadow-xl"
            >
              <div>
                <div className="relative aspect-[4/3] bg-black/40">
                  <Image
                    src={resolveImageUrl(item.image)}
                    alt={item.title}
                    fill
                    className="object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#04160d]/90 border border-[#e5a110]/50 text-[#f5b92e] text-[10px] font-serif uppercase tracking-widest">
                    {item.badgeText}
                  </span>
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-serif uppercase tracking-wider font-semibold ${
                      item.isActive
                        ? "bg-emerald-950/90 text-emerald-300 border border-emerald-500/40"
                        : "bg-stone-900/90 text-stone-400 border border-white/10"
                    }`}
                  >
                    {item.isActive ? "Active" : "Paused"}
                  </span>
                </div>

                <div className="p-4 space-y-1.5">
                  <h3 className="font-serif text-base font-bold text-white line-clamp-1">
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="text-[11px] text-[#f5b92e] line-clamp-1">
                      {item.subtitle}
                    </p>
                  )}
                  <div className="flex items-baseline space-x-2 pt-1">
                    <span className="font-mono text-base font-bold text-white">
                      {formatPrice(item.offerPrice)}
                    </span>
                    {item.originalPrice && item.originalPrice > item.offerPrice && (
                      <span className="font-mono text-xs text-stone-400 line-through">
                        {formatPrice(item.originalPrice)}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-xs text-stone-400 line-clamp-2 pt-1">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleToggleActive(item)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-stone-200 cursor-pointer"
                >
                  {item.isActive ? (
                    <>
                      <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Activate</span>
                    </>
                  )}
                </button>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => openEdit(item)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-[#e5a110]/20 text-stone-300 hover:text-[#f5b92e] cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-rose-950/60 text-stone-300 hover:text-rose-400 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-[#091811] border border-[#e5a110]/35 p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-serif text-lg font-bold uppercase tracking-wider text-white">
                {editing ? "Edit Offer Product" : "Add Offer Product"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1.5">
                  Offer Product Image (Stored in loomloft-offer-products)
                </label>
                <SupabaseImageUploader
                  folder="offer-products"
                  productCategory="offer-products"
                  entityId={editing?.id || "offer"}
                  initialImages={uploadedImages
                    .filter((img): img is StorageImageEntry & { publicUrl: string } => Boolean(img.publicUrl))
                    .map((img) => ({
                      publicUrl: img.publicUrl,
                      storagePath: img.storagePath,
                      provider: img.provider,
                      altText: img.altText,
                      isPrimary: img.isPrimary,
                    }))}
                  maxImages={1}
                  onChange={handleImagesChange}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Festive Kanchipuram Silk Saree"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={form.badgeText}
                    onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                    placeholder="LIMITED OFFER"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Offer Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.offerPrice}
                    onChange={(e) => setForm({ ...form, offerPrice: e.target.value })}
                    placeholder="4999"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Original Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    placeholder="7999"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="Today Only • Handloom Drop"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Destination Link
                  </label>
                  <input
                    type="text"
                    value={form.ctaHref}
                    onChange={(e) => setForm({ ...form, ctaHref: e.target.value })}
                    placeholder="/products"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short description of the offer product..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                />
              </div>

              <label className="flex items-center space-x-2 text-xs text-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-stone-600 accent-[#e5a110]"
                />
                <span>Show active offer popup on website</span>
              </label>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 text-xs text-stone-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Publish Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
