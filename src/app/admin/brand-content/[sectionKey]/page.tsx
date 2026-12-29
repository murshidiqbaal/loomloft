"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import {
  DEFAULT_BRAND_SECTIONS,
  invalidateBrandSectionsCache,
  type BrandSectionKey,
  type BrandSectionRecord,
} from "@/lib/brand-content";
import SupabaseImageUploader, {
  type StorageImageEntry,
} from "@/components/admin/SupabaseImageUploader";
import {
  ArrowLeft,
  Save,
  Send,
  Eye,
  Plus,
  Trash2,
  Sparkles,
} from "lucide-react";

export default function EditBrandSectionPage({
  params,
}: {
  params: Promise<{ sectionKey: string }>;
}) {
  const { sectionKey } = use(params);
  const key = sectionKey as BrandSectionKey;
  const fallback = DEFAULT_BRAND_SECTIONS[key] || DEFAULT_BRAND_SECTIONS["section-01"];
  const { showToast } = useStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  const [form, setForm] = useState<BrandSectionRecord>(fallback);
  const [labelsText, setLabelsText] = useState(fallback.collection_labels.join("\n"));
  const [mediaUrls, setMediaUrls] = useState<string[]>(fallback.media_urls);
  const [uploadedEntries, setUploadedEntries] = useState<StorageImageEntry[]>([]);

  const loadSection = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/brand-sections?admin=1", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.sections)) {
        const found = (data.sections as BrandSectionRecord[]).find(
          (s) => s.section_key === key
        );
        if (found) {
          const active = found.draft_data
            ? { ...found, ...found.draft_data }
            : found;
          setForm(active);
          setLabelsText((active.collection_labels || []).join("\n"));
          setMediaUrls(active.media_urls || []);
        }
      }
    } catch {
      showToast("Loaded default section copy", "info");
    } finally {
      setLoading(false);
    }
  }, [key, showToast]);

  useEffect(() => {
    queueMicrotask(() => loadSection());
  }, [loadSection]);

  const handleUploadChange = useCallback((imgs: StorageImageEntry[]) => {
    setUploadedEntries(imgs);
    const urls = imgs
      .map((i) => i.publicUrl)
      .filter((u): u is string => Boolean(u));
    if (urls.length > 0) {
      setMediaUrls((prev) => Array.from(new Set([...prev, ...urls])));
    }
  }, []);

  const handleSave = async (mode: "draft" | "publish") => {
    setSaving(mode);
    try {
      const collectionLabels = labelsText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/brand-sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          section_key: key,
          collection_labels: collectionLabels,
          media_urls: mediaUrls.filter(Boolean),
          mode,
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (mode === "publish") {
          invalidateBrandSectionsCache();
          showToast("Published changes to live LOOMLOFT storefront!", "success");
        } else {
          showToast("Draft saved safely.", "info");
        }
      } else {
        showToast(data.error || "Failed to save section", "error");
      }
    } catch {
      showToast("Network error saving section", "error");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <Link
            href="/admin/brand-content"
            className="inline-flex items-center space-x-1.5 text-xs text-stone-400 hover:text-[#f5b92e] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Sections</span>
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Edit: {form.title}
          </h1>
          <p className="text-xs text-stone-400 font-mono mt-0.5">
            {key} {loading ? "• Loading..." : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-stone-200 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#f5b92e]" />
            <span>{showPreview ? "Hide Preview" : "Preview"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("draft")}
            disabled={Boolean(saving)}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-[#e5a110]/30 text-xs font-serif uppercase tracking-wider text-[#f5b92e] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving === "draft" ? "Saving..." : "Save Draft"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("publish")}
            disabled={Boolean(saving)}
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{saving === "publish" ? "Publishing..." : "Publish Changes"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Editor */}
        <div className={`${showPreview ? "lg:col-span-7" : "lg:col-span-12"} space-y-5`}>
          <div className="p-6 rounded-2xl bg-[#091811] border border-[#e5a110]/20 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Eyebrow Text
                </label>
                <input
                  type="text"
                  value={form.eyebrow}
                  onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Section Title (Internal Label)
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                Main Heading
              </label>
              <input
                type="text"
                value={form.heading}
                onChange={(e) => setForm({ ...form, heading: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white font-serif focus:outline-none focus:border-[#e5a110]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                Supporting Text
              </label>
              <input
                type="text"
                value={form.supporting_text}
                onChange={(e) => setForm({ ...form, supporting_text: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={form.cta_label}
                  onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                  CTA Destination Link
                </label>
                <input
                  type="text"
                  value={form.cta_href}
                  onChange={(e) => setForm({ ...form, cta_href: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#e5a110]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                {key === "section-09"
                  ? "Ticker Phrases (one per line)"
                  : key === "brand-intro"
                    ? "Brand Values (one per line)"
                    : "Collection Labels (one per line)"}
              </label>
              <textarea
                rows={4}
                value={labelsText}
                onChange={(e) => setLabelsText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-mono focus:outline-none focus:border-[#e5a110]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <label className="flex items-center space-x-2 text-xs text-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_visible}
                  onChange={(e) => setForm({ ...form, is_visible: e.target.checked })}
                  className="accent-[#e5a110]"
                />
                <span>Section Visible on Website</span>
              </label>

              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-300 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.display_order}
                  onChange={(e) =>
                    setForm({ ...form, display_order: Number(e.target.value || 1) })
                  }
                  className="w-24 px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Media & Images Editor */}
          <div className="p-6 rounded-2xl bg-[#091811] border border-[#e5a110]/20 space-y-4">
            <h2 className="font-serif text-sm font-bold uppercase tracking-wider text-white">
              Section Images &amp; Media
            </h2>

            <div className="space-y-2">
              {mediaUrls.map((url, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => {
                      const next = [...mediaUrls];
                      next[idx] = e.target.value;
                      setMediaUrls(next);
                    }}
                    className="flex-1 px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-stone-200 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMediaUrls((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 rounded-lg bg-white/5 hover:bg-rose-950/60 text-stone-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setMediaUrls((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1.5 text-xs text-[#f5b92e] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Media URL</span>
              </button>
            </div>

            <SupabaseImageUploader
              folder="general"
              entityId={key}
              initialImages={uploadedEntries
                .filter((i): i is StorageImageEntry & { publicUrl: string } =>
                  Boolean(i.publicUrl)
                )
                .map((i) => ({
                  publicUrl: i.publicUrl,
                  storagePath: i.storagePath,
                  provider: i.provider,
                  altText: i.altText,
                  isPrimary: i.isPrimary,
                }))}
              maxImages={6}
              onChange={handleUploadChange}
            />
          </div>
        </div>

        {/* Live Editorial Preview */}
        {showPreview && (
          <div className="lg:col-span-5">
            <div className="sticky top-24 p-6 rounded-3xl bg-[#102A21] border border-[#C6A15B]/40 text-center space-y-4 shadow-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#183D32] border border-[#C6A15B]/35 text-[10px] font-sans uppercase tracking-[0.25em] text-[#D9BB78]">
                <Sparkles className="w-3 h-3" />
                <span>Live Preview</span>
              </span>

              {form.eyebrow && (
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
                  {form.eyebrow}
                </p>
              )}

              <h2 className="font-serif text-3xl text-[#F8F5EC] leading-tight">
                {form.heading}
              </h2>

              <div className="mx-auto h-px w-14 bg-[#C6A15B]" />

              {form.description && (
                <p className="text-xs leading-relaxed text-[#E8DDC8]">
                  {form.description}
                </p>
              )}

              {form.supporting_text && (
                <p className="text-[11px] italic text-[#D9BB78]/90">
                  {form.supporting_text}
                </p>
              )}

              {labelsText.trim() && (
                <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                  {labelsText
                    .split(/\r?\n/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((lbl, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-full border border-[#C6A15B]/35 bg-[#183D32]/60 text-[10px] text-[#F8F5EC]"
                      >
                        {lbl}
                      </span>
                    ))}
                </div>
              )}

              {form.cta_label && (
                <div className="pt-3">
                  <span className="inline-block px-5 py-2.5 rounded-full border border-[#C6A15B]/60 text-[11px] font-serif uppercase tracking-[0.2em] text-[#D9BB78]">
                    {form.cta_label}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
