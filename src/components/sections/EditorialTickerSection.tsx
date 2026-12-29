"use client";

import React from "react";
import { useBrandSection } from "@/lib/brand-content";

export default function EditorialTickerSection() {
  const brand = useBrandSection("section-09");

  if (!brand.is_visible) return null;

  const phrases =
    brand.collection_labels.length > 0
      ? brand.collection_labels
      : [
          "WOVEN WITH HERITAGE",
          "ROOTED IN TRADITION",
          "MADE FOR EVERY MOMENT",
          "THE BEAUTY OF HANDLOOM",
          "ELEGANCE THAT ENDURES",
          "EVERY THREAD TELLS A STORY",
        ];

  const loop = [...phrases, ...phrases];

  return (
    <div
      aria-label="LOOMLOFT Editorial Ticker"
      className="relative w-full overflow-hidden border-y border-[#C6A15B]/25 bg-[#102A21]/85 py-3.5 select-none"
    >
      <div className="flex w-max animate-[marquee_36s_linear_infinite] motion-reduce:animate-none">
        {loop.map((phrase, idx) => (
          <div
            key={`${phrase}-${idx}`}
            className="flex items-center gap-6 px-6 whitespace-nowrap"
          >
            <span className="font-serif text-[11px] sm:text-xs uppercase tracking-[0.28em] text-[#D9BB78]">
              {phrase}
            </span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#C6A15B]" />
          </div>
        ))}
      </div>
    </div>
  );
}
