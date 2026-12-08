"use client";

import {
  CMS_CONTENT,
  CollectionItem,
  INITIAL_COLLECTIONS,
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  OrderItem,
  Product,
  Review
} from "@/data/mockData";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface CartItem {
  id: string; // unique cart line id: productId-size-color
  product: Product;
  quantity: number;
  size: string;
  color: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "info" | "error";
}

export interface CustomerProfile {
  fullName: string;
  email: string;
  phone: string;
}

export interface SavedAddress {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  addressType: "HOME" | "WORK" | "OTHER";
  isDefault: boolean;
}

interface StoreContextType {
  // Cart
  cart: CartItem[];
  addToCart: (product: Product, size?: string, color?: string, quantity?: number) => void;
  removeFromCart: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  moveToWishlist: (lineId: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  appliedCoupon: typeof INITIAL_COUPONS[0] | null;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  cartSubtotal: number;
  cartDiscount: number;
  cartShipping: number;
  cartTotal: number;
  freeShippingThreshold: number;

  // Wishlist
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;

  // Recently Viewed
  recentlyViewed: Product[];
  addRecentlyViewed: (product: Product) => void;

  // Quick View Modal
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  // Search Overlay
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;

  // Toast
  toasts: ToastMessage[];
  showToast: (message: string, type?: "success" | "info" | "error") => void;
  removeToast: (id: string) => void;

  // Products & Collections (with Admin persistence)
  products: Product[];
  collections: CollectionItem[];
  catalogLoading: boolean;
  reviews: Review[];
  orders: OrderItem[];
  coupons: typeof INITIAL_COUPONS;
  cms: typeof CMS_CONTENT;

  // Customer Account & Delivery Addresses
  customerProfile: CustomerProfile;
  savedAddresses: SavedAddress[];
  isDeliveryProfileComplete: boolean;
  updateCustomerProfile: (profile: CustomerProfile) => void;
  addCustomerAddress: (addr: Omit<SavedAddress, "id">) => SavedAddress;
  deleteCustomerAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Admin Methods
  isAdmin: boolean;
  adminEmail: string | null;
  adminLogin: (emailOrPassword: string, password?: string) => boolean;
  adminLogout: () => void;
  addProduct: (product: Omit<Product, "id">) => void;
  updateProduct: (id: string, updated: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCollection: (collection: Omit<CollectionItem, "id">) => void;
  updateCollection: (id: string, updated: Partial<CollectionItem>) => void;
  deleteCollection: (id: string) => void;
  updateOrderStatus: (orderId: string, status: OrderItem["status"]) => void;
  addReview: (review: Omit<Review, "id" | "date">) => void;
  updateCms: (section: keyof typeof CMS_CONTENT, data: (typeof CMS_CONTENT)[keyof typeof CMS_CONTENT]) => void;
  createOrder: (order: Omit<OrderItem, "id" | "orderNumber" | "date">) => OrderItem;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([
    "Chanderi Silk",
    "Handspun Nehru Jacket",
    "Kanjivaram Saree",
    "Natural Indigo",
    "Pashmina"
  ]);
  const [appliedCoupon, setAppliedCoupon] = useState<typeof INITIAL_COUPONS[0] | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persistent Admin State
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [collections, setCollections] = useState<CollectionItem[]>(INITIAL_COLLECTIONS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);
  const [cms, setCms] = useState(CMS_CONTENT);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Customer Profile & Saved Addresses
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>({
    fullName: "",
    email: "",
    phone: "",
  });
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  const isDeliveryProfileComplete = Boolean(
    customerProfile.fullName.trim().length >= 2 &&
    customerProfile.email.trim().includes("@") &&
    customerProfile.phone.replace(/\D/g, "").length >= 10 &&
    savedAddresses.some(
      (a) =>
        a.addressLine1.trim().length >= 5 &&
        a.city.trim().length >= 2 &&
        a.state.trim().length >= 2 &&
        a.pincode.trim().length >= 5
    )
  );

  // Initialize from LocalStorage if available
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedCart = localStorage.getItem("loomloft_cart");
        if (savedCart) setCart(JSON.parse(savedCart));

        const savedWishlist = localStorage.getItem("loomloft_wishlist");
        if (savedWishlist) setWishlist(JSON.parse(savedWishlist));

        const savedRecent = localStorage.getItem("loomloft_recent");
        if (savedRecent) setRecentlyViewed(JSON.parse(savedRecent));

        const savedAdmin = localStorage.getItem("loomloft_admin");
        if (savedAdmin === "true") {
          setIsAdmin(true);
          setAdminEmail(localStorage.getItem("loomloft_admin_email") || "loomloftofficial@gmail.com");
        }

        const savedProfile = localStorage.getItem("loomloft_customer_profile");
        if (savedProfile) setCustomerProfile(JSON.parse(savedProfile));

        const savedAddr = localStorage.getItem("loomloft_customer_addresses");
        if (savedAddr) setSavedAddresses(JSON.parse(savedAddr));

        const savedProducts = localStorage.getItem("loomloft_products");
        if (savedProducts) setProducts(JSON.parse(savedProducts));

        const savedCollections = localStorage.getItem("loomloft_collections");
        if (savedCollections) setCollections(JSON.parse(savedCollections));
      } catch {
        // LocalStorage unavailable in SSR or private mode
      }
    });

    // Hydrate live catalog from Supabase PostgreSQL
    Promise.all([
      fetch("/api/catalog/products", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && d.tablesReady && Array.isArray(d.products)) {
            setProducts(d.products);
            try {
              localStorage.setItem("loomloft_products", JSON.stringify(d.products));
            } catch { }
          }
        })
        .catch(() => { }),
      fetch("/api/catalog/collections", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && d.tablesReady && Array.isArray(d.collections)) {
            setCollections(d.collections);
            try {
              localStorage.setItem("loomloft_collections", JSON.stringify(d.collections));
            } catch { }
          }
        })
        .catch(() => { }),
    ]).finally(() => {
      setCatalogLoading(false);
    });
  }, []);

  // Save Cart & Wishlist
  useEffect(() => {
    try {
      localStorage.setItem("loomloft_cart", JSON.stringify(cart));
    } catch { }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("loomloft_wishlist", JSON.stringify(wishlist));
    } catch { }
  }, [wishlist]);

  const toastSeqRef = React.useRef(0);
  const showToast = (message: string, type: "success" | "info" | "error" = "success") => {
    const id = `toast-${++toastSeqRef.current}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const addToCart = (product: Product, size?: string, color?: string, quantity = 1) => {
    const selectedSize = size || product.sizes[0] || "Standard";
    const selectedColor = color || (product.colors[0] ? product.colors[0].name : "Standard");
    const lineId = `${product.id}-${selectedSize}-${selectedColor}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.id === lineId);
      if (existing) {
        return prev.map((item) =>
          item.id === lineId ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          id: lineId,
          product,
          quantity,
          size: selectedSize,
          color: selectedColor
        }
      ];
    });

    showToast(`Added "${product.name}" to your bag`, "success");
    setCartOpen(true);
  };

  const removeFromCart = (lineId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== lineId));
    showToast("Item removed from your bag", "info");
  };

  const updateQuantity = (lineId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(lineId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === lineId ? { ...item, quantity } : item))
    );
  };

  const moveToWishlist = (lineId: string) => {
    const item = cart.find((i) => i.id === lineId);
    if (item) {
      removeFromCart(lineId);
      if (!isInWishlist(item.product.id)) {
        setWishlist((prev) => [...prev, item.product]);
        showToast("Moved to your Wishlist", "success");
      }
    }
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleWishlist = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        showToast(`Removed "${product.name}" from Wishlist`, "info");
        return prev.filter((p) => p.id !== product.id);
      } else {
        showToast(`Saved "${product.name}" to Wishlist`, "success");
        return [...prev, product];
      }
    });
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((p) => p.id === productId);
  };

  const addRecentlyViewed = (product: Product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const updated = [product, ...filtered].slice(0, 8);
      try {
        localStorage.setItem("loomloft_recent", JSON.stringify(updated));
      } catch { }
      return updated;
    });
  };

  const addRecentSearch = (query: string) => {
    if (!query.trim()) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((q) => q.toLowerCase() !== query.toLowerCase());
      return [query.trim(), ...filtered].slice(0, 6);
    });
  };

  const applyCoupon = (code: string) => {
    const found = coupons.find(
      (c) => c.code.toUpperCase() === code.trim().toUpperCase() && c.active
    );
    if (!found) {
      return { success: false, message: "Invalid or expired promotional code." };
    }
    setAppliedCoupon(found);
    showToast(`Code "${found.code}" applied! ${found.discountPercent}% off.`, "success");
    return { success: true, message: `Applied ${found.discountPercent}% off discount.` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast("Promotional code removed", "info");
  };

  const freeShippingThreshold = 2999;
  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartDiscount = appliedCoupon
    ? Math.round((cartSubtotal * appliedCoupon.discountPercent) / 100)
    : 0;
  const cartShipping = cartSubtotal >= freeShippingThreshold || cartSubtotal === 0 ? 0 : 250;
  const cartTotal = Math.max(0, cartSubtotal - cartDiscount + cartShipping);

  // Admin Methods (Client-Side Authentication)
  const adminLogin = (emailOrPassword: string, pass?: string) => {
    let email = "";
    let password = "";

    if (pass !== undefined) {
      email = emailOrPassword.trim().toLowerCase();
      password = pass.trim();
    } else {
      password = emailOrPassword.trim();
      email = "loomloftofficial@gmail.com";
    }

    const isEmailValid = email === "loomloftofficial@gmail.com";
    const isPassValid = password === "Loomloft@2026";

    if (isEmailValid && isPassValid) {
      setIsAdmin(true);
      setAdminEmail("loomloftofficial@gmail.com");
      try {
        localStorage.setItem("loomloft_admin", "true");
        localStorage.setItem("loomloft_admin_email", "loomloftofficial@gmail.com");
      } catch { }
      showToast("Access Granted: Welcome Master Curator", "success");
      return true;
    }

    showToast("Invalid admin credentials.", "error");
    return false;
  };

  const adminLogout = () => {
    setIsAdmin(false);
    setAdminEmail(null);
    try {
      localStorage.removeItem("loomloft_admin");
      localStorage.removeItem("loomloft_admin_email");
    } catch { }
    showToast("Logged out of Admin Portal", "info");
  };

  const addProduct = (newProd: Omit<Product, "id">) => {
    const id = `prod-${Date.now()}`;
    const product: Product = { ...newProd, id };
    setProducts((prev) => {
      const next = [product, ...prev];
      try {
        localStorage.setItem("loomloft_products", JSON.stringify(next));
      } catch { }
      return next;
    });
    fetch("/api/catalog/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(product),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) {
          showToast(d.error || "Saved locally (run catalog SQL for Supabase DB)", "info");
        }
      })
      .catch(() => { });
    showToast(`Added product "${product.name}"`, "success");
  };

  const updateProduct = (id: string, updated: Partial<Product>) => {
    setProducts((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updated } : p));
      try {
        localStorage.setItem("loomloft_products", JSON.stringify(next));
      } catch { }
      return next;
    });
    fetch("/api/catalog/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updated }),
    }).catch(() => { });
    showToast("Product updated successfully", "success");
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem("loomloft_products", JSON.stringify(next));
      } catch { }
      return next;
    });
    fetch("/api/catalog/products", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => { });
    showToast("Product deleted", "info");
  };

  const addCollection = (newCol: Omit<CollectionItem, "id">) => {
    const id = `col-${Date.now()}`;
    const collection: CollectionItem = { ...newCol, id };
    setCollections((prev) => {
      const next = [collection, ...prev];
      try {
        localStorage.setItem("loomloft_collections", JSON.stringify(next));
      } catch { }
      return next;
    });
    fetch("/api/catalog/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(collection),
    }).catch(() => { });
    showToast(`Created collection "${collection.title}"`, "success");
  };

  const updateCollection = (id: string, updated: Partial<CollectionItem>) => {
    setCollections((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...updated } : c));
      try {
        localStorage.setItem("loomloft_collections", JSON.stringify(next));
      } catch { }
      return next;
    });
    fetch("/api/catalog/collections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updated }),
    }).catch(() => { });
    showToast("Collection updated successfully", "success");
  };

  const deleteCollection = (id: string) => {
    setCollections((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem("loomloft_collections", JSON.stringify(next));
      } catch { }
      return next;
    });
    fetch("/api/catalog/collections", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => { });
    showToast("Collection deleted", "info");
  };

  const updateOrderStatus = (orderId: string, status: OrderItem["status"]) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    showToast(`Order status updated to ${status}`, "success");
  };

  const addReview = (rev: Omit<Review, "id" | "date">) => {
    const newRev: Review = {
      ...rev,
      id: `rev-${Date.now()}`,
      date: new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    };
    setReviews((prev) => [newRev, ...prev]);
    showToast("Thank you! Your verified review has been submitted.", "success");
  };

  const updateCms = (section: keyof typeof CMS_CONTENT, data: (typeof CMS_CONTENT)[keyof typeof CMS_CONTENT]) => {
    setCms((prev) => ({
      ...prev,
      [section]: data
    }));
    showToast("Homepage CMS updated successfully", "success");
  };

  const updateCustomerProfile = (profile: CustomerProfile) => {
    setCustomerProfile(profile);
    try {
      localStorage.setItem("loomloft_customer_profile", JSON.stringify(profile));
    } catch { }
    fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "upsert_profile", profile }),
    }).catch(() => { });
    showToast("Account delivery details saved", "success");
  };

  const addCustomerAddress = (addr: Omit<SavedAddress, "id">): SavedAddress => {
    const newAddr: SavedAddress = {
      ...addr,
      id: `addr-${Date.now()}`,
      isDefault: savedAddresses.length === 0 ? true : addr.isDefault,
    };
    const next = newAddr.isDefault
      ? [...savedAddresses.map((a) => ({ ...a, isDefault: false })), newAddr]
      : [...savedAddresses, newAddr];
    setSavedAddresses(next);
    try {
      localStorage.setItem("loomloft_customer_addresses", JSON.stringify(next));
    } catch { }
    fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_address",
        profile: customerProfile,
        address: newAddr,
      }),
    }).catch(() => { });
    showToast("Delivery address added", "success");
    return newAddr;
  };

  const deleteCustomerAddress = (id: string) => {
    const filtered = savedAddresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0].isDefault = true;
    }
    setSavedAddresses(filtered);
    try {
      localStorage.setItem("loomloft_customer_addresses", JSON.stringify(filtered));
    } catch { }
    showToast("Address removed", "info");
  };

  const setDefaultAddress = (id: string) => {
    const next = savedAddresses.map((a) => ({ ...a, isDefault: a.id === id }));
    setSavedAddresses(next);
    try {
      localStorage.setItem("loomloft_customer_addresses", JSON.stringify(next));
    } catch { }
    showToast("Default delivery address updated", "success");
  };

  const createOrder = (orderData: Omit<OrderItem, "id" | "orderNumber" | "date">) => {
    const newOrder: OrderItem = {
      ...orderData,
      id: `ord-${Date.now()}`,
      orderNumber: `LL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split("T")[0]
    };
    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
    return newOrder;
  };

  return (
    <StoreContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        moveToWishlist,
        clearCart,
        cartOpen,
        setCartOpen,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        cartSubtotal,
        cartDiscount,
        cartShipping,
        cartTotal,
        freeShippingThreshold,
        wishlist,
        toggleWishlist,
        isInWishlist,
        recentlyViewed,
        addRecentlyViewed,
        quickViewProduct,
        setQuickViewProduct,
        searchOpen,
        setSearchOpen,
        recentSearches,
        addRecentSearch,
        toasts,
        showToast,
        removeToast,
        products,
        collections,
        catalogLoading,
        reviews,
        orders,
        coupons,
        cms,
        isAdmin,
        adminEmail,
        adminLogin,
        adminLogout,
        addProduct,
        updateProduct,
        deleteProduct,
        addCollection,
        updateCollection,
        deleteCollection,
        updateOrderStatus,
        addReview,
        updateCms,
        createOrder,
        customerProfile,
        savedAddresses,
        isDeliveryProfileComplete,
        updateCustomerProfile,
        addCustomerAddress,
        deleteCustomerAddress,
        setDefaultAddress
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
