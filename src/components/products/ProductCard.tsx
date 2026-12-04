"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Product } from "@/data/mockData";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { Heart, Eye, ShoppingBag, Check } from "lucide-react";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  variant?: "glass" | "classic";
}

export default function ProductCard({
  product,
  priority = false,
  variant = "glass",
}: ProductCardProps) {
  const { addToCart, toggleWishlist, isInWishlist, setQuickViewProduct } = useStore();
  const [hovered, setHovered] = useState(false);
  const [activeColor, setActiveColor] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const isWish = isInWishlist(product.id);
  const primarySrc = resolveImageUrl(product.images?.[0]);
  const secondarySrc = product.images?.[1] ? resolveImageUrl(product.images[1]) : null;
  const hasSecondaryImage = Boolean(secondarySrc);

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, product.sizes?.[0], product.colors?.[activeColor]?.name, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const isGlass = variant === "glass";

  return (
    <div
      data-cursor="product"
      className={`group relative flex flex-col rounded-xl overflow-hidden transition-all duration-300 ${
        isGlass
          ? "glass-card border border-[#e5a110]/20 hover:border-[#f5b92e]/60 shadow-lg hover:shadow-[0_14px_32px_rgba(0,0,0,0.75),0_0_16px_rgba(229,161,16,0.16)]"
          : "bg-[#FAF7F2] border border-[#efe8dc] hover:border-[#e5a110]/50 hover:shadow-xl"
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Product Media (Shopify 4:5 aspect ratio) */}
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-stone-900 block"
      >
        <Image
          src={primarySrc}
          alt={product.name}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className={`object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
            hovered && hasSecondaryImage ? "opacity-0" : "opacity-100"
          }`}
        />

        {hasSecondaryImage && secondarySrc && (
          <Image
            src={secondarySrc}
            alt={`${product.name} alternate view`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover transition-all duration-500 ease-out group-hover:scale-105 absolute inset-0 ${
              hovered ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15 pointer-events-none" />

        {/* Top-Left Badges */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap gap-1">
          {discountPercent > 0 && (
            <span className="px-2 py-0.5 bg-[#e5a110] text-[#04160d] text-[9px] font-mono font-bold uppercase rounded">
              -{discountPercent}%
            </span>
          )}
          {product.badge && (
            <span className="px-2 py-0.5 glass-pill-gold text-[#f5b92e] text-[9px] font-serif uppercase tracking-wider rounded font-semibold">
              {product.badge}
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={handleWishlist}
          className={`absolute top-2.5 right-2.5 z-10 p-1.5 sm:p-2 rounded-full backdrop-blur-md transition-all duration-200 cursor-pointer ${
            isWish
              ? "bg-[#072618] text-[#f5b92e] border border-[#f5b92e]/50"
              : "glass-pill text-stone-200 hover:text-[#f5b92e]"
          }`}
          aria-label={isWish ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-3.5 h-3.5 ${isWish ? "fill-current" : ""}`} />
        </button>

        {/* Shopify-style Quick Add / Quick View Bar (Desktop Hover) */}
        <div className="absolute inset-x-2.5 bottom-2.5 z-10 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1.5 group-hover:translate-y-0 hidden sm:flex gap-1.5">
          <button
            onClick={handleQuickAdd}
            disabled={justAdded}
            className="flex-1 py-2 bg-gradient-to-r from-[#e5a110] to-[#f5b92e] hover:brightness-110 text-[#04160d] text-[10px] font-serif uppercase tracking-widest rounded-lg shadow-lg transition-all cursor-pointer font-bold flex items-center justify-center gap-1.5"
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Quick Add</span>
              </>
            )}
          </button>
          <button
            onClick={handleQuickView}
            className="p-2 glass-panel hover:bg-[#072618] text-[#f5b92e] rounded-lg border border-[#e5a110]/40 shadow-lg transition-all cursor-pointer"
            title="Quick View"
            aria-label="Quick View"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      </Link>

      {/* Compact Product Info */}
      <div className="p-2.5 sm:p-3 flex flex-col justify-between flex-1 relative z-10">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-0.5">
            <span
              className={`text-[8px] sm:text-[9px] uppercase font-serif tracking-[0.14em] truncate ${
                isGlass ? "text-[#f5b92e]/90" : "text-[#0d3824]"
              }`}
            >
              {product.collection}
            </span>
            {product.colors?.length > 0 && (
              <div className="flex items-center space-x-1 shrink-0">
                {product.colors.slice(0, 4).map((c, i) => (
                  <button
                    key={c.name}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveColor(i);
                    }}
                    className={`w-2.5 h-2.5 rounded-full border transition-transform ${
                      activeColor === i
                        ? "border-[#f5b92e] scale-125"
                        : "border-stone-500 opacity-70"
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                    aria-label={`Select ${c.name} color`}
                  />
                ))}
              </div>
            )}
          </div>

          <Link href={`/products/${product.slug}`} className="block">
            <h3
              className={`font-serif text-[11px] sm:text-xs font-semibold leading-snug line-clamp-1 transition-colors ${
                isGlass
                  ? "text-white hover:text-[#f5b92e]"
                  : "text-stone-900 hover:text-[#072618]"
              }`}
            >
              {product.name}
            </h3>
          </Link>

          <p
            className={`text-[9px] sm:text-[10px] mt-0.5 font-sans line-clamp-1 ${
              isGlass ? "text-stone-400" : "text-stone-600"
            }`}
          >
            {product.fabric}
          </p>
        </div>

        <div
          className={`mt-2 pt-1.5 flex items-center justify-between border-t ${
            isGlass ? "border-white/10" : "border-[#efe8dc]"
          }`}
        >
          <div className="flex items-baseline gap-1">
            <span
              className={`font-serif text-xs sm:text-sm font-bold ${
                isGlass ? "text-[#f5b92e]" : "text-[#072618]"
              }`}
            >
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[10px] text-stone-400 line-through font-serif">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            onClick={handleQuickAdd}
            className="sm:hidden p-1.5 rounded-lg bg-[#e5a110] text-[#04160d]"
            aria-label="Add to bag"
          >
            {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
