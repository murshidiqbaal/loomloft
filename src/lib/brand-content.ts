"use client";

import { useEffect, useState } from "react";

export type BrandSectionKey =
  | "section-01"
  | "section-02"
  | "section-03"
  | "section-04"
  | "section-05"
  | "section-06"
  | "section-07"
  | "section-08"
  | "section-09"
  | "brand-intro";

export interface BrandSectionRecord {
  section_key: BrandSectionKey;
  section_number: number;
  title: string;
  eyebrow: string;
  heading: string;
  description: string;
  supporting_text: string;
  cta_label: string;
  cta_href: string;
  media_urls: string[];
  collection_labels: string[];
  is_visible: boolean;
  display_order: number;
  status: "DRAFT" | "PUBLISHED";
  draft_data?: Partial<BrandSectionRecord> | null;
  updated_at?: string;
}

export const DEFAULT_BRAND_SECTIONS: Record<BrandSectionKey, BrandSectionRecord> = {
  "section-01": {
    section_key: "section-01",
    section_number: 1,
    title: "Six Moods",
    eyebrow: "THE LOOMLOFT COLLECTIONS",
    heading: "A Weave for Every You.",
    description:
      "Every occasion has a feeling. Every feeling deserves a beautiful drape. Discover handloom collections that bring tradition and personal style together.",
    supporting_text: "",
    cta_label: "EXPLORE COLLECTIONS",
    cta_href: "/collections",
    media_urls: [
      "/images/collections/bridal-heritage.jpg",
      "/images/collections/kanchipuram-classics.jpg",
      "/images/collections/banarasi-elegance.jpg",
      "/images/collections/festive-glow.jpg",
      "/images/collections/zari-collection.jpg",
      "/images/collections/everyday-grace.jpg",
    ],
    collection_labels: [
      "The Bridal Edit",
      "Kanchipuram Heritage",
      "Banarasi Stories",
      "Festive Radiance",
      "The Zari Edit",
      "Everyday Elegance",
    ],
    is_visible: true,
    display_order: 1,
    status: "PUBLISHED",
  },
  "section-02": {
    section_key: "section-02",
    section_number: 2,
    title: "Try the Look",
    eyebrow: "STYLED HEAD TO TOE",
    heading: "An Entire Look. One Beautiful Story.",
    description:
      "Some things are simply better together. Explore thoughtfully styled looks and discover the little details that make an outfit unforgettable.",
    supporting_text:
      "From the drape to the finishing touches, find everything that completes your look.",
    cta_label: "DISCOVER THE LOOK",
    cta_href: "/collections",
    media_urls: [
      "/images/collections/bridal-heritage.jpg",
      "/images/collections/kanchipuram-classics.jpg",
      "/images/collections/banarasi-elegance.jpg",
    ],
    collection_labels: [],
    is_visible: true,
    display_order: 2,
    status: "PUBLISHED",
  },
  "section-03": {
    section_key: "section-03",
    section_number: 3,
    title: "Pick a Silk",
    eyebrow: "THE ART OF HANDLOOM",
    heading: "Every Silk Has a Story.",
    description:
      "Feel the richness of silk. Discover intricate weaves, beautiful colours and details shaped by the art of handloom.",
    supporting_text: "Find the weave that speaks to you.",
    cta_label: "FIND YOUR SILK",
    cta_href: "/products",
    media_urls: [],
    collection_labels: [],
    is_visible: true,
    display_order: 3,
    status: "PUBLISHED",
  },
  "section-04": {
    section_key: "section-04",
    section_number: 4,
    title: "Every Weave, on the Rail",
    eyebrow: "THE LOOMLOFT RAIL",
    heading: "A Little Something in Every Thread.",
    description:
      "From delicate textures to statement-making borders, explore a collection where every saree has its own character.",
    supporting_text:
      "Browse by colour, craft, occasion and the feeling you want to wear.",
    cta_label: "EXPLORE THE RAIL",
    cta_href: "/products",
    media_urls: [],
    collection_labels: [],
    is_visible: true,
    display_order: 4,
    status: "PUBLISHED",
  },
  "section-05": {
    section_key: "section-05",
    section_number: 5,
    title: "Rack Product Spotlight",
    eyebrow: "CURATED SPOTLIGHT",
    heading: "Made to Be Remembered.",
    description:
      "Some details catch your eye. Others stay with you forever. Explore carefully selected sarees where colour, texture and craftsmanship come together.",
    supporting_text: "A closer look at the beauty woven into every drape.",
    cta_label: "DISCOVER THE DETAILS",
    cta_href: "/products",
    media_urls: [
      "/images/collections/zari-collection.jpg",
      "/images/collections/kanchipuram-classics.jpg",
    ],
    collection_labels: [],
    is_visible: true,
    display_order: 5,
    status: "PUBLISHED",
  },
  "section-06": {
    section_key: "section-06",
    section_number: 6,
    title: "Feel the Drape",
    eyebrow: "THE BEAUTY OF HANDLOOM",
    heading: "Not Just Worn. Felt.",
    description:
      "The gentle fall of silk. The quiet shimmer of zari. The movement of a drape that carries a story. Experience the beauty of handloom beyond the frame.",
    supporting_text: "Let the fabric speak for itself.",
    cta_label: "EXPERIENCE THE FILM",
    cta_href: "/collections",
    media_urls: ["/images/collections/bridal-heritage.jpg"],
    collection_labels: [],
    is_visible: true,
    display_order: 6,
    status: "PUBLISHED",
  },
  "section-07": {
    section_key: "section-07",
    section_number: 7,
    title: "Silk in Motion",
    eyebrow: "LOOMLOFT EDITORIAL",
    heading: "See the Beauty in Motion.",
    description:
      "A saree is more than a still photograph. Watch every fold, every flowing edge and every little detail come alive.",
    supporting_text: "A closer look at the way beautiful silk moves.",
    cta_label: "WATCH THE STORIES",
    cta_href: "/collections",
    media_urls: [
      "/images/collections/bridal-heritage.jpg",
      "/images/collections/festive-glow.jpg",
      "/images/collections/zari-collection.jpg",
      "/images/collections/banarasi-elegance.jpg",
      "/images/collections/everyday-grace.jpg",
    ],
    collection_labels: [
      "The Bridal Edit",
      "Festive Radiance",
      "The Zari Edit",
      "Banarasi Stories",
      "Everyday Elegance",
    ],
    is_visible: true,
    display_order: 7,
    status: "PUBLISHED",
  },
  "section-08": {
    section_key: "section-08",
    section_number: 8,
    title: "Bridal Collection",
    eyebrow: "THE BRIDAL ARCHIVE",
    heading: "For the Moments That Last Forever.",
    description:
      "Some moments become memories for a lifetime. Make yours even more beautiful with timeless bridal silks, rich colours and exquisite traditional details.",
    supporting_text: "For beginnings, blessings and everything unforgettable.",
    cta_label: "EXPLORE THE BRIDAL EDIT",
    cta_href: "/collections/bridal-heritage",
    media_urls: ["/images/collections/bridal-heritage.jpg"],
    collection_labels: [],
    is_visible: true,
    display_order: 8,
    status: "PUBLISHED",
  },
  "section-09": {
    section_key: "section-09",
    section_number: 9,
    title: "Editorial Ticker",
    eyebrow: "LOOMLOFT",
    heading: "Editorial Ticker",
    description: "",
    supporting_text: "",
    cta_label: "",
    cta_href: "",
    media_urls: [],
    collection_labels: [
      "WOVEN WITH HERITAGE",
      "ROOTED IN TRADITION",
      "MADE FOR EVERY MOMENT",
      "THE BEAUTY OF HANDLOOM",
      "ELEGANCE THAT ENDURES",
      "EVERY THREAD TELLS A STORY",
    ],
    is_visible: true,
    display_order: 9,
    status: "PUBLISHED",
  },
  "brand-intro": {
    section_key: "brand-intro",
    section_number: 10,
    title: "Brand Introduction",
    eyebrow: "QUALITY IN EVERY THREAD",
    heading: "Tradition, Woven into Tomorrow.",
    description:
      "LOOMLOFT celebrates the beauty of Indian handloom through thoughtfully selected sarees, timeless designs and the stories behind every weave. We believe quality is not just something you see. It is something you feel, cherish and carry forward.",
    supporting_text: "",
    cta_label: "OUR STORY",
    cta_href: "/about",
    media_urls: [],
    collection_labels: ["Authenticity", "Quality", "Elegance", "Heritage"],
    is_visible: true,
    display_order: 10,
    status: "PUBLISHED",
  },
};

let cachedSections: Record<BrandSectionKey, BrandSectionRecord> | null = null;
let inflightPromise: Promise<Record<BrandSectionKey, BrandSectionRecord>> | null = null;

async function loadBrandSections(): Promise<Record<BrandSectionKey, BrandSectionRecord>> {
  if (cachedSections) return cachedSections;
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch("/api/brand-sections", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      const merged = { ...DEFAULT_BRAND_SECTIONS };
      if (data.success && Array.isArray(data.sections)) {
        for (const sec of data.sections as BrandSectionRecord[]) {
          if (sec.section_key && merged[sec.section_key]) {
            merged[sec.section_key] = { ...merged[sec.section_key], ...sec };
          }
        }
      }
      cachedSections = merged;
      return merged;
    })
    .catch(() => DEFAULT_BRAND_SECTIONS)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function invalidateBrandSectionsCache() {
  cachedSections = null;
}

export function useBrandSection(key: BrandSectionKey): BrandSectionRecord {
  const [section, setSection] = useState<BrandSectionRecord>(
    () => cachedSections?.[key] || DEFAULT_BRAND_SECTIONS[key]
  );

  useEffect(() => {
    let mounted = true;
    loadBrandSections().then((all) => {
      if (mounted && all[key]) {
        setSection(all[key]);
      }
    });
    return () => {
      mounted = false;
    };
  }, [key]);

  return section;
}
