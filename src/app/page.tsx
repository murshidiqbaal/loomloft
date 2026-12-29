"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import Hero3D from "@/components/hero/Hero3D";
import SixMoodsSection from "@/components/sections/SixMoodsSection";
import TryTheLookSection from "@/components/sections/TryTheLookSection";
import PickASilkSection from "@/components/sections/PickASilkSection";
import EveryWeaveRailSection from "@/components/sections/EveryWeaveRailSection";
import RackSpotlightSection from "@/components/sections/RackSpotlightSection";
import FeelTheDrapeSection from "@/components/sections/FeelTheDrapeSection";
import SilkInMotionSection from "@/components/sections/SilkInMotionSection";
import BridalCollectionSection from "@/components/sections/BridalCollectionSection";
import EditorialTickerSection from "@/components/sections/EditorialTickerSection";
import CustomerReviews from "@/components/social/CustomerReviews";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { ArrowRight, Compass } from "lucide-react";

export default function HomePage() {
  const { collections } = useStore();

  // Track completion of the 3D scroll hero animation
  const [heroAnimCompleted, setHeroAnimCompleted] = useState<boolean>(false);
  const [scrolledPastHero, setScrolledPastHero] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      const heroTrack = document.getElementById("loom-story-track");
      if (!heroTrack) {
        setScrolledPastHero(true);
        return;
      }
      const rect = heroTrack.getBoundingClientRect();
      setScrolledPastHero(rect.bottom <= window.innerHeight + 80);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const isHeroCompleted = heroAnimCompleted || scrolledPastHero;

  const featuredCollection = collections[0];

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. Landing Page Scroll Hero (Preserved Untouched) */}
      <div className="relative z-20">
        <Hero3D onAnimationComplete={setHeroAnimCompleted} />
      </div>

      {/* ============================================================
          SHOPIFY-STYLE PRODUCT-FIRST STOREFRONT (CURRENT THEME + BG)
          ============================================================ */}
      <div className="relative w-full overflow-hidden bg-[#020b06] text-white">
        {/* Fixed Silk Background + Ambient Glowing Orbs (Preserved) */}
        <div
          className={`fixed inset-0 z-0 pointer-events-none transition-opacity duration-1000 ease-out ${
            isHeroCompleted ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden={!isHeroCompleted}
        >
          <Image
            src="/images/clean-atelier-bg.jpg"
            alt="LoomLoft Luxury Silk Atelier Background"
            fill
            sizes="100vw"
            priority
            className="object-cover object-center opacity-45 brightness-90 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#020b06]/95 via-[#03130b]/75 to-[#020b06]/95" />
          <div className="absolute top-1/4 left-1/5 w-[500px] h-[500px] bg-emerald-600/15 rounded-full blur-[140px] animate-orb-1" />
          <div className="absolute bottom-1/3 right-1/4 w-[550px] h-[550px] bg-[#e5a110]/12 rounded-full blur-[160px] animate-orb-2" />
        </div>

        <div className="relative z-10">
          {/* SECTION 01: SIX MOODS. TIMELESS DRAPES. */}
          <SixMoodsSection />

          {/* SECTION 02: TRY THE LOOK. */}
          <TryTheLookSection />

          {/* SECTION 03: PICK A SILK */}
          <PickASilkSection />

          {/* SECTION 04: EVERY WEAVE, ON THE RAIL */}
          <EveryWeaveRailSection />

          {/* SECTION 05: RACK PRODUCT SPOTLIGHT */}
          <RackSpotlightSection />

          {/* SECTION 06: FEEL THE DRAPE (THE MUSE FILM) */}
          <FeelTheDrapeSection />

          {/* SECTION 07: SILK IN MOTION / MUSE REELS */}
          <SilkInMotionSection />

          {/* SECTION 08: BRIDAL COLLECTION */}
          <BridalCollectionSection />

          {/* SECTION 09: EDITORIAL TICKER */}
          <EditorialTickerSection />

          {/* SECTION 3: COMPACT SHOP BY COLLECTION GRID */}
          {collections.length > 0 && (
            <section className="py-10 sm:py-14 border-t border-white/5">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-end justify-between mb-6">
                  <div>
                    <div className="inline-flex items-center space-x-1.5 text-[#f5b92e] text-[10px] font-serif uppercase tracking-[0.22em]">
                      <Compass className="w-3.5 h-3.5" />
                      <span>Curated Guilds</span>
                    </div>
                    <h2 className="font-serif text-xl sm:text-3xl font-bold uppercase tracking-[0.12em] text-white mt-0.5">
                      SHOP BY COLLECTION
                    </h2>
                  </div>
                  <Link
                    href="/collections"
                    className="text-xs font-serif uppercase tracking-wider text-[#f5b92e] hover:text-white flex items-center gap-1"
                  >
                    <span>All Collections</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {collections.slice(0, 4).map((col) => (
                    <Link
                      key={col.id}
                      href={`/collections/${col.slug}`}
                      className="group relative rounded-2xl overflow-hidden aspect-[4/5] bg-stone-900 border border-[#e5a110]/25 hover:border-[#f5b92e]/60 glass-card transition-all"
                    >
                      <Image
                        src={resolveImageUrl(col.image)}
                        alt={col.title}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                      <div className="absolute bottom-3.5 left-3.5 right-3.5">
                        <span className="text-[9px] font-serif uppercase tracking-widest text-[#f5b92e]">
                          {col.tag}
                        </span>
                        <h3 className="font-serif text-sm sm:text-base font-bold text-white mt-0.5 line-clamp-1">
                          {col.title}
                        </h3>
                        <p className="text-[10px] text-stone-300 mt-0.5">
                          {col.itemCount} Weaves →
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 4: COMPACT FEATURED EDITION SPOTLIGHT */}
          {featuredCollection && (
            <section className="py-10 sm:py-14">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="glass-panel rounded-2xl p-5 sm:p-8 border border-[#e5a110]/30">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-5 relative aspect-[16/10] rounded-xl overflow-hidden bg-stone-900 border border-[#e5a110]/25">
                      <Image
                        src={resolveImageUrl(featuredCollection.image)}
                        alt={featuredCollection.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="lg:col-span-7 space-y-3">
                      <span className="inline-block px-3 py-1 glass-pill-gold text-[#f5b92e] text-[10px] font-serif uppercase tracking-[0.2em] rounded-full">
                        Featured Edition
                      </span>
                      <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                        {featuredCollection.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-2xl">
                        {featuredCollection.description}
                      </p>
                      <div className="pt-2 flex items-center gap-4">
                        <Link
                          href={`/collections/${featuredCollection.slug}`}
                          className="btn-loom px-6 py-2.5 bg-gradient-to-r from-[#e5a110] to-[#f5b92e] text-[#04160d] text-xs font-serif uppercase tracking-widest font-bold rounded-xl inline-flex items-center gap-2"
                        >
                          <span>Shop Edition</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href="/about"
                          className="text-xs font-serif uppercase tracking-wider text-stone-300 hover:text-[#f5b92e] underline underline-offset-4"
                        >
                          Our Guild Ethos
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 5: BRAND STORY & COMMUNITY */}
          <CustomerReviews />
        </div>
      </div>
    </div>
  );
}
