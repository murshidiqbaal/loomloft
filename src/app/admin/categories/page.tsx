"use client";

import React, { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { Grid, Plus, Edit, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import SupabaseImageUploader, {
  type StorageImageEntry,
} from "@/components/admin/SupabaseImageUploader";

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  status: "ACTIVE" | "DRAFT";
  product_count: number;
}

export default function AdminCategoriesPage() {
  const { showToast } = useStore();
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [uploadedImages, setUploadedImages] = useState<StorageImageEntry[]>([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    status: "ACTIVE" as "ACTIVE" | "DRAFT",
  });

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/catalog/categories");
      const data = await res.json();
      if (data.success && Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => loadCategories());
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setUploadedImages([]);
    setForm({ name: "", description: "", status: "ACTIVE" });
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRecord) => {
    setEditing(cat);
    setUploadedImages(
      cat.image
        ? [
            {
              localId: `cat-${cat.id}`,
              previewUrl: cat.image,
              publicUrl: cat.image,
              progress: 100,
              status: "done",
              altText: cat.name,
              isPrimary: true,
            },
          ]
        : []
    );
    setForm({
      name: cat.name,
      description: cat.description,
      status: cat.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const doneImg = uploadedImages.find((i) => i.status === "done" && i.publicUrl);
    const image = doneImg?.publicUrl || "/images/collections/kanchipuram-classics.jpg";
    const slug = form.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const method = editing ? "PUT" : "POST";
    const payload = editing
      ? { id: editing.id, slug, ...form, image }
      : { slug, ...form, image, product_count: 0 };

    try {
      const res = await fetch("/api/catalog/categories", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save category");
      }
      showToast(editing ? "Category updated" : "Category created", "success");
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch("/api/catalog/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        setCategories((prev) => prev.filter((c) => c.id !== id));
        showToast("Category deleted", "info");
      }
    } catch {
      showToast("Failed to delete category", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#12372a] text-[#f5b92e] border border-[#e5a110]/30 text-[10px] font-serif uppercase tracking-widest font-semibold mb-2">
            <Grid className="w-3 h-3 text-[#f5b92e]" />
            <span>Taxonomy · Supabase Synced</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white">
            WEAVE CATEGORIES ({categories.length})
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Create, edit, and manage catalog categories in Supabase.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="px-5 py-2.5 bg-gradient-to-r from-[#e5a110] to-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center space-x-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Category</span>
        </button>
      </div>

      {loading ? (
        <div className="text-xs text-stone-400 py-10 text-center">
          Loading categories from Supabase...
        </div>
      ) : categories.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#091811] border border-[#e5a110]/20 text-center space-y-2">
          <p className="font-serif text-base font-bold text-white">
            No Categories Yet
          </p>
          <p className="text-xs text-stone-400">
            Click &ldquo;New Category&rdquo; to add your first category to Supabase.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-5 rounded-2xl bg-[#091811] border border-[#e5a110]/20 hover:border-[#f5b92e]/50 transition-all shadow-xl space-y-4 group"
            >
              <div className="relative aspect-video rounded-xl overflow-hidden bg-black/40 border border-white/10">
                <Image
                  src={resolveImageUrl(cat.image)}
                  alt={cat.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-stone-400 mb-1">
                  <span className="font-mono text-[#f5b92e]">
                    {cat.product_count} Weaves
                  </span>
                  <span className="text-emerald-400 uppercase font-semibold">
                    {cat.status}
                  </span>
                </div>
                <h3 className="font-serif text-base font-bold text-white group-hover:text-[#f5b92e] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-stone-400 mt-1 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-800 flex justify-end gap-2">
                <button
                  onClick={() => openEdit(cat)}
                  className="p-1.5 rounded-lg bg-[#04160d] text-stone-300 hover:text-[#f5b92e] border border-stone-800 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(cat.id)}
                  className="p-1.5 rounded-lg bg-[#04160d] text-rose-400 hover:text-rose-300 border border-stone-800 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#072618] border border-[#e5a110]/35 rounded-3xl p-6 max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h2 className="font-serif text-xl font-bold text-white">
                {editing ? "Edit Category" : "New Category"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <SupabaseImageUploader
                key={editing?.id || "new-category"}
                initialImages={
                  editing?.image
                    ? [{ publicUrl: editing.image, altText: editing.name, isPrimary: true }]
                    : []
                }
                folder="categories"
                entityId={editing?.id}
                maxImages={1}
                label="Category Banner Image"
                onChange={setUploadedImages}
              />

              <div>
                <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-700 text-xs text-stone-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#e5a110] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
