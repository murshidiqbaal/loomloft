"use client";

import { useMemo } from "react";
import { useStore } from "@/context/StoreContext";
import { useBrandSection } from "@/lib/brand-content";
import type { CollectionItem, Product } from "@/data/mockData";
import MuseReelsHeading from "./silk-in-motion/MuseReelsHeading";
import MuseReelsCarousel from "./silk-in-motion/MuseReelsCarousel";
import type { MuseReelItem } from "./silk-in-motion/types";

interface ReelBlueprint {
  id: string;
  title: string;
  caption: string;
  collectionName: string;
  posterUrl: string;
  posterAlt: string;
  matchKeywords: string[];
}

const REEL_BLUEPRINTS: ReelBlueprint[] = [
  {
    id: "bridal-movement",
    title: "The Bridal Movement",
    caption:
      "Lustrous wedding drapes designed to catch candlelight with every graceful step.",
    collectionName: "Bridal Heritage",
    posterUrl: "/images/collections/bridal-heritage.jpg",
    posterAlt: "Model wearing a rich red and gold LoomLoft Bridal Heritage handloom saree",
    matchKeywords: ["bridal", "wedding", "kanchipuram"],
  },
  {
    id: "celebration-in-silk",
    title: "A Celebration in Silk",
    caption:
      "Festive jewel tones and fluid pleats woven for heirloom gatherings and evening celebrations.",
    collectionName: "Festive Glow",
    posterUrl: "/images/collections/festive-glow.jpg",
    posterAlt: "LoomLoft Festive Glow handloom silk saree editorial portrait",
    matchKeywords: ["festive", "celebration", "banarasi"],
  },
  {
    id: "art-of-zari",
    title: "The Art of Zari",
    caption:
      "Metallic borders and traditional motifs framed in warm antique-gold luminosity.",
    collectionName: "Zari Collection",
    posterUrl: "/images/collections/zari-collection.jpg",
    posterAlt: "Close-up editorial portrait of LoomLoft Zari Collection silk saree",
    matchKeywords: ["zari", "gold", "temple"],
  },
  {
    id: "draped-in-tradition",
    title: "Draped in Tradition",
    caption:
      "Classic Banarasi and Kanchipuram silhouettes balancing structure with effortless poise.",
    collectionName: "Banarasi Elegance",
    posterUrl: "/images/collections/banarasi-elegance.jpg",
    posterAlt: "LoomLoft Banarasi Elegance handloom saree portrait",
    matchKeywords: ["banarasi", "tradition", "heritage"],
  },
  {
    id: "everyday-elegance",
    title: "Everyday Elegance",
    caption:
      "Breathable, softly falling weaves tailored for quiet mornings and sunlit afternoons.",
    collectionName: "Everyday Grace",
    posterUrl: "/images/collections/everyday-grace.jpg",
    posterAlt: "LoomLoft Everyday Grace handloom saree editorial portrait",
    matchKeywords: ["everyday", "cotton", "linen", "grace"],
  },
];

function findCollectionHref(
  collections: CollectionItem[],
  collectionName: string
): string {
  if (!collections || collections.length === 0) return "/collections";
  const needle = collectionName.toLowerCase();
  const match = collections.find(
    (c) =>
      c.title.toLowerCase().includes(needle) ||
      needle.includes(c.title.toLowerCase()) ||
      c.slug.toLowerCase().includes(needle.replace(/\s+/g, "-"))
  );
  return match ? `/collections/${match.slug}` : "/collections";
}

function findMatchingProduct(
  products: Product[],
  keywords: string[]
): { name: string; slug: string } | undefined {
  if (!products || products.length === 0) return undefined;

  const match = products.find((p) => {
    const haystack = `${p.name} ${p.collection ?? ""} ${p.category ?? ""} ${
      p.fabric ?? ""
    }`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw));
  });

  if (!match) return undefined;
  return { name: match.name, slug: match.slug };
}

export default function SilkInMotionSection() {
  const { products, collections } = useStore();
  const brand = useBrandSection("section-07");

  const reels: MuseReelItem[] = useMemo(
    () =>
      REEL_BLUEPRINTS.map((bp, idx) => {
        const colName = brand.collection_labels[idx] || bp.collectionName;
        const poster = brand.media_urls[idx] || bp.posterUrl;
        return {
          id: bp.id,
          title: bp.title,
          caption: bp.caption,
          collectionName: colName,
          collectionHref: findCollectionHref(collections, colName),
          posterUrl: poster,
          posterAlt: bp.posterAlt,
          productMatch: findMatchingProduct(products, bp.matchKeywords),
        };
      }),
    [products, collections, brand.collection_labels, brand.media_urls]
  );

  if (!brand.is_visible) return null;

  return (
    <section
      aria-labelledby="silk-in-motion-heading"
      className="relative overflow-x-clip bg-transparent py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <MuseReelsHeading
          eyebrow={brand.eyebrow}
          heading={brand.heading}
          description={brand.description}
          supportingText={brand.supporting_text}
          ctaLabel={brand.cta_label}
          ctaHref={brand.cta_href}
        />
        <MuseReelsCarousel reels={reels} />
      </div>
    </section>
  );
}
