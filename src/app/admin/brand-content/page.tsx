"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import {
  DEFAULT_BRAND_SECTIONS,
  type BrandSectionRecord,
} from "@/lib/brand-content";
import {
  Edit3,
  RefreshCw,
  Sliders,
  CheckCircle2,
  Clock,
} from "lucide-react";

export default function AdminBrandContentPage() {
  const { showToast } = useStore();
  const [sections, setSections] = useState<BrandSectionRecord[]>(() =>
    Object.values(DEFAULT_BRAND_SECTIONS).sort((a, b) => a.display_order - b.display_order)
  );
  const [loading, setLoading] = useState(true);

  const loadSections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/brand-sections?admin=1", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.sections)) {
        setSections(data.sections);
      }
    } catch {
      showToast("Failed to load brand sections", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    queueMicrotask(() => loadSections());
  }, [loadSections]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5a110]/20">
        <div>
          <div className="inline-flex items-center space-x-2 text-[#f5b92e] text-[10px] font-serif uppercase tracking-[0.25em] mb-1">
            <Sliders className="w-3.5 h-3.5" />
            <span>Central Brand Content System</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Brand Content Management
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Edit headings, descriptions, CTAs, collection labels, and visibility for all 9 website sections without changing code.
          </p>
        </div>

        <button
          onClick={loadSections}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-serif uppercase tracking-widest text-[#f5b92e] border border-[#e5a110]/30 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="space-y-3">
        {sections.map((sec) => {
          const hasDraft = Boolean(sec.draft_data);
          return (
            <div
              key={sec.section_key}
              className="p-5 rounded-2xl bg-[#091811] border border-[#e5a110]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#e5a110]/45 transition-all"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#12372a] border border-[#e5a110]/35 text-[10px] font-mono text-[#f5b92e]">
                    {sec.section_key === "brand-intro"
                      ? "BRAND INTRO"
                      : `SECTION ${String(sec.section_number).padStart(2, "0")}`}
                  </span>
                  <span className="text-xs font-serif font-semibold uppercase tracking-wider text-stone-300">
                    {sec.title}
                  </span>
                  {hasDraft ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/70 border border-amber-500/40 text-[10px] text-amber-300">
                      <Clock className="w-3 h-3" />
                      <span>Draft Saved</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-[10px] text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Published</span>
                    </span>
                  )}
                </div>

                <h2 className="font-serif text-lg font-bold text-white truncate">
                  {sec.heading || sec.title}
                </h2>
                {sec.description && (
                  <p className="text-xs text-stone-400 line-clamp-1 max-w-2xl">
                    {sec.description}
                  </p>
                )}
                {sec.updated_at && (
                  <p className="text-[10px] text-stone-500 font-mono">
                    Last updated: {new Date(sec.updated_at).toLocaleString("en-IN")}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href={`/admin/brand-content/${sec.section_key}`}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
