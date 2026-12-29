"use client";

import React from "react";
import Link from "next/link";

interface PickASilkHeadingProps {
  visible: boolean;
  eyebrow?: string;
  heading?: string;
  description?: string;
  supportingText?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export default function PickASilkHeading({
  visible,
  eyebrow = "THE ART OF HANDLOOM",
  heading = "Every Silk Has a Story.",
  description = "Feel the richness of silk. Discover intricate weaves, beautiful colours and details shaped by the art of handloom.",
  supportingText = "Find the weave that speaks to you.",
  ctaLabel = "FIND YOUR SILK",
  ctaHref = "/products",
}: PickASilkHeadingProps) {
  return (
    <div
      className={`px-5 sm:px-8 max-w-2xl mx-auto text-center transition-all duration-700 ease-out motion-reduce:transition-none ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
        {eyebrow}
      </p>

      <h2
        id="pick-a-silk-heading"
        className="mt-1.5 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.03em] text-[#F8F5EC] leading-[1.08]"
      >
        {heading}
      </h2>

      <p className="mt-2.5 font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed max-w-md mx-auto">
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

      <p className="mt-3 font-sans text-[9px] sm:text-[10px] uppercase tracking-[0.24em] text-[#D9BB78]/85 font-semibold">
        SWIPE TO EXPLORE · TAP TO DISCOVER
      </p>
    </div>
  );
}
