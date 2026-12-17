"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import ProductCard from "@/components/products/ProductCard";
import { resolveImageUrl } from "@/lib/storage/url-resolver";
import { ChevronRight, ArrowLeft } from "lucide-react";

export default function CollectionDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { collections, products, catalogLoading } = useStore();

  const collection = collections.find((c) => c.slug === slug || c.id === slug);

  const backgroundLayer = (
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
  );

  if (!collection && catalogLoading) {
    return (
      <div className="relative w-full min-h-screen overflow-hidden bg-[#020b06] text-white py-24 text-center">
        {backgroundLayer}
        <p className="relative z-10 font-serif text-sm uppercase tracking-[0.2em] text-stone-300">
          Loading collection...
        </p>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="relative w-full min-h-screen overflow-hidden bg-[#020b06] text-white py-24 text-center">
        {backgroundLayer}
        <div className="relative z-10">
          <h2 className="font-serif text-2xl font-bold text-white">
            Collection not found
          </h2>
          <Link
            href="/collections"
            className="mt-4 inline-block text-xs font-serif underline text-[#f5b92e]"
          >
            View All Collections
          </Link>
        </div>
      </div>
    );
  }

  // Match products by collection or title
  const matchingProducts = products.filter(
    (p) =>
      p.collection.toLowerCase() === collection.title.toLowerCase() ||
      collection.slug.includes(p.collection.toLowerCase().replace(/\s+/g, "-")) ||
      p.collection.toLowerCase().includes(collection.title.toLowerCase())
  );

  const displayProducts =
    matchingProducts.length > 0 ? matchingProducts : products.slice(0, 4);

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-[#020b06] text-white pb-20">
      {backgroundLayer}

      <div className="relative z-10">
        {/* Hero Banner for Collection */}
        <div className="relative min-h-[50vh] flex items-end bg-[#072618]/60 text-white overflow-hidden py-16 border-b border-white/10">
          <Image
            src={resolveImageUrl(collection.image)}
            alt={collection.title}
            fill
            priority
            className="object-cover opacity-40 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#020b06] via-[#072618]/70 to-transparent" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="flex items-center space-x-2 text-xs font-serif uppercase tracking-widest text-stone-300 mb-4">
              <Link href="/" className="hover:text-[#e5a110]">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link href="/collections" className="hover:text-[#e5a110]">
                Collections
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[#f5b92e] font-bold">
                {collection.title}
              </span>
            </div>

            <span className="px-3.5 py-1.5 bg-[#0d3824] text-[#f5b92e] text-[10px] font-serif uppercase tracking-widest rounded-full border border-[#e5a110]/40">
              {collection.tag}
            </span>

            <h1 className="font-serif text-3xl sm:text-5xl font-bold uppercase tracking-[0.12em] mt-3 max-w-3xl">
              {collection.title}
            </h1>

            <p className="mt-3 text-sm sm:text-base text-stone-300 font-sans max-w-2xl leading-relaxed">
              {collection.description}
            </p>
          </div>
        </div>

        {/* Products Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          <div className="flex items-center justify-between pb-6 border-b border-white/10 mb-8">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                Artisan Weaves in This Edition
              </h2>
              <p className="text-xs text-stone-400 font-sans mt-0.5">
                Showing {displayProducts.length} authenticated handloom creations
              </p>
            </div>

            <Link
              href="/collections"
              className="text-xs font-serif uppercase tracking-widest text-[#f5b92e] hover:text-white font-semibold flex items-center space-x-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Collections</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {displayProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="glass"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
