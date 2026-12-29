"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useBrandSection } from "@/lib/brand-content";
import { Product } from "@/data/mockData";
import { Sparkles } from "lucide-react";
import PickASilkHeading from "./pick-a-silk/PickASilkHeading";
import SilkProductCard from "./pick-a-silk/SilkProductCard";
import SilkCarouselIndicator from "./pick-a-silk/SilkCarouselIndicator";

export default function PickASilkSection() {
  const { products } = useStore();
  const brand = useBrandSection("section-03");
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Gesture state refs (avoids re-renders during drag)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const wasDraggedRef = useRef(false);

  // Connect to live product database (no fake products)
  const silkProducts: Product[] = useMemo(() => {
    const active = products.filter((p) => p.stock > 0);
    const sarees = active.filter(
      (p) =>
        p.category.toLowerCase().includes("saree") ||
        p.category.toLowerCase().includes("handloom") ||
        p.category.toLowerCase().includes("festive") ||
        p.fabric.toLowerCase().includes("silk") ||
        p.name.toLowerCase().includes("saree") ||
        p.tags?.some(
          (t) =>
            t.toLowerCase().includes("saree") || t.toLowerCase().includes("silk")
        )
    );
    return sarees.length > 0 ? sarees : active;
  }, [products]);

  const safeActiveIndex =
    silkProducts.length > 0
      ? Math.min(activeIndex, silkProducts.length - 1)
      : 0;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setVisible(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goPrev = () => {
    if (silkProducts.length <= 1) return;
    setActiveIndex(
      (prev) => (prev - 1 + silkProducts.length) % silkProducts.length
    );
  };

  const goNext = () => {
    if (silkProducts.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % silkProducts.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    dragStartRef.current = { x: t.clientX, y: t.clientY };
    wasDraggedRef.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = dragStartRef.current;
    const t = e.changedTouches[0];
    dragStartRef.current = null;
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      wasDraggedRef.current = true;
      if (dx < 0) goNext();
      else goPrev();
      setTimeout(() => {
        wasDraggedRef.current = false;
      }, 150);
    }
  };

  // Compute shortest circular offset so neighbouring cards wrap smoothly
  const getCircularOffset = (idx: number) => {
    const n = silkProducts.length;
    if (n <= 1) return 0;
    let diff = idx - safeActiveIndex;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    return diff;
  };

  if (!brand.is_visible) return null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="pick-a-silk-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#F8F5EC] py-12 sm:py-16 border-b border-[#C6A15B]/20"
      style={{
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      <PickASilkHeading
        visible={visible}
        eyebrow={brand.eyebrow}
        heading={brand.heading}
        description={brand.description}
        supportingText={brand.supporting_text}
        ctaLabel={brand.cta_label}
        ctaHref={brand.cta_href}
      />

      {silkProducts.length === 0 ? (
        <div className="mx-5 sm:mx-auto max-w-md mt-8 p-6 rounded-2xl border border-[#C6A15B]/30 bg-[#102A21]/80 text-center space-y-2">
          <Sparkles className="w-5 h-5 text-[#C6A15B] mx-auto" />
          <p className="font-serif text-sm font-semibold text-[#F8F5EC]">
            No active silk weaves in the boutique yet
          </p>
          <p className="font-sans text-xs text-[#E8DDC8]/80 leading-relaxed">
            Add silk sarees to your product catalogue to explore them in this
            interactive 3D showcase.
          </p>
        </div>
      ) : (
        <div className="mt-8">
          {/* 3D Perspective Stage */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") goPrev();
              if (e.key === "ArrowRight") goNext();
            }}
            className="relative w-full h-[390px] sm:h-[430px] flex items-center justify-center touch-pan-y select-none"
            style={{ perspective: "1100px", transformStyle: "preserve-3d" }}
            role="region"
            aria-label="3D Silk Saree Showcase"
          >
            {silkProducts.map((product, idx) => (
              <SilkProductCard
                key={product.id}
                product={product}
                index={idx}
                offset={getCircularOffset(idx)}
                wasDraggedRef={wasDraggedRef}
                onSelect={() => setActiveIndex(idx)}
              />
            ))}
          </div>

          <SilkCarouselIndicator
            activeIndex={safeActiveIndex}
            total={silkProducts.length}
            onPrev={goPrev}
            onNext={goNext}
          />
        </div>
      )}
    </section>
  );
}
