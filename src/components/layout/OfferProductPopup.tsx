"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Gift, X, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/storage/url-resolver";

interface OfferProduct {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  offerPrice: number;
  originalPrice?: number;
  badgeText: string;
  ctaLabel: string;
  ctaHref: string;
}

function getTodayStorageKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `loomloft_offer_dismissed_${y}-${m}-${d}`;
}

function getDismissedToday(): string[] {
  try {
    const raw = localStorage.getItem(getTodayStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function markDismissedToday(offerId: string) {
  try {
    const key = getTodayStorageKey();
    const existing = getDismissedToday();
    if (!existing.includes(offerId)) {
      localStorage.setItem(key, JSON.stringify([...existing, offerId]));
    }
  } catch {
    // ignore storage errors
  }
}

export default function OfferProductPopup() {
  const pathname = usePathname();
  const [offers, setOffers] = useState<OfferProduct[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    fetch("/api/offer-products", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const list: OfferProduct[] =
          data.success && Array.isArray(data.offerProducts)
            ? data.offerProducts
            : [];
        if (list.length === 0) return;

        setOffers(list);

        const dismissed = getDismissedToday();
        const firstUnseenIdx = list.findIndex((o) => !dismissed.includes(o.id));
        if (firstUnseenIdx !== -1) {
          setActiveIndex(firstUnseenIdx);
          timer = setTimeout(() => {
            if (!cancelled) setIsOpen(true);
          }, 900);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isAdminRoute]);

  if (isAdminRoute || offers.length === 0) {
    return null;
  }

  const currentOffer = offers[activeIndex] ?? offers[0];

  const handleClose = () => {
    if (currentOffer) {
      markDismissedToday(currentOffer.id);
    }
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Offer Icon right above the WhatsApp icon in the bottom-right corner */}
      <div className="fixed right-4 bottom-[86px] sm:right-5 sm:bottom-[92px] z-[9990] group">
        <span className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 rounded-full bg-[#04160d]/95 border border-[#e5a110]/40 text-[#F8F5EC] text-[10px] sm:text-xs font-serif tracking-widest uppercase whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none shadow-xl">
          Special Offer
        </span>

        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsOpen(true)}
          aria-label="View Special Offer Product"
          className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#183D32] to-[#04160d] border border-[#C6A15B] text-[#D9BB78] hover:border-[#f5b92e] shadow-[0_8px_24px_rgba(0,0,0,0.75),0_0_15px_rgba(229,161,16,0.25)] cursor-pointer transition-colors"
        >
          <Gift className="w-5 h-5 sm:w-6 sm:h-6 text-[#f5b92e]" />
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#e5a110] text-[8px] font-bold text-[#04160d] ring-2 ring-[#04160d]">
            %
          </span>
        </motion.button>
      </div>

      {/* Offer Product Modal Popup */}
      <AnimatePresence>
        {isOpen && currentOffer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[10000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#071f16] border border-[#C6A15B]/55 shadow-[0_25px_70px_rgba(0,0,0,0.85)] text-[#F8F5EC]"
            >
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close offer popup"
                className="absolute top-3.5 right-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#04160d]/85 border border-[#C6A15B]/45 text-[#E8DDC8] hover:text-white hover:border-[#f5b92e] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Offer Product Image */}
              <div className="relative aspect-[4/3] w-full bg-[#102A21]">
                <Image
                  src={resolveImageUrl(currentOffer.image)}
                  alt={currentOffer.title}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071f16] via-transparent to-black/30" />
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#04160d]/90 border border-[#C6A15B]/60 px-3 py-1 text-[10px] font-serif uppercase tracking-[0.2em] text-[#f5b92e]">
                  <Sparkles className="w-3 h-3" />
                  {currentOffer.badgeText}
                </span>
              </div>

              {/* Offer Details */}
              <div className="p-6 space-y-3">
                {currentOffer.subtitle && (
                  <p className="text-[10px] font-serif uppercase tracking-[0.22em] text-[#D9BB78]">
                    {currentOffer.subtitle}
                  </p>
                )}

                <h3 className="font-serif text-2xl font-bold text-white leading-snug">
                  {currentOffer.title}
                </h3>

                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-bold text-[#f5b92e]">
                    {formatPrice(currentOffer.offerPrice)}
                  </span>
                  {currentOffer.originalPrice &&
                    currentOffer.originalPrice > currentOffer.offerPrice && (
                      <span className="font-mono text-sm text-stone-400 line-through">
                        {formatPrice(currentOffer.originalPrice)}
                      </span>
                    )}
                </div>

                {currentOffer.description && (
                  <p className="text-xs leading-relaxed text-[#E8DDC8]/85">
                    {currentOffer.description}
                  </p>
                )}

                {offers.length > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) => (prev - 1 + offers.length) % offers.length)
                      }
                      aria-label="Previous offer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#D9BB78] hover:text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>
                    <span className="text-[10px] font-mono text-stone-400">
                      {activeIndex + 1} / {offers.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % offers.length)}
                      aria-label="Next offer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#D9BB78] hover:text-white cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="pt-2 flex items-center gap-3">
                  <Link
                    href={currentOffer.ctaHref || "/products"}
                    onClick={handleClose}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e5a110] to-[#f5b92e] px-5 py-3 text-xs font-serif font-bold uppercase tracking-widest text-[#04160d] shadow-lg hover:brightness-105 transition-all"
                  >
                    <span>{currentOffer.ctaLabel || "Explore Offer"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-xl border border-white/15 px-4 py-3 text-xs font-serif uppercase tracking-wider text-stone-300 hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
