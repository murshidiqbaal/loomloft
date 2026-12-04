"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Product } from "@/data/mockData";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { Heart, Plus, Check } from "lucide-react";

const TEXTILE_BACKGROUNDS = [
  "#183D32",
  "#3B1420",
  "#14273E",
  "#352718",
  "#102A21",
];

interface SilkProductCardProps {
  product: Product;
  index: number;
  offset: number; // 0 = active, ±1 = neighbour, ±2 = outer
  wasDraggedRef: React.MutableRefObject<boolean>;
  onSelect: () => void;
}

export default function SilkProductCard({
  product,
  index,
  offset,
  wasDraggedRef,
  onSelect,
}: SilkProductCardProps) {
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
    showToast,
  } = useStore();

  const innerCardRef = useRef<HTMLDivElement>(null);
  const imageParallaxRef = useRef<HTMLDivElement>(null);
  const silkLightRef = useRef<HTMLDivElement>(null);
  const [justAdded, setJustAdded] = useState(false);

  const isActive = offset === 0;
  const absOffset = Math.abs(offset);
  const isWish = isInWishlist(product.id);
  const outOfStock = product.stock <= 0;

  // Layered 3D depth transform per slot
  const translateX =
    offset === 0 ? "0%" : offset < 0 ? `${offset * 56}%` : `${offset * 56}%`;
  const translateZ =
    offset === 0 ? "50px" : absOffset === 1 ? "-45px" : "-95px";
  const scale = offset === 0 ? 1 : absOffset === 1 ? 0.84 : 0.7;
  const rotateY = offset === 0 ? 0 : offset * -11;
  const rotateZ = offset === 0 ? 0 : offset * 2.5;
  const opacity = offset === 0 ? 1 : absOffset === 1 ? 0.8 : 0.45;
  const zIndex = offset === 0 ? 30 : absOffset === 1 ? 20 : 10;

  const cardBg =
    product.colors?.[0]?.hex ||
    TEXTILE_BACKGROUNDS[index % TEXTILE_BACKGROUNDS.length];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isActive) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const el = innerCardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);

    // Restrained 3-5 deg X/Y tilt
    const tiltY = (rx - 0.5) * 9;
    const tiltX = (0.5 - ry) * 7;

    el.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;

    if (imageParallaxRef.current) {
      const px = (rx - 0.5) * -8;
      const py = (ry - 0.5) * -8;
      imageParallaxRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(1.03)`;
    }

    if (silkLightRef.current) {
      silkLightRef.current.style.opacity = "1";
      silkLightRef.current.style.background = `radial-gradient(circle 130px at ${(rx * 100).toFixed(1)}% ${(ry * 100).toFixed(1)}%, rgba(217, 187, 120, 0.25), rgba(248, 245, 236, 0.06) 45%, transparent 75%)`;
    }
  };

  const resetTilt = () => {
    if (innerCardRef.current) {
      innerCardRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
    if (imageParallaxRef.current) {
      imageParallaxRef.current.style.transform = "translate3d(0, 0, 0) scale(1)";
    }
    if (silkLightRef.current) {
      silkLightRef.current.style.opacity = "0";
    }
  };

  const handleCardTap = () => {
    if (wasDraggedRef.current) return;
    if (!isActive) {
      onSelect();
      return;
    }
    router.push(`/products/${product.slug}`);
  };

  const handleWishlist = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    if ("nativeEvent" in e && e.type === "pointerdown") return;
    toggleWishlist(product);
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (justAdded) return;
    if (outOfStock) {
      showToast(`${product.name} is currently out of stock.`, "error");
      return;
    }

    // If required variants exist, open Quick View selector rather than adding an arbitrary default
    const needsVariant =
      (product.sizes?.length ?? 0) > 1 || (product.colors?.length ?? 0) > 1;
    if (needsVariant) {
      setQuickViewProduct(product);
      return;
    }

    addToCart(product, product.sizes?.[0], product.colors?.[0]?.name, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <div
      style={{
        transform: `translate3d(${translateX}, 0, ${translateZ}) scale(${scale}) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
        opacity,
        zIndex,
      }}
      onClick={handleCardTap}
      role="button"
      tabIndex={isActive ? 0 : -1}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardTap();
        }
      }}
      aria-label={`${product.name}, ${formatPrice(product.price)}`}
      className={`absolute left-1/2 -translate-x-1/2 w-[64vw] max-w-[260px] sm:w-[270px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] rounded-2xl ${
        absOffset > 2 ? "pointer-events-none opacity-0" : ""
      }`}
    >
      <div
        ref={innerCardRef}
        onPointerMove={handlePointerMove}
        onPointerUp={resetTilt}
        onPointerCancel={resetTilt}
        onPointerLeave={resetTilt}
        style={{ backgroundColor: cardBg }}
        className={`relative rounded-2xl overflow-hidden border transition-transform duration-300 ease-out will-change-transform ${
          isActive
            ? "border-[#C6A15B]/75 shadow-[0_24px_48px_rgba(0,0,0,0.65)]"
            : "border-[#C6A15B]/30 shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
        }`}
      >
        {/* Refined Inner Textile Hairline Border */}
        <div
          className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#D9BB78]/25 z-20"
          aria-hidden="true"
        />

        {/* Silk-Light Reflection Highlight */}
        <div
          ref={silkLightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300"
        />

        {/* Top-Right Wishlist Button (isolated from card drag) */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleWishlist}
          aria-label={
            isWish
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute top-3 right-3 z-30 w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
            isWish
              ? "bg-[#183D32] text-[#D9BB78] border-[#C6A15B]"
              : "bg-black/35 text-[#F8F5EC] border-white/25 hover:text-[#D9BB78]"
          }`}
        >
          <Heart className={`w-4 h-4 ${isWish ? "fill-current" : ""}`} />
        </button>

        {/* Portrait Product Image */}
        <div className="relative w-full aspect-[3/4] overflow-hidden bg-[#102A21]">
          <div
            ref={imageParallaxRef}
            className="relative w-full h-full transition-transform duration-300 ease-out will-change-transform"
          >
            <Image
              src={resolveImageUrl(product.images?.[0])}
              alt={product.name}
              fill
              priority={isActive}
              loading={absOffset <= 1 ? "eager" : "lazy"}
              sizes="(max-width: 640px) 64vw, 270px"
              className="object-cover object-top"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />
        </div>

        {/* Card Content & Circular Add-to-Cart */}
        <div className="relative z-30 p-3.5 pr-16 -mt-14 pt-6 bg-gradient-to-t from-black/90 via-black/70 to-transparent">
          <span className="block font-sans text-[9px] uppercase tracking-[0.2em] text-[#D9BB78] font-semibold">
            {product.category || "HANDLOOM SILK"}
          </span>

          <h3 className="font-serif text-sm sm:text-base font-medium text-[#F8F5EC] leading-snug line-clamp-1 mt-0.5">
            {product.name}
          </h3>

          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-xs font-semibold text-[#E8DDC8]">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="font-mono text-[10px] text-stone-400 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleQuickAdd}
            disabled={outOfStock}
            aria-label={`Add ${product.name} to cart`}
            className={`absolute right-3 bottom-3 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer disabled:opacity-40 ${
              justAdded
                ? "bg-emerald-500 text-[#102A21]"
                : "bg-[#C6A15B] hover:bg-[#D9BB78] text-[#102A21] active:scale-95"
            }`}
          >
            {justAdded ? (
              <Check className="w-4 h-4 stroke-[2.5]" />
            ) : (
              <Plus className="w-4 h-4 stroke-[2.5]" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
