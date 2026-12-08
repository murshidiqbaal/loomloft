"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MuseReelCard from "./MuseReelCard";
import type { MuseReelItem } from "./types";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

interface MuseReelsCarouselProps {
  reels: MuseReelItem[];
}

export default function MuseReelsCarousel({ reels }: MuseReelsCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(
    reels.length >= 3 ? 2 : 0
  );
  const [isInView, setIsInView] = useState(true);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const mobileCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (reels.length === 0) return;
      const clamped = Math.max(0, Math.min(reels.length - 1, nextIndex));
      setActiveIndex(clamped);

      const mobileCard = mobileCardRefs.current[clamped];
      if (mobileCard && mobileTrackRef.current) {
        mobileCard.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    },
    [reels.length, prefersReducedMotion]
  );

  // Sync mobile scroll position to activeIndex on mount
  useEffect(() => {
    const mobileCard = mobileCardRefs.current[activeIndex];
    if (mobileCard && mobileTrackRef.current) {
      mobileCard.scrollIntoView({
        behavior: "auto",
        inline: "center",
        block: "nearest",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMobileScroll = () => {
    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
    }

    scrollRafRef.current = requestAnimationFrame(() => {
      const track = mobileTrackRef.current;
      if (!track) return;

      const trackRect = track.getBoundingClientRect();
      const centerX = trackRect.left + trackRect.width / 2;

      let closestIdx = activeIndex;
      let closestDist = Infinity;

      mobileCardRefs.current.forEach((card, idx) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const dist = Math.abs(cardCenter - centerX);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });

      if (closestIdx !== activeIndex) {
        setActiveIndex(closestIdx);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToIndex(activeIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goToIndex(activeIndex + 1);
    }
  };

  if (reels.length === 0) return null;

  return (
    <div
      ref={stageRef}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="Silk in Motion editorial reels"
      className="relative mt-10 sm:mt-14"
    >
      {/* Desktop Perspective Stage */}
      <div className="relative mx-auto hidden h-[560px] w-full max-w-6xl overflow-hidden [perspective:1400px] md:block lg:h-[620px]">
        {reels.map((reel, idx) => (
          <MuseReelCard
            key={reel.id}
            reel={reel}
            index={idx}
            isActive={idx === activeIndex}
            offset={idx - activeIndex}
            isInView={isInView}
            prefersReducedMotion={prefersReducedMotion}
            variant="desktop"
            onSelect={goToIndex}
          />
        ))}
      </div>

      {/* Mobile Swipe Stage (320px–767px) */}
      <div
        ref={mobileTrackRef}
        onScroll={handleMobileScroll}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[13vw] py-4 md:hidden"
      >
        {reels.map((reel, idx) => (
          <div
            key={reel.id}
            ref={(el) => {
              mobileCardRefs.current[idx] = el;
            }}
            className="shrink-0 snap-center"
          >
            <MuseReelCard
              reel={reel}
              index={idx}
              isActive={idx === activeIndex}
              offset={idx - activeIndex}
              isInView={isInView}
              prefersReducedMotion={prefersReducedMotion}
              variant="mobile"
              onSelect={goToIndex}
            />
          </div>
        ))}
      </div>

      {/* Subtle Editorial Progress & Accessible Controls */}
      <div className="mt-6 flex items-center justify-center gap-4 sm:mt-8">
        <button
          type="button"
          onClick={() => goToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Previous reel"
          className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#C6A15B]/35 bg-[#102A21]/60 text-[#D9BB78] transition-colors hover:border-[#D9BB78] hover:bg-[#183D32] disabled:cursor-not-allowed disabled:opacity-30 md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB78]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Reel selection">
          {reels.map((reel, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={reel.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Select reel ${idx + 1}: ${reel.title}`}
                onClick={() => goToIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB78] ${
                  isSelected
                    ? "w-7 bg-[#D9BB78]"
                    : "w-1.5 bg-[#C6A15B]/35 hover:bg-[#C6A15B]/65"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goToIndex(activeIndex + 1)}
          disabled={activeIndex === reels.length - 1}
          aria-label="Next reel"
          className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#C6A15B]/35 bg-[#102A21]/60 text-[#D9BB78] transition-colors hover:border-[#D9BB78] hover:bg-[#183D32] disabled:cursor-not-allowed disabled:opacity-30 md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB78]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
