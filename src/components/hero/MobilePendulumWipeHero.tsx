"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";

export interface MobileHeroSlide {
  id: string;
  tabLabel: string;
  dotColor: string;
  bg: string;
  textColor: string;
  accentColor: string;
  line1: string;
  line2?: string;
  subtext: string;
  ctaLabel: string;
  ctaHref: string;
  tileBg: string;
  tileRing: string;
}

// ── Editable Slides Array ─────────────────────────────────────────────────────
export const MOBILE_HERO_SLIDES: MobileHeroSlide[] = [
  {
    id: "quality",
    tabLabel: "Quality",
    dotColor: "#D4AF37",
    bg: "#10251C",
    textColor: "#F3E8D2",
    accentColor: "#D4AF37",
    line1: "QUALITY",
    line2: "IN EVERY THREAD",
    subtext: "Pure handloom silks woven by India's master artisan guilds.",
    ctaLabel: "Shop New Drops",
    ctaHref: "#loom-store-start",
    tileBg: "#08140E",
    tileRing: "rgba(212, 175, 55, 0.55)",
  },
  {
    id: "heritage",
    tabLabel: "Heritage",
    dotColor: "#E8572A",
    bg: "#E8572A",
    textColor: "#141A16",
    accentColor: "#141A16",
    line1: "ROYAL",
    line2: "BANARASI",
    subtext: "40 to 180 hours of uninterrupted pit-loom craftsmanship.",
    ctaLabel: "Explore Sarees",
    ctaHref: "/products",
    tileBg: "#141A16",
    tileRing: "rgba(232, 87, 42, 0.55)",
  },
  {
    id: "silk",
    tabLabel: "Mulberry",
    dotColor: "#F4D03F",
    bg: "#1D3B2E",
    textColor: "#F4D03F",
    accentColor: "#F3E8D2",
    line1: "24K ZARI",
    line2: "LUSTER",
    subtext: "Unadulterated mulberry silk & beaten gold zari borders.",
    ctaLabel: "View Collections",
    ctaHref: "/collections",
    tileBg: "#0A1B14",
    tileRing: "rgba(244, 208, 63, 0.55)",
  },
  {
    id: "atelier",
    tabLabel: "Atelier",
    dotColor: "#D4AF37",
    bg: "#E9DFD0",
    textColor: "#10251C",
    accentColor: "#8C6D1F",
    line1: "CRAFTED",
    line2: "BY HAND",
    subtext: "Timeless heirloom weaves designed for the modern wardrobe.",
    ctaLabel: "Discover Story",
    ctaHref: "/about",
    tileBg: "#10251C",
    tileRing: "rgba(16, 37, 28, 0.45)",
  },
];

const MAX_ANGLE_DEG = 38;
const HOLD_DURATION_SEC = 1.2;
const SWING_DURATION_SEC = 1.1;
const PIVOT_Y_PX = 64;

interface MobilePendulumWipeHeroProps {
  onAnimationComplete?: (completed: boolean) => void;
}

export default function MobilePendulumWipeHero({
  onAnimationComplete,
}: MobilePendulumWipeHeroProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const nextLayerRef = useRef<HTMLDivElement>(null);
  const ropeRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<HTMLDivElement>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [nextIdx, setNextIdx] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Mutable animation state inside rAF (zero React rerenders per frame)
  const animStateRef = useRef({
    currentIdx: 0,
    nextIdx: 1,
    direction: 1 as 1 | -1, // 1: LEFT -> RIGHT (cssDeg +38 -> -38), -1: RIGHT -> LEFT (-38 -> +38)
    phase: "holding" as "holding" | "swinging" | "dragging",
    phaseElapsed: 0,
    cssDeg: MAX_ANGLE_DEG, // starts on LEFT (+38deg clockwise in CSS rotate)
    dragStartX: 0,
    dragStartDeg: MAX_ANGLE_DEG,
  });

  const onCompleteRef = useRef(onAnimationComplete);
  onCompleteRef.current = onAnimationComplete;

  // Apply rope rotation, tile counter-rotation & exact polygon clip-path
  const applyGeometry = (cssDeg: number, direction: 1 | -1, revealActive: boolean) => {
    const rope = ropeRef.current;
    const tile = tileRef.current;
    const nextLayer = nextLayerRef.current;
    const section = sectionRef.current;
    if (!rope || !tile || !nextLayer || !section) return;

    const vw = section.clientWidth || window.innerWidth;
    const vh = section.clientHeight || window.innerHeight;

    rope.style.transform = `translate3d(-50%, 0, 0) rotate(${cssDeg.toFixed(3)}deg)`;
    tile.style.transform = `translate3d(-50%, 0, 0) rotate(${(-cssDeg * 0.4).toFixed(3)}deg)`;

    // Dynamic shadow shift with swing angle
    const shadowX = (-cssDeg * 0.25).toFixed(1);
    tile.style.boxShadow = `${shadowX}px 12px 24px rgba(0,0,0,0.48)`;

    if (!revealActive) {
      nextLayer.style.clipPath = "polygon(0% 0%, 0% 0%, 0% 0%, 0% 0%)";
      return;
    }

    const rad = (cssDeg * Math.PI) / 180;
    const tan = Math.tan(rad);

    // Line through (Px = vw/2, Py = PIVOT_Y_PX) along rotated rope
    const px = vw * 0.5;
    const xTop = px + PIVOT_Y_PX * tan;
    const xBot = px - (vh - PIVOT_Y_PX) * tan;

    const xTopPct = ((xTop / vw) * 100).toFixed(3);
    const xBotPct = ((xBot / vw) * 100).toFixed(3);

    if (direction === 1) {
      // Swinging LEFT -> RIGHT: reveal NEXT on the LEFT side of the rope line
      nextLayer.style.clipPath = `polygon(-20% 0%, ${xTopPct}% 0%, ${xBotPct}% 100%, -20% 100%)`;
    } else {
      // Swinging RIGHT -> LEFT: reveal NEXT on the RIGHT side of the rope line
      nextLayer.style.clipPath = `polygon(${xTopPct}% 0%, 120% 0%, 120% 100%, ${xBotPct}% 100%)`;
    }
  };

  useEffect(() => {
    onCompleteRef.current?.(true);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      const id = window.setInterval(() => {
        setCurrentIdx((prev) => {
          const nxt = (prev + 1) % MOBILE_HERO_SLIDES.length;
          setNextIdx((nxt + 1) % MOBILE_HERO_SLIDES.length);
          return nxt;
        });
      }, 3200);
      return () => clearInterval(id);
    }

    let rafId = 0;
    let lastTs: number | null = null;

    // Eased heavy pendulum curve with subtle overshoot settle
    const easePendulum = (u: number) => {
      const base = -(Math.cos(Math.PI * u) - 1) / 2;
      const overshoot = Math.sin(Math.PI * u) * (1 - u) * 0.04;
      return Math.min(1, Math.max(0, base + overshoot));
    };

    const tick = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      // Skip DOM updates while hidden on desktop (>= 768px), resume seamlessly on resize
      if (sectionRef.current && sectionRef.current.offsetParent === null) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const st = animStateRef.current;

      if (st.phase === "holding") {
        st.phaseElapsed += dt;
        applyGeometry(st.cssDeg, st.direction, false);

        if (st.phaseElapsed >= HOLD_DURATION_SEC) {
          st.phase = "swinging";
          st.phaseElapsed = 0;
        }
      } else if (st.phase === "swinging") {
        st.phaseElapsed += dt;
        const u = Math.min(1, st.phaseElapsed / SWING_DURATION_SEC);
        const eased = easePendulum(u);

        const startDeg = st.direction === 1 ? MAX_ANGLE_DEG : -MAX_ANGLE_DEG;
        const endDeg = -startDeg;
        st.cssDeg = startDeg + (endDeg - startDeg) * eased;

        applyGeometry(st.cssDeg, st.direction, true);

        if (u >= 1) {
          // Completed sweep: NEXT becomes CURRENT
          const completedNext = st.nextIdx;
          const upcomingNext = (completedNext + 1) % MOBILE_HERO_SLIDES.length;
          st.currentIdx = completedNext;
          st.nextIdx = upcomingNext;
          st.direction = st.direction === 1 ? -1 : 1;
          st.cssDeg = endDeg;
          st.phase = "holding";
          st.phaseElapsed = 0;

          setCurrentIdx(completedNext);
          setNextIdx(upcomingNext);
          applyGeometry(st.cssDeg, st.direction, false);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    applyGeometry(MAX_ANGLE_DEG, 1, false);
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Touch / Pointer drag scrubbing on the pendulum tile
  const handlePointerDown = (e: React.PointerEvent) => {
    if (reducedMotion) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const st = animStateRef.current;
    st.phase = "dragging";
    st.dragStartX = e.clientX;
    st.dragStartDeg = st.cssDeg;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const st = animStateRef.current;
    if (st.phase !== "dragging") return;
    const vw = sectionRef.current?.clientWidth || window.innerWidth;
    const dx = e.clientX - st.dragStartX;
    // Dragging right decreases cssDeg (+38 -> -38)
    const deltaDeg = -(dx / (vw * 0.45)) * MAX_ANGLE_DEG;
    st.cssDeg = Math.max(-MAX_ANGLE_DEG, Math.min(MAX_ANGLE_DEG, st.dragStartDeg + deltaDeg));
    applyGeometry(st.cssDeg, st.direction, true);
  };

  const handlePointerUp = () => {
    const st = animStateRef.current;
    if (st.phase !== "dragging") return;
    // Resume swing toward target extreme
    const targetEnd = st.direction === 1 ? -MAX_ANGLE_DEG : MAX_ANGLE_DEG;
    const startDeg = -targetEnd;
    const progress = Math.min(
      0.95,
      Math.max(0.05, (st.cssDeg - startDeg) / (targetEnd - startDeg))
    );
    st.phase = "swinging";
    st.phaseElapsed = progress * SWING_DURATION_SEC;
  };

  // Tap category pill to jump to a slide with a pendulum swing
  const jumpToSlide = (targetIndex: number) => {
    if (reducedMotion) {
      setCurrentIdx(targetIndex);
      setNextIdx((targetIndex + 1) % MOBILE_HERO_SLIDES.length);
      return;
    }
    const st = animStateRef.current;
    if (targetIndex === st.currentIdx && st.phase === "holding") return;
    st.nextIdx = targetIndex;
    setNextIdx(targetIndex);
    if (st.phase === "holding") {
      st.phase = "swinging";
      st.phaseElapsed = 0;
    }
  };

  const scrollToStore = () => {
    const storeEl = document.getElementById("loom-store-start");
    if (storeEl) {
      storeEl.scrollIntoView({ behavior: "smooth" });
    } else if (sectionRef.current) {
      window.scrollTo({
        top: sectionRef.current.offsetTop + sectionRef.current.offsetHeight,
        behavior: "smooth",
      });
    }
  };

  const currentSlide = MOBILE_HERO_SLIDES[currentIdx];
  const nextSlide = MOBILE_HERO_SLIDES[nextIdx];

  const renderSlideContent = (slide: MobileHeroSlide) => (
    <div
      className="absolute inset-0 flex flex-col justify-between px-4 select-none"
      style={{
        backgroundColor: slide.bg,
        color: slide.textColor,
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 12px)",
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)",
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="relative w-6 h-8 shrink-0">
            <Image
              src="/logo.png"
              alt="LoomLoft"
              width={301}
              height={514}
              priority
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-serif text-xs font-bold tracking-[0.22em] uppercase">
            LOOM LOFT
          </span>
        </div>

        <Link
          href={slide.ctaHref}
          onClick={(e) => {
            if (slide.ctaHref.startsWith("#")) {
              e.preventDefault();
              scrollToStore();
            }
          }}
          className="px-3.5 py-1.5 rounded-full bg-[#09120E] text-[#F3E8D2] text-[10px] font-sans font-semibold uppercase tracking-wider shadow"
        >
          Let&apos;s talk
        </Link>
      </div>

      {/* Category Pill Nav */}
      <div className="mt-2 flex items-center justify-center z-10">
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#09120E]/90 max-w-full overflow-x-auto no-scrollbar">
          {MOBILE_HERO_SLIDES.map((tab, idx) => {
            const active = idx === currentIdx;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => jumpToSlide(idx)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-sans font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-white text-[#09120E]"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: tab.dotColor }}
                />
                <span>{tab.tabLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Huge Headline (2 lines max, crisp hard-clip) */}
      <div className="my-auto flex flex-col items-center text-center px-2 z-10">
        <h1
          className="font-serif font-black uppercase tracking-[-0.02em] leading-[0.9]"
          style={{ fontSize: "clamp(44px, 14vw, 84px)" }}
        >
          <span className="block">{slide.line1}</span>
          {slide.line2 && <span className="block">{slide.line2}</span>}
        </h1>

        <p className="mt-4 max-w-[260px] text-[11px] font-sans leading-relaxed opacity-85">
          {slide.subtext}
        </p>

        <Link
          href={slide.ctaHref}
          onClick={(e) => {
            if (slide.ctaHref.startsWith("#")) {
              e.preventDefault();
              scrollToStore();
            }
          }}
          className="mt-3 text-[11px] font-serif font-bold uppercase tracking-[0.2em] underline underline-offset-4"
          style={{ color: slide.accentColor }}
        >
          {slide.ctaLabel} →
        </Link>
      </div>

      {/* Bottom Scroll Cue */}
      <div className="flex justify-center z-10">
        <button
          type="button"
          onClick={scrollToStore}
          className="flex flex-col items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer"
          aria-label="Scroll to products"
        >
          <span className="text-[9px] font-sans uppercase tracking-[0.24em]">
            Scroll
          </span>
          <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
        </button>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      aria-label="LoomLoft Mobile Pendulum Hero"
      className="md:hidden relative w-[100vw] h-[100dvh] min-h-[100vh] overflow-hidden select-none"
    >
      {/* LAYER 1: CURRENT SLIDE */}
      <div className="absolute inset-0 z-10">{renderSlideContent(currentSlide)}</div>

      {/* LAYER 2: NEXT SLIDE (Clipped along the swinging rope line) */}
      {!reducedMotion && (
        <div
          ref={nextLayerRef}
          className="absolute inset-0 z-20 pointer-events-none will-change-[clip-path]"
          style={{ clipPath: "polygon(0% 0%, 0% 0%, 0% 0%, 0% 0%)" }}
          aria-hidden="true"
        >
          {renderSlideContent(nextSlide)}
        </div>
      )}

      {/* PENDULUM ROPE + DRAGGABLE LOGO TILE (Highest z-index) */}
      {!reducedMotion && (
        <div
          ref={ropeRef}
          className="absolute left-1/2 z-30 pointer-events-none will-change-transform"
          style={{
            top: `${PIVOT_Y_PX}px`,
            height: "78dvh",
            width: "2px",
            transformOrigin: "top center",
            transform: `translate3d(-50%, 0, 0) rotate(${MAX_ANGLE_DEG}deg)`,
          }}
        >
          {/* 1.5px dark/gold rope */}
          <div className="w-[1.5px] h-full mx-auto bg-gradient-to-b from-[#09120E] via-[#2b2412] to-[#D4AF37]" />

          {/* Draggable Rounded-Square Logo Tile at Rope End */}
          <div
            ref={tileRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute bottom-0 left-1/2 w-11 h-11 rounded-[10px] flex items-center justify-center p-1.5 pointer-events-auto touch-none cursor-grab active:cursor-grabbing will-change-transform"
            style={{
              backgroundColor: currentSlide.tileBg,
              border: `1.5px solid ${currentSlide.tileRing}`,
              transform: `translate3d(-50%, 0, 0) rotate(${(-MAX_ANGLE_DEG * 0.4).toFixed(3)}deg)`,
            }}
            aria-label="Drag pendulum logo"
          >
            <Image
              src="/logo.png"
              alt="LoomLoft Pendulum Tile"
              width={301}
              height={514}
              priority
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>
        </div>
      )}
    </section>
  );
}
