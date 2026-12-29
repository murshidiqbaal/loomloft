"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useBrandSection } from "@/lib/brand-content";
import { useStore } from "@/context/StoreContext";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { ArrowRight } from "lucide-react";

export default function RackSpotlightSection() {
  const brand = useBrandSection("section-05");
  const { products } = useStore();

  if (!brand.is_visible) return null;

  const spotlightProducts = products.filter((p) => p.stock > 0).slice(0, 2);

  return (
    <section
      aria-labelledby="rack-spotlight-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#F8F5EC] py-14 sm:py-20 border-b border-[#C6A15B]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
            {brand.eyebrow}
          </p>
          <h2
            id="rack-spotlight-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.02em] text-[#F8F5EC] leading-[1.1]"
          >
            {brand.heading}
          </h2>
          <div className="h-px w-14 bg-[#C6A15B]" />
          <p className="font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed max-w-xl">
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
                href={brand.cta_href || "/products"}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#C6A15B]/65 text-[11px] font-serif uppercase tracking-[0.22em] text-[#D9BB78] hover:bg-[#183D32]/70 hover:text-[#F8F5EC] transition-colors"
              >
                <span>{brand.cta_label}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          {spotlightProducts.length > 0
            ? spotlightProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="group relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#C6A15B]/30 bg-[#102A21]"
                >
                  <Image
                    src={resolveImageUrl(p.images[0])}
                    alt={p.name}
                    fill
                    sizes="(max-width: 768px) 45vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04160d]/90 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 right-3 font-serif text-xs sm:text-sm text-[#F8F5EC] line-clamp-1">
                    {p.name}
                  </span>
                </Link>
              ))
            : (brand.media_urls.slice(0, 2).length > 0
                ? brand.media_urls.slice(0, 2)
                : [
                    "/images/collections/zari-collection.jpg",
                    "/images/collections/kanchipuram-classics.jpg",
                  ]
              ).map((img, i) => (
                <div
                  key={i}
                  className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#C6A15B]/30 bg-[#102A21]"
                >
                  <Image
                    src={resolveImageUrl(img)}
                    alt={brand.heading}
                    fill
                    sizes="(max-width: 768px) 45vw, 25vw"
                    className="object-cover"
                  />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
