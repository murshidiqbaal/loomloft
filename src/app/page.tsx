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
import StyleFinderQuiz from "@/components/interactive/StyleFinderQuiz";
import ProductCard from "@/components/products/ProductCard";
import BehindTheLoom from "@/components/social/BehindTheLoom";
import InstagramGrid from "@/components/social/InstagramGrid";
import CommunityUGC from "@/components/social/CommunityUGC";
import CustomerReviews from "@/components/social/CustomerReviews";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { Sparkles, ArrowRight, Compass, ShoppingBag } from "lucide-react";

export default function HomePage() {
  const { products, collections } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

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

  const categories = ["All", "Sarees", "Nightwear & Loungewear", "Women", "Festive", "Handloom"];

  const filteredProducts = products.filter((p) => {
    if (selectedCategory === "All") return true;
    if (selectedCategory === "Sarees") {
      return (
        p.tags?.some((t) => t.toLowerCase().includes("saree")) ||
        p.name.toLowerCase().includes("saree")
      );
    }
    if (selectedCategory === "Nightwear & Loungewear") {
      return (
        p.tags?.some((t) => t.toLowerCase().includes("night") || t.toLowerCase().includes("lounge")) ||
        p.name.toLowerCase().includes("nighty") ||
        p.name.toLowerCase().includes("slip")
      );
    }
    return p.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const bestSellers = products.filter((p) => p.isBestSeller || p.isFeatured);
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

          {/* SECTION 1: PRIORITY PRODUCT CATALOGUE (SHOPIFY GRID) */}
          <section id="loom-store-start" className="pt-12 pb-10 sm:pt-16 sm:pb-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {/* Compact Storefront Header + Category Pills */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-white/10">
                <div>
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full glass-pill-gold text-[#f5b92e] text-[10px] font-serif uppercase tracking-[0.22em] mb-2">
                    <Sparkles className="w-3 h-3 text-[#f5b92e]" />
                    <span>Shop Curated Weaves</span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-[0.12em] text-white">
                    FEATURED PRODUCTS
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-serif uppercase tracking-wider transition-all cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-gradient-to-r from-[#e5a110] to-[#f5b92e] text-[#04160d] font-bold shadow"
                          : "glass-pill text-stone-300 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                  <Link
                    href="/products"
                    className="ml-1 px-3 py-1.5 text-[11px] font-serif uppercase tracking-wider text-[#f5b92e] hover:text-white flex items-center gap-1"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* High-Density Shopify Product Grid */}
              {filteredProducts.length > 0 ? (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                  {filteredProducts.slice(0, 10).map((product, idx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      priority={idx < 4}
                      variant="glass"
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-8 glass-panel rounded-2xl p-10 text-center border border-[#e5a110]/25">
                  <ShoppingBag className="w-8 h-8 text-[#f5b92e] mx-auto mb-3 opacity-80" />
                  <h3 className="font-serif text-lg font-bold text-white">
                    No Products Listed Yet
                  </h3>
                  <p className="text-xs text-stone-400 mt-1 max-w-md mx-auto">
                    Our master weavers are preparing new handloom sarees, silk nightwear, and curated weaves. Explore our collections in the meantime.
                  </p>
                  {collections.length > 0 && (
                    <Link
                      href="/collections"
                      className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#e5a110] to-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl"
                    >
                      <span>Explore Collections</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              )}

              {filteredProducts.length > 10 && (
                <div className="text-center mt-8">
                  <Link
                    href="/products"
                    className="btn-loom inline-flex items-center space-x-2 px-7 py-3 glass-panel hover:bg-[#072618] text-[#f5b92e] border border-[#e5a110]/35 rounded-xl text-xs font-serif uppercase tracking-widest font-semibold transition-all"
                  >
                    <span>Shop All {filteredProducts.length} Products</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* SECTION 2: BEST SELLERS & SIGNATURE PIECES */}
          {bestSellers.length > 0 && (
            <section className="py-10 sm:py-12 border-t border-white/5">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-end justify-between mb-6">
                  <div>
                    <span className="text-[10px] font-serif uppercase tracking-[0.22em] text-[#f5b92e]">
                      Most Loved Weaves
                    </span>
                    <h2 className="font-serif text-xl sm:text-3xl font-bold uppercase tracking-[0.12em] text-white mt-0.5">
                      BEST SELLERS
                    </h2>
                  </div>
                  <Link
                    href="/products?filter=new"
                    className="text-xs font-serif uppercase tracking-wider text-[#f5b92e] hover:text-white flex items-center gap-1"
                  >
                    <span>Shop All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                  {bestSellers.slice(0, 5).map((product) => (
                    <ProductCard key={product.id} product={product} variant="glass" />
                  ))}
                </div>
              </div>
            </section>
          )}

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
          <StyleFinderQuiz />
          <CommunityUGC />
          <BehindTheLoom />
          <InstagramGrid />
          <CustomerReviews />
        </div>
      </div>
    </div>
  );
}
