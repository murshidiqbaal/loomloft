"use client";

import React from "react";

export default function MuseFilmHeading() {
  return (
    <div className="max-w-2xl mx-auto text-center px-5 sm:px-8">
      <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D9BB78]">
        THE BEAUTY OF HANDLOOM
      </p>

      <h2
        id="feel-the-drape-heading"
        className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[0.02em] text-[#F8F5EC] leading-[1.1]"
      >
        Feel the{" "}
        <span className="italic font-normal text-[#C6A15B]">Drape.</span>
      </h2>

      <div className="mx-auto my-3.5 h-[1px] w-14 bg-[#C6A15B]" />

      <p className="font-sans text-xs sm:text-sm text-[#E8DDC8] leading-relaxed">
        Not just a saree. An expression of movement, craftsmanship and timeless
        beauty. Experience every thread, every fold and every moment.
      </p>
    </div>
  );
}
