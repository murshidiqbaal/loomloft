"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { MuseReelItem } from "./types";

interface ReelCaptionProps {
  reel: MuseReelItem;
  isActive: boolean;
}

export default function ReelCaption({ reel, isActive }: ReelCaptionProps) {
  return (
    <div className="relative z-10 flex flex-col justify-end p-5 text-left sm:p-6">
      <div className="flex items-center gap-2">
        <span className="h-px w-4 bg-[#C6A15B]/80" aria-hidden="true" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D9BB78]">
          {reel.collectionName}
        </p>
      </div>

      <h3 className="mt-2 font-serif text-xl leading-snug text-[#F8F5EC] sm:text-2xl">
        {reel.title}
      </h3>

      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#E8DDC8]/85 sm:text-[13px]">
        {reel.caption}
      </p>

      {isActive && (
        <div
          className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#C6A15B]/25 pt-3"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            href={reel.collectionHref}
            className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.18em] text-[#D9BB78] transition-colors hover:text-[#F8F5EC] focus-visible:outline-none focus-visible:underline"
          >
            View Collection
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          {reel.productMatch && (
            <Link
              href={`/products/${reel.productMatch.slug}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#F8F5EC]/85 transition-colors hover:text-[#D9BB78] focus-visible:outline-none focus-visible:underline"
            >
              Explore the Saree
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
