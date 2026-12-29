"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useBrandSection } from "@/lib/brand-content";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface MoodCollectionItem {
  id: string;
  title: string;
  description: string;
  image: string;
  href: string;
  objectPosition?: string;
  alt: string;
}

/**
 * Configurable default collection data for Section 01: Six Moods. Timeless Drapes.
 * Automatically merges with live Admin/Supabase collections when available.
 */
export const SIX_MOODS_DATA: MoodCollectionItem[] = [
  {
    id: "bridal-heritage",
    title: "BRIDAL HERITAGE",
    description: "Sarees for the moments that last forever.",
    image: "/images/collections/bridal-heritage.jpg",
    href: "/products?q=bridal",
    objectPosition: "50% 20%",
    alt: "Bridal Heritage handwoven crimson and gold silk saree",
  },
  {
    id: "kanchipuram-classics",
    title: "KANCHIPURAM CLASSICS",
    description: "The richness of traditional Kanchipuram silk.",
    image: "/images/collections/kanchipuram-classics.jpg",
    href: "/products?q=kanchipuram",
    objectPosition: "50% 22%",
    alt: "Kanchipuram Classics deep forest green and gold zari silk saree",
  },
  {
    id: "banarasi-elegance",
    title: "BANARASI ELEGANCE",
    description: "Intricate artistry and timeless weaving.",
    image: "/images/collections/banarasi-elegance.jpg",
    href: "/products?q=banarasi",
    objectPosition: "50% 20%",
    alt: "Banarasi Elegance ivory brocade silk saree with kadwa motifs",
  },
  {
    id: "festive-glow",
    title: "FESTIVE GLOW",
    description: "Celebrate every occasion in colour.",
    image: "/images/collections/festive-glow.jpg",
    href: "/products?category=Festive",
    objectPosition: "50% 22%",
    alt: "Festive Glow vibrant marigold handwoven silk saree",
  },
  {
    id: "zari-collection",
    title: "ZARI COLLECTION",
    description: "The beauty of handcrafted zari details.",
    image: "/images/collections/zari-collection.jpg",
    href: "/products?q=zari",
    objectPosition: "50% 35%",
    alt: "Zari Collection shimmering antique-gold handwoven saree pallu",
  },
  {
    id: "everyday-grace",
    title: "EVERYDAY GRACE",
    description: "Effortless elegance for everyday moments.",
    image: "/images/collections/everyday-grace.jpg",
    href: "/products?category=Handloom",
    objectPosition: "50% 20%",
    alt: "Everyday Grace champagne Chanderi handloom silk saree",
  },
];

// Symmetrical Indian Mughal / Palace Arch SVG path (300 x 420 coordinate space)
const ARCH_CLIP_PATH =
  "M 150 6 C 134 26, 98 34, 62 56 C 28 78, 8 112, 8 156 L 8 414 L 292 414 L 292 156 C 292 112, 272 78, 238 56 C 202 34, 166 26, 150 6 Z";

const ARCH_INNER_PATH =
  "M 150 15 C 136 33, 102 41, 68 62 C 36 82, 16 114, 16 156 L 16 406 L 284 406 L 284 156 C 284 114, 264 82, 232 62 C 198 41, 164 33, 150 15 Z";

export default function SixMoodsSection() {
  const { collections } = useStore();
  const brand = useBrandSection("section-01");
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clipId = `loom-arch-clip-${rawId}`;

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  // Merge configurable defaults with Brand Content collection labels & live collections
  const items: MoodCollectionItem[] = SIX_MOODS_DATA.map((mood, idx) => {
    const labelOverride = brand.collection_labels[idx];
    const mediaOverride = brand.media_urls[idx];
    const liveMatch = collections.find(
      (c) =>
        c.slug.toLowerCase() === mood.id ||
        c.title.toLowerCase() === mood.title.toLowerCase()
    );
    return {
      ...mood,
      title: (labelOverride || mood.title).toUpperCase(),
      image: mediaOverride || (liveMatch?.image ? resolveImageUrl(liveMatch.image, mood.image) : mood.image),
      href: liveMatch ? `/collections/${liveMatch.slug}` : mood.href,
      description: liveMatch?.description || mood.description,
    };
  });

  // Entrance reveal (respects prefers-reduced-motion)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setIsVisible(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Track active centered card on mobile horizontal swipe
  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let minDistance = Infinity;

    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(trackCenter - elCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  const scrollToCard = (idx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    const el = cardRefs.current[clamped];
    const track = trackRef.current;
    if (!el || !track) return;
    const targetLeft = el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2;
    track.scrollTo({ left: targetLeft, behavior: "smooth" });
    setActiveIndex(clamped);
  };

  if (!brand.is_visible) return null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="six-moods-heading"
      className="relative w-full overflow-hidden bg-transparent text-white py-12 sm:py-16 border-b border-[#C5A15A]/20"
    >
      {/* Shared SVG ClipPath Definition for Indian Architectural Arch */}
      <svg className="sr-only" width="0" height="0" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            {/* Normalized 0..1 coordinates from 300x420 arch path */}
            <path d="M 0.5 0.0143 C 0.4467 0.0619, 0.3267 0.081, 0.2067 0.1333 C 0.0933 0.1857, 0.0267 0.2667, 0.0267 0.3714 L 0.0267 0.9857 L 0.9733 0.9857 L 0.9733 0.3714 C 0.9733 0.2667, 0.9067 0.1857, 0.7933 0.1333 C 0.6733 0.081, 0.5533 0.0619, 0.5 0.0143 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Editorial Header */}
      <div
        className={`max-w-7xl mx-auto px-5 sm:px-8 text-center transition-all duration-700 ease-out motion-reduce:transition-none ${
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
          {brand.eyebrow}
        </p>

        <h2
          id="six-moods-heading"
          className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.02em] text-[#FAF8F2] leading-[1.12]"
        >
          {brand.heading}
        </h2>

        <div className="mx-auto my-3.5 h-[1px] w-16 bg-[#C5A15A]" />

        <p className="mx-auto max-w-xl font-sans text-xs sm:text-sm text-stone-300 leading-relaxed">
          {brand.description}
        </p>

        {brand.cta_label && (
          <div className="mt-5">
            <Link
              href={brand.cta_href || "/collections"}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#C6A15B]/55 text-[10px] sm:text-[11px] font-serif uppercase tracking-[0.22em] text-[#D9BB78] hover:bg-[#183D32]/60 hover:text-[#F8F5EC] transition-colors"
            >
              <span>{brand.cta_label}</span>
            </Link>
          </div>
        )}
      </div>

      {/* MOBILE HORIZONTAL ARCH GALLERY (< 768px) — Peeking adjacent arches */}
      <div className="mt-8 md:hidden">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex items-stretch gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth px-[16vw] pb-4 no-scrollbar"
          role="region"
          aria-label="Six Moods Collection Carousel"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <Link
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                href={item.href}
                style={{ transitionDelay: `${idx * 60}ms` }}
                className={`group snap-center shrink-0 w-[68vw] max-w-[264px] flex flex-col items-center text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A15A] rounded-xl transition-all duration-500 ease-out motion-reduce:transition-none ${
                  isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
                } ${isActive ? "scale-100 opacity-100" : "scale-[0.92] opacity-75"}`}
              >
                {/* Arch Frame */}
                <div className="relative w-full aspect-[5/7] drop-shadow-[0_12px_24px_rgba(16,44,37,0.12)]">
                  <div
                    className="relative w-full h-full bg-[#102C25] overflow-hidden"
                    style={{ clipPath: `url(#${clipId})` }}
                  >
                    <Image
                      src={item.image}
                      alt={item.alt}
                      fill
                      priority={idx === 0}
                      loading={idx === 0 ? "eager" : "lazy"}
                      sizes="(max-width: 768px) 68vw, 264px"
                      style={{ objectPosition: item.objectPosition || "50% 20%" }}
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#102C25]/35 via-transparent to-transparent pointer-events-none" />
                  </div>

                  {/* Thin Antique-Gold Outer & Inner Arch Outlines */}
                  <svg
                    viewBox="0 0 300 420"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    aria-hidden="true"
                  >
                    <path
                      d={ARCH_CLIP_PATH}
                      fill="none"
                      stroke="#C5A15A"
                      strokeWidth="1.35"
                    />
                    <path
                      d={ARCH_INNER_PATH}
                      fill="none"
                      stroke="#D9BB78"
                      strokeOpacity="0.45"
                      strokeWidth="0.75"
                    />
                  </svg>
                </div>

                {/* Editorial Label & Description */}
                <div className="mt-3.5 px-2">
                  <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D9BB78]">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-sans text-[11px] text-stone-300 leading-snug line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Mobile Dot Indicators & Subtle Controls */}
        <div className="mt-3 flex items-center justify-center gap-3 px-4">
          <button
            type="button"
            onClick={() => scrollToCard(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous collection"
            className="p-1.5 rounded-full border border-[#C5A15A]/45 text-[#D9BB78] disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1.5">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToCard(idx)}
                aria-label={`View ${item.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === activeIndex
                    ? "w-5 bg-[#D9BB78]"
                    : "w-1.5 bg-[#C5A15A]/40"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollToCard(activeIndex + 1)}
            disabled={activeIndex === items.length - 1}
            aria-label="Next collection"
            className="p-1.5 rounded-full border border-[#C5A15A]/45 text-[#D9BB78] disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* DESKTOP & TABLET BALANCED ARCH GALLERY (>= 768px) */}
      <div className="hidden md:grid max-w-7xl mx-auto px-6 lg:px-8 mt-12 md:grid-cols-3 lg:grid-cols-6 gap-5 lg:gap-4">
        {items.map((item, idx) => (
          <Link
            key={item.id}
            href={item.href}
            style={{ transitionDelay: `${idx * 70}ms` }}
            className={`group flex flex-col items-center text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A15A] rounded-xl transition-all duration-500 ease-out hover:-translate-y-1 motion-reduce:transition-none ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
            }`}
          >
            <div className="relative w-full aspect-[5/7] drop-shadow-[0_10px_20px_rgba(16,44,37,0.1)] group-hover:drop-shadow-[0_16px_28px_rgba(16,44,37,0.18)] transition-all duration-300">
              <div
                className="relative w-full h-full bg-[#102C25] overflow-hidden"
                style={{ clipPath: `url(#${clipId})` }}
              >
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  loading={idx < 3 ? "eager" : "lazy"}
                  sizes="(max-width: 1024px) 30vw, 16vw"
                  style={{ objectPosition: item.objectPosition || "50% 20%" }}
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#102C25]/35 via-transparent to-transparent pointer-events-none" />
              </div>

              <svg
                viewBox="0 0 300 420"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                <path
                  d={ARCH_CLIP_PATH}
                  fill="none"
                  stroke="#C5A15A"
                  strokeWidth="1.25"
                  className="transition-opacity duration-300 opacity-80 group-hover:opacity-100"
                />
                <path
                  d={ARCH_INNER_PATH}
                  fill="none"
                  stroke="#D9BB78"
                  strokeOpacity="0.4"
                  strokeWidth="0.7"
                />
              </svg>
            </div>

            <div className="mt-3.5 px-1">
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FAF8F2] group-hover:text-[#D9BB78] transition-colors">
                {item.title}
              </h3>
              <p className="mt-1 font-sans text-[11px] text-stone-300 leading-snug line-clamp-2">
                {item.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
