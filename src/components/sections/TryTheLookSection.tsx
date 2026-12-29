"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useBrandSection } from "@/lib/brand-content";
import { LOOKS_CONFIG, type LookDefinition } from "@/data/looksData";
import { Product } from "@/data/mockData";
import { formatPrice } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Plus,
  ShoppingBag,
  Check,
  AlertCircle,
} from "lucide-react";

export default function TryTheLookSection() {
  const {
    products,
    addToCart,
    toggleWishlist,
    isInWishlist,
    showToast,
  } = useStore();
  const brand = useBrandSection("section-02");

  const activeLooks = useMemo(
    () =>
      LOOKS_CONFIG.filter((l) => l.active).sort(
        (a, b) => a.displayOrder - b.displayOrder
      ),
    []
  );

  const [activeIndex, setActiveIndex] = useState(0);
  // Track explicit variant selections per product ID: { [productId]: { size?: string; color?: string } }
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, { size?: string; color?: string }>
  >({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentLook: LookDefinition = activeLooks[activeIndex] || activeLooks[0];

  // Resolve real products for the active look from StoreContext (never invent products/prices)
  const lookProducts: Product[] = useMemo(() => {
    if (!currentLook || products.length === 0) return [];
    if (currentLook.productIds.length > 0) {
      return currentLook.productIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));
    }
    // Match live products by collection or subtitle if explicit IDs aren't assigned yet
    const matched = products.filter(
      (p) =>
        p.collection.toLowerCase().includes(currentLook.subtitle.toLowerCase()) ||
        p.collection.toLowerCase().replace(/\s+/g, "-") === currentLook.collectionSlug
    );
    return matched;
  }, [currentLook, products]);

  const availableProducts = useMemo(
    () => lookProducts.filter((p) => p.stock > 0),
    [lookProducts]
  );

  const totalCurrentPrice = useMemo(
    () => availableProducts.reduce((sum, p) => sum + p.price, 0),
    [availableProducts]
  );

  const totalOriginalPrice = useMemo(
    () =>
      availableProducts.reduce(
        (sum, p) => sum + (p.originalPrice && p.originalPrice > p.price ? p.originalPrice : p.price),
        0
      ),
    [availableProducts]
  );

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + activeLooks.length) % activeLooks.length);

  const goNext = () =>
    setActiveIndex((prev) => (prev + 1) % activeLooks.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // Only trigger horizontal look switch if gesture is clearly horizontal
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const getSelectedVariant = (p: Product) => {
    const chosen = selectedVariants[p.id] || {};
    const size =
      chosen.size ?? (p.sizes && p.sizes.length === 1 ? p.sizes[0] : undefined);
    const color =
      chosen.color ??
      (p.colors && p.colors.length === 1 ? p.colors[0].name : undefined);
    return { size, color };
  };

  const needsVariantSelection = (p: Product) => {
    const { size, color } = getSelectedVariant(p);
    const needsSize = (p.sizes?.length ?? 0) > 1 && !size;
    const needsColor = (p.colors?.length ?? 0) > 1 && !color;
    return needsSize || needsColor;
  };

  const handleAddSingle = (p: Product) => {
    if (p.stock <= 0) {
      showToast(`${p.name} is currently out of stock.`, "error");
      return;
    }
    if (needsVariantSelection(p)) {
      showToast(`Please select size/colour for ${p.name} first.`, "info");
      return;
    }
    const { size, color } = getSelectedVariant(p);
    addToCart(p, size, color, 1);
    setJustAddedId(p.id);
    setTimeout(() => setJustAddedId(null), 1200);
  };

  const handleAddCompleteLook = () => {
    if (availableProducts.length === 0) {
      showToast("No in-stock pieces are currently linked to this look.", "info");
      return;
    }

    const missingVariant = availableProducts.find(needsVariantSelection);
    if (missingVariant) {
      showToast(
        `Please select a size/colour for "${missingVariant.name}" before adding the complete look.`,
        "info"
      );
      return;
    }

    availableProducts.forEach((p) => {
      const { size, color } = getSelectedVariant(p);
      addToCart(p, size, color, 1);
    });
    showToast(
      `Added ${availableProducts.length} piece(s) from ${currentLook.title} to your bag.`,
      "success"
    );
  };

  const prevIdx = (activeIndex - 1 + activeLooks.length) % activeLooks.length;
  const nextIdx = (activeIndex + 1) % activeLooks.length;

  if (!brand.is_visible) return null;

  return (
    <section
      aria-labelledby="try-the-look-heading"
      className="relative w-full overflow-hidden bg-transparent text-white py-12 sm:py-16 border-b border-[#C5A15A]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Introduction */}
        <div className="text-left max-w-2xl mb-8 sm:mb-10">
          <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
            {brand.eyebrow}
          </p>
          <h2
            id="try-the-look-heading"
            className="mt-1.5 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.02em] text-[#FAF8F2] leading-[1.1]"
          >
            {brand.heading}
          </h2>
          <p className="mt-3 font-sans text-xs sm:text-sm text-stone-300 leading-relaxed">
            {brand.description}
          </p>
          {brand.supporting_text && (
            <p className="mt-2 font-sans text-xs text-[#D9BB78]/90 italic">
              {brand.supporting_text}
            </p>
          )}
          {brand.cta_label && (
            <div className="mt-4">
              <Link
                href={brand.cta_href || "/collections"}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#C6A15B]/55 text-[10px] sm:text-[11px] font-serif uppercase tracking-[0.22em] text-[#D9BB78] hover:bg-[#183D32]/60 hover:text-[#F8F5EC] transition-colors"
              >
                <span>{brand.cta_label}</span>
              </Link>
            </div>
          )}
        </div>

        {/* Main 2-Column Layout (Mobile: Stacked Model -> Products; Desktop: Left Gallery / Right Shoppable Panel) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT: INTERACTIVE MODEL GALLERY */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative w-full h-[380px] sm:h-[460px] flex items-center justify-center select-none touch-pan-y"
              role="region"
              aria-label="Try the Look Model Carousel"
            >
              {/* Previous Model Preview (Left, smaller & softly blurred) */}
              <button
                type="button"
                onClick={goPrev}
                aria-label={`Previous look: ${activeLooks[prevIdx].title}`}
                className="absolute left-1 sm:left-4 z-10 w-[34%] max-w-[175px] aspect-[3/4] cursor-pointer transition-all duration-500 ease-out scale-[0.84] opacity-60 blur-[1.5px] hover:opacity-80 hover:blur-[0.5px] motion-reduce:transition-none"
              >
                <div className="relative w-full h-full overflow-hidden rounded-sm">
                  <Image
                    src={activeLooks[prevIdx].modelImage}
                    alt={activeLooks[prevIdx].title}
                    fill
                    loading="lazy"
                    sizes="180px"
                    className="object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-[#102C25]/35" />
                </div>
              </button>

              {/* Active Center Model (Dominant, sharp, full opacity) */}
              <div
                key={currentLook.id}
                className="relative z-20 w-[56%] max-w-[270px] sm:max-w-[300px] aspect-[3/4] transition-all duration-500 ease-out motion-reduce:transition-none"
              >
                <div className="relative w-full h-full overflow-hidden rounded-sm shadow-[0_24px_48px_rgba(0,0,0,0.65)]">
                  <Image
                    src={currentLook.modelImage}
                    alt={`${currentLook.lookNumber} — ${currentLook.title}`}
                    fill
                    priority
                    sizes="(max-width: 640px) 58vw, 300px"
                    className="object-cover object-top"
                  />
                </div>
                {/* Natural floor shadow beneath full-length model */}
                <div
                  className="mx-auto mt-2 w-3/4 h-3 rounded-full bg-black/50 blur-md pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              {/* Next Model Preview (Right, smaller & softly blurred) */}
              <button
                type="button"
                onClick={goNext}
                aria-label={`Next look: ${activeLooks[nextIdx].title}`}
                className="absolute right-1 sm:right-4 z-10 w-[34%] max-w-[175px] aspect-[3/4] cursor-pointer transition-all duration-500 ease-out scale-[0.84] opacity-60 blur-[1.5px] hover:opacity-80 hover:blur-[0.5px] motion-reduce:transition-none"
              >
                <div className="relative w-full h-full overflow-hidden rounded-sm">
                  <Image
                    src={activeLooks[nextIdx].modelImage}
                    alt={activeLooks[nextIdx].title}
                    fill
                    loading="lazy"
                    sizes="180px"
                    className="object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-[#102C25]/35" />
                </div>
              </button>
            </div>

            {/* Look Information & Carousel Controls */}
            <div className="mt-4 w-full max-w-md text-center space-y-2">
              <div className="flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous look"
                  className="p-2 rounded-full border border-[#C5A15A]/45 text-[#D9BB78] hover:border-[#D9BB78] cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#D9BB78]">
                    {currentLook.lookNumber} — {currentLook.subtitle}
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-semibold tracking-[0.06em] text-[#FAF8F2]">
                    {currentLook.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next look"
                  className="p-2 rounded-full border border-[#C5A15A]/45 text-[#D9BB78] hover:border-[#D9BB78] cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-stone-300 font-sans">
                {currentLook.description}
              </p>

              {/* Look Selector Dots */}
              <div className="pt-1 flex items-center justify-center gap-1.5">
                {activeLooks.map((lk, idx) => (
                  <button
                    key={lk.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select ${lk.lookNumber}: ${lk.title}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === activeIndex
                        ? "w-6 bg-[#D9BB78]"
                        : "w-1.5 bg-[#C5A15A]/40"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: SHOPPABLE PRODUCT PANEL — IN THIS LOOK */}
          <div className="lg:col-span-5 bg-[#102C25]/85 border border-[#C5A15A]/30 p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#C5A15A]/20">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.24em] text-[#D9BB78]">
                IN THIS LOOK
              </h3>
              <span className="text-[11px] font-mono text-stone-300">
                {lookProducts.length} {lookProducts.length === 1 ? "Piece" : "Pieces"}
              </span>
            </div>

            {lookProducts.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <AlertCircle className="w-5 h-5 text-[#C5A15A] mx-auto" />
                <p className="text-xs text-[#FAF8F2] font-serif">
                  No live pieces linked to {currentLook.title} yet.
                </p>
                <p className="text-[11px] text-stone-400 max-w-xs mx-auto leading-relaxed">
                  Products added to your catalogue matching{" "}
                  <span className="text-[#D9BB78]">{currentLook.subtitle}</span>{" "}
                  or linked by ID in <code className="text-stone-300">looksData.ts</code>{" "}
                  will appear here automatically with live INR pricing.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#C5A15A]/15 max-h-[340px] overflow-y-auto pr-1">
                {lookProducts.map((p) => {
                  const wishlisted = isInWishlist(p.id);
                  const { size, color } = getSelectedVariant(p);
                  const outOfStock = p.stock <= 0;

                  return (
                    <div key={p.id} className="py-3.5 flex items-start gap-3">
                      <Link
                        href={`/products/${p.slug}`}
                        className="relative w-14 h-[72px] shrink-0 bg-[#081915] overflow-hidden border border-[#C5A15A]/25"
                      >
                        <Image
                          src={resolveImageUrl(p.images?.[0])}
                          alt={p.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[9px] font-sans uppercase tracking-[0.18em] text-[#D9BB78]">
                            {p.category}
                          </span>
                          {outOfStock && (
                            <span className="text-[9px] font-mono uppercase text-rose-300">
                              Sold Out
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/products/${p.slug}`}
                          className="block font-serif text-sm font-medium text-[#FAF8F2] hover:text-[#D9BB78] truncate mt-0.5"
                        >
                          {p.name}
                        </Link>

                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-xs font-mono font-semibold text-[#FAF8F2]">
                            {formatPrice(p.price)}
                          </span>
                          {p.originalPrice && p.originalPrice > p.price && (
                            <span className="text-[10px] font-mono text-stone-400 line-through">
                              {formatPrice(p.originalPrice)}
                            </span>
                          )}
                        </div>

                        {/* Variant selectors when multiple sizes/colors exist */}
                        {((p.sizes?.length ?? 0) > 1 || (p.colors?.length ?? 0) > 1) && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {p.sizes && p.sizes.length > 1 && (
                              <select
                                aria-label={`Select size for ${p.name}`}
                                value={size || ""}
                                onChange={(e) =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [p.id]: { ...prev[p.id], size: e.target.value },
                                  }))
                                }
                                className="px-2 py-0.5 bg-[#173D32] border border-[#C5A15A]/35 text-[10px] text-[#FAF8F2] rounded-sm"
                              >
                                <option value="">Size</option>
                                {p.sizes.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            )}
                            {p.colors && p.colors.length > 1 && (
                              <select
                                aria-label={`Select colour for ${p.name}`}
                                value={color || ""}
                                onChange={(e) =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [p.id]: { ...prev[p.id], color: e.target.value },
                                  }))
                                }
                                className="px-2 py-0.5 bg-[#173D32] border border-[#C5A15A]/35 text-[10px] text-[#FAF8F2] rounded-sm"
                              >
                                <option value="">Colour</option>
                                {p.colors.map((c) => (
                                  <option key={c.name} value={c.name}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Wishlist & Quick-Add Controls */}
                      <div className="flex items-center gap-1.5 shrink-0 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p)}
                          aria-label={
                            wishlisted
                              ? `Remove ${p.name} from wishlist`
                              : `Save ${p.name} to wishlist`
                          }
                          className={`p-2 border transition-colors cursor-pointer ${
                            wishlisted
                              ? "border-[#D9BB78] bg-[#173D32] text-[#D9BB78]"
                              : "border-[#C5A15A]/30 text-stone-300 hover:text-[#D9BB78]"
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${wishlisted ? "fill-current" : ""}`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAddSingle(p)}
                          disabled={outOfStock}
                          aria-label={`Add ${p.name} to bag`}
                          className="p-2 border border-[#C5A15A] bg-[#C5A15A] text-[#102C25] hover:bg-[#D9BB78] disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          {justAddedId === p.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* COMPLETE THE LOOK SUMMARY */}
            <div className="mt-4 pt-4 border-t border-[#C5A15A]/25 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="block text-[10px] font-sans uppercase tracking-[0.2em] text-[#D9BB78]">
                    COMPLETE THE LOOK
                  </span>
                  <span className="text-[11px] text-stone-300">
                    {availableProducts.length} available{" "}
                    {availableProducts.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="text-right">
                  {totalOriginalPrice > totalCurrentPrice && (
                    <span className="block text-[10px] font-mono text-stone-400 line-through">
                      {formatPrice(totalOriginalPrice)}
                    </span>
                  )}
                  <span className="font-serif text-lg font-bold text-[#FAF8F2]">
                    {formatPrice(totalCurrentPrice)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddCompleteLook}
                disabled={availableProducts.length === 0}
                className="w-full py-3.5 bg-[#C5A15A] hover:bg-[#D9BB78] disabled:opacity-40 text-[#102C25] text-xs font-sans font-bold uppercase tracking-[0.2em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>ADD COMPLETE LOOK TO BAG</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
