"use client";

import React from "react";

interface PickASilkHeadingProps {
  visible: boolean;
}

export default function PickASilkHeading({ visible }: PickASilkHeadingProps) {
  return (
    <div
      className={`px-5 sm:px-8 max-w-2xl mx-auto text-center transition-all duration-700 ease-out motion-reduce:transition-none ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
        THE ART OF HANDLOOM
      </p>

      <h2
        id="pick-a-silk-heading"
        className="mt-1.5 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.03em] text-[#F8F5EC] leading-[1.08]"
      >
        PICK A{" "}
        <span className="italic font-normal text-[#C6A15B]">SILK.</span>
      </h2>

      <p className="mt-2.5 font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed max-w-md mx-auto">
        Every weave has a story. Explore the colours, textures and
        craftsmanship that make every silk unique.
      </p>

      <p className="mt-2 font-sans text-[9px] sm:text-[10px] uppercase tracking-[0.24em] text-[#D9BB78]/85 font-semibold">
        SWIPE TO EXPLORE · TAP TO DISCOVER
      </p>
    </div>
  );
}
