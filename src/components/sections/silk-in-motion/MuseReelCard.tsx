"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import ReelMedia from "./ReelMedia";
import ReelCaption from "./ReelCaption";
import type { MuseReelItem } from "./types";

interface MuseReelCardProps {
  reel: MuseReelItem;
  index: number;
  isActive: boolean;
  offset: number;
  isInView: boolean;
  prefersReducedMotion: boolean;
  variant: "desktop" | "mobile";
  onSelect: (index: number) => void;
}

function getPerspectiveStyle(offset: number, prefersReducedMotion: boolean) {
  const abs = Math.abs(offset);

  if (abs > 2) {
    return {
      transform: `translate(-50%, -50%) translateX(${offset * 190}px) scale(0.68)`,
      opacity: 0,
      zIndex: 0,
      pointerEvents: "none" as const,
    };
  }

  if (offset === 0) {
    return {
      transform: "translate(-50%, -50%) translateX(0px) scale(1) rotateY(0deg)",
      opacity: 1,
      zIndex: 30,
      pointerEvents: "auto" as const,
    };
  }

  if (abs === 1) {
    const sign = offset > 0 ? 1 : -1;
    const translateX = sign * 245;
    const rotateY = prefersReducedMotion ? 0 : sign * -9;
    const rotateZ = prefersReducedMotion ? 0 : sign * 1.5;
    return {
      transform: `translate(-50%, -50%) translateX(${translateX}px) scale(0.84) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
      opacity: 0.78,
      zIndex: 20,
      pointerEvents: "auto" as const,
    };
  }

  // abs === 2
  const sign = offset > 0 ? 1 : -1;
  const translateX = sign * 430;
  const rotateY = prefersReducedMotion ? 0 : sign * -14;
  const rotateZ = prefersReducedMotion ? 0 : sign * 2.5;
  return {
    transform: `translate(-50%, -50%) translateX(${translateX}px) scale(0.7) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
    opacity: 0.44,
    zIndex: 10,
    pointerEvents: "auto" as const,
  };
}

export default function MuseReelCard({
  reel,
  index,
  isActive,
  offset,
  isInView,
  prefersReducedMotion,
  variant,
  onSelect,
}: MuseReelCardProps) {
  const router = useRouter();
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pointerStartRef.current) {
      const dx = Math.abs(e.clientX - pointerStartRef.current.x);
      const dy = Math.abs(e.clientY - pointerStartRef.current.y);
      if (dx > 8 || dy > 8) {
        return;
      }
    }
    if (isActive && !reel.videoUrl) {
      router.push(reel.collectionHref);
      return;
    }
    onSelect(index);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (isActive && !reel.videoUrl) {
        router.push(reel.collectionHref);
        return;
      }
      onSelect(index);
    }
  };

  const perspectiveStyle =
    variant === "desktop"
      ? getPerspectiveStyle(offset, prefersReducedMotion)
      : undefined;

  return (
    <div
      role="button"
      tabIndex={variant === "desktop" && Math.abs(offset) > 2 ? -1 : 0}
      aria-pressed={isActive}
      aria-label={`${reel.title} — ${reel.collectionName}`}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={perspectiveStyle}
      className={[
        "group relative flex aspect-[9/16] flex-col justify-end overflow-hidden rounded-[24px] border bg-[#102A21] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB78]",
        prefersReducedMotion
          ? "transition-none"
          : "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isActive
          ? "border-[#C6A15B]/75 shadow-[0_26px_65px_rgba(0,0,0,0.62)]"
          : "border-[#C6A15B]/30 shadow-[0_14px_35px_rgba(0,0,0,0.45)] hover:border-[#C6A15B]/55",
        variant === "desktop"
          ? "absolute left-1/2 top-1/2 w-[300px] cursor-pointer lg:w-[330px]"
          : "w-[74vw] max-w-[310px] shrink-0 snap-center cursor-pointer",
      ].join(" ")}
    >
      {/* Thin inner antique-gold hairline frame */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[6px] z-10 rounded-[19px] border transition-opacity duration-300 ${
          isActive
            ? "border-[#D9BB78]/35 opacity-100"
            : "border-[#C6A15B]/15 opacity-60"
        }`}
      />

      {/* Editorial reel number badge (top-left) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2">
        <span className="rounded-full border border-[#C6A15B]/40 bg-[#102A21]/70 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.2em] text-[#D9BB78] backdrop-blur-sm">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <ReelMedia
        title={reel.title}
        posterUrl={reel.posterUrl}
        posterAlt={reel.posterAlt}
        videoUrl={reel.videoUrl}
        isActive={isActive}
        isInView={isInView}
        prefersReducedMotion={prefersReducedMotion}
        isPriority={index === 0}
      />

      <ReelCaption reel={reel} isActive={isActive} />
    </div>
  );
}
