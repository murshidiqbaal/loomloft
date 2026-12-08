"use client";

import React from "react";

export default function FilmCaption() {
  return (
    <div className="mt-5 px-5 sm:px-8 max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-center sm:text-left">
      <div className="flex items-center justify-center sm:justify-start gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#C6A15B]">
          CHAPTER 06
        </span>
        <span className="h-[1px] w-6 bg-[#C6A15B]/60" aria-hidden="true" />
        <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D9BB78]">
          THE MUSE FILM
        </span>
      </div>

      <p className="font-serif italic text-sm sm:text-base text-[#E8DDC8]">
        &ldquo;Woven to move. Made to be remembered.&rdquo;
      </p>
    </div>
  );
}
