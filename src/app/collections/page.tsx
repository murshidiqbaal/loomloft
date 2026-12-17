"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import ProductCard from "@/components/products/ProductCard";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { Sparkles, ArrowRight, ShoppingBag } from "lucide-react";

export default function CollectionsPage() {
  const { collections, products, catalogLoading } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = [
    "All",
    "Sarees",
    "Nightwear & Loungewear",
    "Women",
    "Festive",
    "Handloom",
  ];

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
        p.tags?.some(
          (t) =>
            t.toLowerCase().includes("night") ||
            t.toLowerCase().includes("lounge")
        ) ||
        p.name.toLowerCase().includes("nighty") ||
        p.name.toLowerCase().includes("slip")
      );
    }
    return p.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-[#020b06] text-white py-16">
      {/* Main Website Silk Atelier Background + Ambient Glowing Orbs */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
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

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full glass-pill-gold text-[#f5b92e] text-xs font-serif uppercase tracking-[0.25em] mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#f5b92e]" />
            <span>Master Weaver Archives</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-6xl font-bold uppercase tracking-[0.14em] text-white">
            THE COLLECTIONS
          </h1>
          <p className="mt-4 text-sm sm:text-base text-stone-300 font-sans leading-relaxed">
            Curated archives of sovereign handloom textiles grouped by origin
            guild, botanical dye philosophies, and royal court weaves.
          </p>
        </div>

        {/* Collections Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {collections.map((col, idx) => (
            <Link
              key={col.id}
              href={`/collections/${col.slug}`}
              className="group relative rounded-3xl overflow-hidden aspect-[4/3] bg-stone-900 shadow-2xl border border-[#e5a110]/25 hover:border-[#f5b92e]/60 glass-card block transition-all"
            >
              <Image
                src={resolveImageUrl(col.image)}
                alt={col.title}
                fill
                priority={idx < 2}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

              <div className="absolute top-5 left-5">
                <span className="px-3.5 py-1.5 bg-[#072618]/90 text-[#f5b92e] text-[10px] font-serif uppercase tracking-widest rounded-full border border-[#e5a110]/40 shadow-lg">
                  {col.tag}
                </span>
              </div>

              <div className="absolute bottom-5 left-5 right-5 text-white">
                <span className="text-xs font-serif uppercase tracking-widest text-[#f5b92e]">
                  {col.subtitle}
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
                  {col.title}
                </h2>
                <p className="text-xs text-stone-300 font-sans mt-2 line-clamp-2 max-w-md leading-relaxed">
                  {col.description}
                </p>

                <div className="mt-4 flex items-center space-x-2 text-xs font-serif uppercase tracking-widest text-[#e5a110] group-hover:text-white transition-colors">
                  <span>Explore Collection ({col.itemCount} Weaves)</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Products Section */}
        <section className="mt-20 pt-14 border-t border-white/10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full glass-pill-gold text-[#f5b92e] text-[10px] font-serif uppercase tracking-[0.22em] mb-2">
                <Sparkles className="w-3 h-3 text-[#f5b92e]" />
                <span>Shop Curated Weaves</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-[0.12em] text-white">
                ALL COLLECTION PRODUCTS
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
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

          {catalogLoading && products.length === 0 ? (
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[3/4] rounded-2xl glass-panel animate-pulse border border-white/10"
                />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {filteredProducts.map((product, idx) => (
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
                No Products Found
              </h3>
              <p className="text-xs text-stone-400 mt-1 max-w-md mx-auto">
                No weaves matched this filter. Try another category or view all products.
              </p>
              {selectedCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#e5a110] to-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  <span>Show All Products</span>
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
