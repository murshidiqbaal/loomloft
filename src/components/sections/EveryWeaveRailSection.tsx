"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useBrandSection } from "@/lib/brand-content";
import { Product } from "@/data/mockData";
import { formatPrice } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import {
  Heart,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";

const RAIL_FILTERS = ["All", "Sarees", "Festive", "Handloom", "Women"];

export default function EveryWeaveRailSection() {
  const {
    products,
    addToCart,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
    showToast,
  } = useStore();
  const brand = useBrandSection("section-04");

  const railRef = useRef<HTMLDivElement>(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const railProducts: Product[] = useMemo(() => {
    const active = products.filter((p) => p.stock > 0);
    if (activeFilter === "All") return active;
    if (activeFilter === "Sarees") {
      return active.filter(
        (p) =>
          p.category.toLowerCase().includes("saree") ||
          p.name.toLowerCase().includes("saree") ||
          p.tags?.some((t) => t.toLowerCase().includes("saree"))
      );
    }
    return active.filter(
      (p) => p.category.toLowerCase() === activeFilter.toLowerCase()
    );
  }, [products, activeFilter]);

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 280, behavior: "smooth" });
  };

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    if (justAddedId === product.id) return;
    if (product.stock <= 0) {
      showToast(`${product.name} is currently out of stock.`, "error");
      return;
    }

    const needsVariant =
      (product.sizes?.length ?? 0) > 1 || (product.colors?.length ?? 0) > 1;
    if (needsVariant) {
      setQuickViewProduct(product);
      return;
    }

    addToCart(product, product.sizes?.[0], product.colors?.[0]?.name, 1);
    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId(null), 1200);
  };

  const handleWishlist = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  if (!brand.is_visible) return null;

  return (
    <section
      aria-labelledby="every-weave-rail-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#F8F5EC] py-12 sm:py-16 border-b border-[#C6A15B]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-xl">
            <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
              {brand.eyebrow}
            </p>
            <h2
              id="every-weave-rail-heading"
              className="mt-1.5 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.02em] text-[#F8F5EC] leading-[1.1]"
            >
              {brand.heading}
            </h2>
            <p className="mt-2.5 font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed">
              {brand.description}
            </p>
            {brand.supporting_text && (
              <p className="mt-1.5 font-sans text-xs italic text-[#D9BB78]/90">
                {brand.supporting_text}
              </p>
            )}
            {brand.cta_label && (
              <div className="mt-4">
                <Link
                  href={brand.cta_href || "/products"}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#C6A15B]/55 text-[10px] sm:text-[11px] font-serif uppercase tracking-[0.22em] text-[#D9BB78] hover:bg-[#183D32]/60 hover:text-[#F8F5EC] transition-colors"
                >
                  <span>{brand.cta_label}</span>
                </Link>
              </div>
            )}
          </div>

          {/* Rail Filter Pills & Desktop Arrows */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {RAIL_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setActiveFilter(f)}
                  className={`px-3 py-1.5 text-[10px] font-sans uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                    activeFilter === f
                      ? "bg-[#C6A15B] text-[#102A21] border-[#C6A15B] font-bold"
                      : "bg-[#102A21]/70 text-[#E8DDC8] border-[#C6A15B]/30 hover:border-[#D9BB78]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {railProducts.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 ml-2">
                <button
                  type="button"
                  onClick={() => scrollRail(-1)}
                  aria-label="Scroll rail left"
                  className="w-9 h-9 rounded-full border border-[#C6A15B]/45 text-[#D9BB78] hover:border-[#D9BB78] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail(1)}
                  aria-label="Scroll rail right"
                  className="w-9 h-9 rounded-full border border-[#C6A15B]/45 text-[#D9BB78] hover:border-[#D9BB78] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Physical Boutique Rail Display */}
      {railProducts.length === 0 ? (
        <div className="max-w-md mx-5 sm:mx-auto p-6 border border-[#C6A15B]/30 bg-[#102A21]/80 text-center space-y-2">
          <Sparkles className="w-5 h-5 text-[#C6A15B] mx-auto" />
          <p className="font-serif text-sm font-semibold text-[#F8F5EC]">
            The boutique rail is awaiting new weaves
          </p>
          <p className="font-sans text-xs text-[#E8DDC8]/80 leading-relaxed">
            Active silk products added to your catalogue will hang here along
            the brass boutique rail.
          </p>
        </div>
      ) : (
        <div className="relative w-full max-w-7xl mx-auto">
          {/* Continuous Brushed Antique-Gold Rail Bar */}
          <div className="relative mx-4 sm:mx-8 flex items-center">
            <div className="w-2.5 h-2.5 rounded-full bg-[#C6A15B] shrink-0 shadow" />
            <div className="flex-1 h-[4px] bg-gradient-to-r from-[#8C6D1F] via-[#D9BB78] to-[#8C6D1F] shadow-[0_3px_10px_rgba(0,0,0,0.6)]" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#C6A15B] shrink-0 shadow" />
          </div>

          {/* Hanging Garments Track */}
          <div
            ref={railRef}
            className="flex items-start gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth px-6 sm:px-10 pb-4 no-scrollbar"
            role="region"
            aria-label="Boutique Saree Rail"
          >
            {railProducts.map((product) => {
              const isWish = isInWishlist(product.id);
              const isAdded = justAddedId === product.id;

              return (
                <div
                  key={product.id}
                  className="group snap-start shrink-0 w-[56vw] max-w-[215px] sm:w-[220px] flex flex-col items-center origin-top transition-transform duration-500 ease-out hover:rotate-[0.8deg] motion-reduce:transition-none motion-reduce:hover:rotate-0"
                >
                  {/* Gold Hanger Hook + Bar */}
                  <div className="flex flex-col items-center pointer-events-none">
                    <div className="w-[2px] h-5 bg-gradient-to-b from-[#D9BB78] to-[#8C6D1F]" />
                    <div className="w-24 h-[3px] rounded-full bg-[#C6A15B] shadow-sm" />
                  </div>

                  {/* Hanging Saree Drape Card */}
                  <div className="relative w-full mt-0.5 bg-[#102A21] border border-[#C6A15B]/35 shadow-[0_18px_36px_rgba(0,0,0,0.55)] overflow-hidden">
                    {/* Top-Right Wishlist */}
                    <button
                      type="button"
                      onClick={(e) => handleWishlist(e, product)}
                      aria-label={
                        isWish
                          ? `Remove ${product.name} from wishlist`
                          : `Save ${product.name} to wishlist`
                      }
                      className={`absolute top-2.5 right-2.5 z-20 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
                        isWish
                          ? "bg-[#183D32] text-[#D9BB78] border-[#C6A15B]"
                          : "bg-black/40 text-[#F8F5EC] border-white/20 hover:text-[#D9BB78]"
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${isWish ? "fill-current" : ""}`}
                      />
                    </button>

                    <Link
                      href={`/products/${product.slug}`}
                      className="block relative w-full aspect-[3/4] overflow-hidden"
                    >
                      <Image
                        src={resolveImageUrl(product.images?.[0])}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 56vw, 220px"
                        className="object-cover object-top group-hover:scale-105 transition-transform duration-700 motion-reduce:transition-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/15 pointer-events-none" />
                    </Link>

                    {/* Garment Tag Footer */}
                    <div className="relative p-3 pr-12 bg-[#102A21] border-t border-[#C6A15B]/20">
                      <Link href={`/products/${product.slug}`} className="block">
                        <span className="block font-sans text-[8px] uppercase tracking-[0.2em] text-[#D9BB78]">
                          {product.category}
                        </span>
                        <h3 className="font-serif text-xs sm:text-sm font-medium text-[#F8F5EC] line-clamp-1 mt-0.5">
                          {product.name}
                        </h3>
                        <p className="font-mono text-[11px] font-semibold text-[#E8DDC8] mt-0.5">
                          {formatPrice(product.price)}
                        </p>
                      </Link>

                      <button
                        type="button"
                        onClick={(e) => handleQuickAdd(e, product)}
                        aria-label={`Add ${product.name} to bag`}
                        className={`absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isAdded
                            ? "bg-emerald-500 text-[#102A21]"
                            : "bg-[#C6A15B] hover:bg-[#D9BB78] text-[#102A21]"
                        }`}
                      >
                        {isAdded ? (
                          <Check className="w-4 h-4 stroke-[2.5]" />
                        ) : (
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
