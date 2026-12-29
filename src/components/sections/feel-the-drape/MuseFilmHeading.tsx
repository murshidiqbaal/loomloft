"use client";

import React from "react";
import Link from "next/link";

interface MuseFilmHeadingProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
  supportingText?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export default function MuseFilmHeading({
  eyebrow = "THE BEAUTY OF HANDLOOM",
  heading = "Not Just Worn. Felt.",
  description = "The gentle fall of silk. The quiet shimmer of zari. The movement of a drape that carries a story. Experience the beauty of handloom beyond the frame.",
  supportingText = "Let the fabric speak for itself.",
  ctaLabel = "EXPERIENCE THE FILM",
  ctaHref = "/collections",
}: MuseFilmHeadingProps) {
  return (
    <div className="max-w-2xl mx-auto text-center px-5 sm:px-8">
      <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
        {eyebrow}
      </p>

      <h2
        id="feel-the-drape-heading"
        className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.02em] text-[#F8F5EC] leading-[1.1]"
      >
        {heading}
      </h2>

      <div className="mx-auto my-3.5 h-[1px] w-14 bg-[#C6A15B]" />

      <p className="font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed">
        {description}
      </p>

      {supportingText && (
        <p className="mt-2 font-sans text-xs italic text-[#D9BB78]/90">
          {supportingText}
        </p>
      )}

      {ctaLabel && (
        <div className="mt-4">
          <Link
            href={ctaHref}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#C6A15B]/55 text-[10px] sm:text-[11px] font-serif uppercase tracking-[0.22em] text-[#D9BB78] hover:bg-[#183D32]/60 hover:text-[#F8F5EC] transition-colors"
          >
            <span>{ctaLabel}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
