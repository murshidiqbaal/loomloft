import Link from "next/link";

interface MuseReelsHeadingProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
  supportingText?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export default function MuseReelsHeading({
  eyebrow = "LOOMLOFT EDITORIAL",
  heading = "See the Beauty in Motion.",
  description = "A saree is more than a still photograph. Watch every fold, every flowing edge and every little detail come alive.",
  supportingText = "A closer look at the way beautiful silk moves.",
  ctaLabel = "WATCH THE STORIES",
  ctaHref = "/collections",
}: MuseReelsHeadingProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C6A15B] sm:text-xs">
        {eyebrow}
      </p>

      <h2
        id="silk-in-motion-heading"
        className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#F8F5EC] sm:mt-4 sm:text-5xl lg:text-[3.25rem]"
      >
        {heading}
      </h2>

      <div
        aria-hidden="true"
        className="mx-auto mt-4 h-px w-12 bg-gradient-to-r from-transparent via-[#C6A15B]/75 to-transparent sm:mt-5 sm:w-16"
      />

      <p className="mt-4 text-sm leading-relaxed text-[#E8DDC8]/85 sm:mt-5 sm:text-base sm:leading-relaxed">
        {description}
      </p>

      {supportingText && (
        <p className="mt-2 text-xs italic text-[#D9BB78]/90">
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

      <p className="mt-5 inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.26em] text-[#D9BB78]/80 sm:mt-6 sm:text-[11px]">
        <span aria-hidden="true" className="h-px w-4 bg-[#C6A15B]/60" />
        SWIPE TO DISCOVER
        <span aria-hidden="true" className="h-px w-4 bg-[#C6A15B]/60" />
      </p>
    </div>
  );
}
