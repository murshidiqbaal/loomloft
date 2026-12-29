"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useBrandSection } from "@/lib/brand-content";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { ArrowRight } from "lucide-react";

export default function BridalCollectionSection() {
  const brand = useBrandSection("section-08");

  if (!brand.is_visible) return null;

  const bannerImg =
    brand.media_urls[0] || "/images/collections/bridal-heritage.jpg";

  return (
    <section
      aria-labelledby="bridal-collection-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#F8F5EC] py-14 sm:py-20 border-t border-[#C6A15B]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden border border-[#C6A15B]/35 bg-[#102A21] grid grid-cols-1 lg:grid-cols-12 items-center shadow-2xl">
          <div className="lg:col-span-6 relative aspect-[4/3] lg:aspect-auto lg:h-full min-h-[280px]">
            <Image
              src={resolveImageUrl(bannerImg)}
              alt={brand.heading}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#102A21]/90 hidden lg:block" />
          </div>

          <div className="lg:col-span-6 p-8 sm:p-12 space-y-4">
            <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
              {brand.eyebrow}
            </p>
            <h2
              id="bridal-collection-heading"
              className="font-serif text-3xl sm:text-4xl font-semibold tracking-[0.02em] text-[#F8F5EC] leading-[1.12]"
            >
              {brand.heading}
            </h2>
            <div className="h-px w-14 bg-[#C6A15B]" />
            <p className="font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed">
              {brand.description}
            </p>
            {brand.supporting_text && (
              <p className="font-sans text-xs italic text-[#D9BB78]/90">
                {brand.supporting_text}
              </p>
            )}
            {brand.cta_label && (
              <div className="pt-2">
                <Link
                  href={brand.cta_href || "/collections/bridal-heritage"}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#C6A15B] to-[#D9BB78] text-[#102A21] text-[11px] font-serif font-bold uppercase tracking-[0.2em] hover:brightness-105 transition-all"
                >
                  <span>{brand.cta_label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
