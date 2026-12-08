"use client";

import React from "react";
import MuseFilmHeading from "./feel-the-drape/MuseFilmHeading";
import CinematicVideo from "./feel-the-drape/CinematicVideo";
import FilmCaption from "./feel-the-drape/FilmCaption";

export default function FeelTheDrapeSection() {
  const museFilmUrl = process.env.NEXT_PUBLIC_MUSE_FILM_URL || "";

  return (
    <section
      aria-labelledby="feel-the-drape-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#F8F5EC] py-12 sm:py-18 border-b border-[#C6A15B]/20"
    >
      <MuseFilmHeading />

      <div className="mt-8 sm:mt-10 px-4 sm:px-6 lg:px-8">
        <CinematicVideo
          videoUrl={museFilmUrl}
          posterUrl="/images/collections/kanchipuram-classics.jpg"
        />
      </div>

      <FilmCaption />
    </section>
  );
}
