import CartDrawer from "@/components/cart/CartDrawer";
import CustomCursor from "@/components/layout/CustomCursor";
import Footer from "@/components/layout/Footer";
import LoadingScreen from "@/components/layout/LoadingScreen";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import Navbar from "@/components/layout/Navbar";
import Toast from "@/components/layout/Toast";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import OfferProductPopup from "@/components/layout/OfferProductPopup";
import ProductQuickViewModal from "@/components/products/ProductQuickViewModal";
import SearchOverlay from "@/components/search/SearchOverlay";
import { StoreProvider } from "@/context/StoreContext";
import "@/lib/appwrite";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://loomloft.in"),
  title: "LOOM LOFT — Quality in Every Thread | Handloom Fashion & Heritage Weaves",
  description:
    "Official website for LoomLoft. Timeless Indian handloom craftsmanship, pure Kanjivaram silks, Chanderi suits, handspun tussar bandhgalas, and artisanal textiles.",
  keywords: [
    "LoomLoft",
    "Handloom fashion",
    "Chanderi silk",
    "Kanjivaram saree",
    "Tussar silk bandhgala",
    "Indian handloom luxury",
    "Quality in every thread",
    "Artisanal weaving"
  ],
  authors: [{ name: "LoomLoft Guild" }],
  icons: {
    icon: "/logo.png",
    apple: "/logo.png"
  },
  openGraph: {
    title: "LOOM LOFT — Quality in Every Thread",
    description: "Timeless handloom craftsmanship, reimagined for the modern wardrobe.",
    url: "https://loomloft.in",
    siteName: "LoomLoft",
    images: [
      {
        url: "/logo.png",
        width: 1200,
        height: 630,
        alt: "LoomLoft Official Heritage Brand"
      }
    ],
    locale: "en_IN",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "LOOM LOFT — Quality in Every Thread",
    description: "Timeless handloom craftsmanship, reimagined for the modern wardrobe.",
    images: ["/logo.png"]
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-[#FAF7F2] text-[#151715]">
        <StoreProvider>
          {/* Branded Golden Thread Loader */}
          <LoadingScreen />

          {/* Luxury Custom Cursor (Desktop Only) */}
          <CustomCursor />

          {/* Sticky Luxury Navbar */}
          <Navbar />

          {/* Main Viewport Content */}
          <main className="flex-1">{children}</main>

          {/* Multi-Column Brand Footer */}
          <Footer />

          {/* Mobile-Only Auto-Hiding Bottom Navigation Bar */}
          <MobileBottomNav />

          {/* Global Interactive Overlays */}
          <CartDrawer />
          <SearchOverlay />
          <ProductQuickViewModal />
          <OfferProductPopup />
          <WhatsAppButton />
          <Toast />
        </StoreProvider>
      </body>
    </html>
  );
}
