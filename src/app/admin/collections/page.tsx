"use client";

import React, { useState, useCallback } from "react";
import Image from "next/image";
import { useStore } from "@/context/StoreContext";
import { CollectionItem } from "@/data/mockData";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import SupabaseImageUploader, {
  type StorageImageEntry,
} from "@/components/admin/SupabaseImageUploader";
import { Layers, Plus, Trash2, Edit, X } from "lucide-react";

export default function AdminCollectionsPage() {
  const {
    collections,
    addCollection,
    updateCollection,
    deleteCollection,
    showToast,
  } = useStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CollectionItem | null>(null);
  const [uploadedImages, setUploadedImages] = useState<StorageImageEntry[]>([]);

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    description: "",
    tag: "Signature",
    itemCount: 0,
  });

  const handleImagesChange = useCallback((imgs: StorageImageEntry[]) => {
    setUploadedImages(imgs);
  }, []);

  const openCreateModal = () => {
    setEditing(null);
    setUploadedImages([]);
    setForm({
      title: "",
      subtitle: "",
      description: "",
      tag: "Signature",
      itemCount: 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (col: CollectionItem) => {
    setEditing(col);
    setUploadedImages(
      col.image
        ? [
            {
              localId: `col-img-${col.id}`,
              previewUrl: col.image,
              publicUrl: col.image,
              progress: 100,
              status: "done",
              altText: col.title,
              isPrimary: true,
            },
          ]
        : []
    );
    setForm({
      title: col.title,
      subtitle: col.subtitle,
      description: col.description,
      tag: col.tag,
      itemCount: col.itemCount,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast("Collection title is required", "error");
      return;
    }

    const doneImg = uploadedImages.find((i) => i.status === "done" && i.publicUrl);
    const imageUrl = doneImg?.publicUrl || "/images/collections/bridal-heritage.jpg";
    const slug = form.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (editing) {
      updateCollection(editing.id, {
        title: form.title.trim(),
        slug,
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        tag: form.tag.trim() || "Signature",
        itemCount: Number(form.itemCount || 0),
        image: imageUrl,
      });
    } else {
      addCollection({
        title: form.title.trim(),
        slug,
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        tag: form.tag.trim() || "Signature",
        itemCount: Number(form.itemCount || 0),
        image: imageUrl,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-stone-800 gap-4">
        <div>
          <span className="text-[10px] font-serif uppercase tracking-[0.25em] text-[#f5b92e] font-semibold">
            Weaver Archives · Supabase Synced
          </span>
          <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-white mt-1">
            COLLECTION EDITIONS ({collections.length})
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-0.5">
            Create, edit, and delete collections stored directly in Supabase.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-5 py-3 bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center space-x-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Collection</span>
        </button>
      </div>

      {collections.length === 0 ? (
        <div className="bg-[#072618] border border-stone-800 rounded-3xl p-12 text-center space-y-3">
          <Layers className="w-8 h-8 text-[#f5b92e] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-white">
            No Collections Created Yet
          </h3>
          <p className="text-xs text-stone-400 max-w-md mx-auto">
            Click &ldquo;New Collection&rdquo; to create your first handloom collection in Supabase.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {collections.map((col) => (
            <div
              key={col.id}
              className="bg-[#072618] border border-stone-800 hover:border-[#e5a110]/50 rounded-3xl p-5 flex flex-col justify-between shadow-xl transition-all"
            >
              <div>
                <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden mb-4 bg-stone-900 border border-stone-800">
                  <Image
                    src={resolveImageUrl(col.image)}
                    alt={col.title}
                    fill
                    className="object-cover"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 bg-[#04160d]/90 text-[#f5b92e] text-[9px] font-serif uppercase tracking-widest rounded-md border border-[#e5a110]/40">
                    {col.tag}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-400 font-serif mb-1">
                  <span>Slug: /{col.slug}</span>
                  <span className="text-[#f5b92e] font-semibold">
                    {col.itemCount} Garments
                  </span>
                </div>
                <h3 className="font-serif text-xl font-bold text-white mt-1">
                  {col.title}
                </h3>
                <p className="text-xs text-stone-300 font-sans mt-1.5 leading-relaxed line-clamp-2">
                  {col.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-stone-800 flex items-center justify-between">
                <span className="text-[11px] font-serif uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Live on Storefront</span>
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => openEditModal(col)}
                    className="p-2 rounded-lg bg-[#04160d] text-stone-300 hover:text-[#f5b92e] border border-stone-800 cursor-pointer"
                    title="Edit collection"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteCollection(col.id)}
                    className="p-2 rounded-lg bg-[#04160d] text-rose-400 hover:text-rose-300 border border-stone-800 cursor-pointer"
                    title="Delete collection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Collection Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-[#072618] border border-[#e5a110]/35 rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h2 className="font-serif text-xl font-bold text-white">
                {editing ? "Edit Collection" : "Create New Collection"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <SupabaseImageUploader
                key={editing?.id || "new-collection"}
                initialImages={
                  editing?.image
                    ? [{ publicUrl: editing.image, altText: editing.title, isPrimary: true }]
                    : []
                }
                folder="collections"
                entityId={editing?.id}
                maxImages={1}
                label="Collection Cover Image"
                onChange={handleImagesChange}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Collection Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Bridal Heritage"
                    className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="e.g. Royal Kanchipuram Guild"
                    className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    value={form.tag}
                    onChange={(e) => setForm({ ...form, tag: e.target.value })}
                    placeholder="Signature / Heritage"
                    className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                    Garment Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.itemCount}
                    onChange={(e) => setForm({ ...form, itemCount: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the weave heritage and craftsmanship..."
                  className="w-full px-3.5 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-700 text-xs text-stone-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  {editing ? "Update Collection" : "Save Collection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
