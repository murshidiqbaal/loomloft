"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { Home, Grid, ShoppingBag, Package, User } from "lucide-react";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { cart, isDeliveryProfileComplete } = useStore();
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY <= 24) {
        setVisible(true);
      } else if (currentY > lastScrollY.current + 6) {
        // Scrolling down -> hide bottom bar
        setVisible(false);
      } else if (currentY < lastScrollY.current - 6) {
        // Scrolling up -> show bottom bar
        setVisible(true);
      }
      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Hide on admin routes
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const navItems = [
    { label: "Home", href: "/", icon: Home, match: (p: string) => p === "/" },
    {
      label: "Collections",
      href: "/collections",
      icon: Grid,
      match: (p: string) => p.startsWith("/collections"),
    },
    {
      label: "Cart",
      href: "/cart",
      icon: ShoppingBag,
      badge: totalCartCount,
      match: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout"),
    },
    {
      label: "Orders",
      href: "/account/orders",
      icon: Package,
      match: (p: string) => p.startsWith("/account/orders"),
    },
    {
      label: "Account",
      href: "/account",
      icon: User,
      alertDot: !isDeliveryProfileComplete,
      match: (p: string) => p === "/account",
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className={`md:hidden fixed bottom-0 inset-x-0 z-50 transition-transform duration-300 ease-out will-change-transform ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-3 mb-2.5 rounded-2xl bg-[#072618]/92 backdrop-blur-xl border border-[#e5a110]/30 shadow-[0_-4px_24px_rgba(0,0,0,0.65)]">
        <div className="grid grid-cols-5 items-center h-14">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname || "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 transition-colors ${
                  active ? "text-[#f5b92e]" : "text-stone-300 hover:text-white"
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#e5a110] text-[#04160d] text-[9px] font-mono font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                  {item.alertDot && (
                    <span
                      className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-[#072618]"
                      title="Complete delivery details"
                    />
                  )}
                </div>
                <span className="text-[9px] font-serif uppercase tracking-wider font-semibold leading-none mt-0.5">
                  {item.label}
                </span>
                {active && (
                  <span className="w-4 h-[2px] rounded-full bg-[#f5b92e] mt-0.5" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
