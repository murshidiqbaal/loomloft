"use client";

import React from "react";
import { useBrandSection } from "@/lib/brand-content";
import MuseFilmHeading from "./feel-the-drape/MuseFilmHeading";
import CinematicVideo from "./feel-the-drape/CinematicVideo";
import FilmCaption from "./feel-the-drape/FilmCaption";

export default function FeelTheDrapeSection() {
  const brand = useBrandSection("section-06");
  const museFilmUrl = process.env.NEXT_PUBLIC_MUSE_FILM_URL || "";

  if (!brand.is_visible) return null;

  return (
    <section
      aria-labelledby="feel-the-drape-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#F8F5EC] py-12 sm:py-18 border-b border-[#C6A15B]/20"
    >
      <MuseFilmHeading
        eyebrow={brand.eyebrow}
        heading={brand.heading}
        description={brand.description}
        supportingText={brand.supporting_text}
        ctaLabel={brand.cta_label}
        ctaHref={brand.cta_href}
      />

      <div className="mt-8 sm:mt-10 px-4 sm:px-6 lg:px-8">
        <CinematicVideo
          videoUrl={museFilmUrl}
          posterUrl={brand.media_urls[0] || "/images/collections/kanchipuram-classics.jpg"}
        />
      </div>

      <FilmCaption />
    </section>
  );
}
