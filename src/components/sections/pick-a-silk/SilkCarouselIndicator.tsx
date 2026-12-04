"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface SilkCarouselIndicatorProps {
  activeIndex: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

export default function SilkCarouselIndicator({
  activeIndex,
  total,
  onPrev,
  onNext,
}: SilkCarouselIndicatorProps) {
  if (total <= 0) return null;

  const formattedCurrent = String(activeIndex + 1).padStart(2, "0");
  const formattedTotal = String(total).padStart(2, "0");
  const progressPct = ((activeIndex + 1) / total) * 100;

  return (
    <div className="mt-5 px-6 flex flex-col items-center gap-3">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous silk saree"
          className="w-11 h-11 rounded-full border border-[#C6A15B]/45 text-[#D9BB78] hover:border-[#D9BB78] flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="font-mono text-xs tracking-[0.22em] text-[#F8F5EC]">
          <span className="text-[#D9BB78] font-bold">{formattedCurrent}</span>
          <span className="text-stone-400 mx-1">/</span>
          <span className="text-stone-300">{formattedTotal}</span>
        </span>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next silk saree"
          className="w-11 h-11 rounded-full border border-[#C6A15B]/45 text-[#D9BB78] hover:border-[#D9BB78] flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Restrained Gold Progress Line */}
      <div className="w-40 h-[2px] bg-[#183D32] overflow-hidden rounded-full">
        <div
          className="h-full bg-[#C6A15B] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}
