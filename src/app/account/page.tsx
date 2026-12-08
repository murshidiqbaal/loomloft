"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/utils";
import {
  Package,
  Heart,
  Shield,
  MapPin,
  ArrowRight,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";

export default function AccountPage() {
  const {
    orders,
    wishlist,
    customerProfile,
    savedAddresses,
    isDeliveryProfileComplete,
    updateCustomerProfile,
    addCustomerAddress,
    deleteCustomerAddress,
    setDefaultAddress,
    showToast,
  } = useStore();

  const [profileForm, setProfileForm] = useState(customerProfile);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    addressType: "HOME" as "HOME" | "WORK" | "OTHER",
    isDefault: true,
  });

  useEffect(() => {
    queueMicrotask(() => setProfileForm(customerProfile));
  }, [customerProfile]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.fullName.trim().length < 2) {
      showToast("Please enter your full name", "error");
      return;
    }
    if (!profileForm.email.includes("@")) {
      showToast("Please enter a valid email address", "error");
      return;
    }
    if (profileForm.phone.replace(/\D/g, "").length < 10) {
      showToast("Please enter a valid 10-digit phone number", "error");
      return;
    }
    updateCustomerProfile(profileForm);
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const useName = addrForm.fullName.trim() || profileForm.fullName.trim();
    const usePhone = addrForm.phone.trim() || profileForm.phone.trim();

    if (useName.length < 2 || usePhone.replace(/\D/g, "").length < 10) {
      showToast("Recipient name and 10-digit phone number are required", "error");
      return;
    }
    if (
      addrForm.addressLine1.trim().length < 5 ||
      addrForm.city.trim().length < 2 ||
      addrForm.state.trim().length < 2 ||
      addrForm.pincode.trim().length < 5
    ) {
      showToast("Please fill in complete street address, city, state, and PIN code", "error");
      return;
    }

    addCustomerAddress({
      ...addrForm,
      fullName: useName,
      phone: usePhone,
    });
    setAddrForm({
      fullName: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      pincode: "",
      country: "India",
      addressType: "HOME",
      isDefault: false,
    });
    setShowAddAddress(false);
  };

  const initialLetter = (customerProfile.fullName || "L").charAt(0).toUpperCase();

  return (
    <div className="bg-[#FAF7F2] text-stone-900 min-h-screen py-12 sm:py-16 pb-28 md:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-8 border-b border-stone-200">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-[#072618] text-[#f5b92e] flex items-center justify-center font-serif text-2xl font-bold shadow-lg shrink-0">
              {initialLetter}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-serif uppercase tracking-[0.25em] text-[#072618] font-bold">
                  My LoomLoft Account
                </span>
                {isDeliveryProfileComplete ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" /> Ready to Order
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                    <AlertCircle className="w-3 h-3" /> Complete Delivery Details
                  </span>
                )}
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-0.5">
                {customerProfile.fullName || "Welcome, Patron"}
              </h1>
              <p className="text-xs text-stone-500 font-sans mt-0.5">
                {customerProfile.email || "Add your email & phone below"}
                {customerProfile.phone ? ` • ${customerProfile.phone}` : ""}
              </p>
            </div>
          </div>

          <div className="mt-4 sm:mt-0 flex gap-3">
            <Link
              href="/account/orders"
              className="px-5 py-2.5 bg-[#072618] text-[#f5b92e] text-xs font-serif uppercase tracking-widest font-semibold rounded-xl shadow-md"
            >
              Order History ({orders.length})
            </Link>
            <Link
              href="/wishlist"
              className="px-5 py-2.5 bg-white border border-stone-300 text-stone-800 text-xs font-serif uppercase tracking-widest rounded-xl hover:border-[#072618]"
            >
              Wishlist ({wishlist.length})
            </Link>
          </div>
        </div>

        {/* Account Profile & Saved Addresses */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Personal & Contact Details */}
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-5 bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-4"
          >
            <div>
              <h2 className="font-serif text-lg font-bold text-[#072618]">
                1. Delivery Contact Details
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Required before placing any order for courier dispatch &amp; updates.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                placeholder="Enter your full name"
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-700 mb-1">
                Phone Number (WhatsApp / Courier) *
              </label>
              <input
                type="tel"
                required
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                placeholder="+91 98XXXXXXXX"
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#072618] hover:bg-[#0d3824] text-[#f5b92e] text-xs font-serif uppercase tracking-widest font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Contact Details</span>
            </button>
          </form>

          {/* Saved Delivery Addresses */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#072618]">
                  2. Saved Delivery Addresses
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  At least one complete delivery address is required to place an order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAddress((v) => !v)}
                className="px-4 py-2 bg-[#072618] text-[#f5b92e] text-xs font-serif uppercase tracking-wider font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Address</span>
              </button>
            </div>

            {showAddAddress && (
              <form
                onSubmit={handleAddAddress}
                className="p-4 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Recipient Full Name (optional if same)"
                    value={addrForm.fullName}
                    onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                    className="px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                  />
                  <input
                    type="tel"
                    placeholder="Recipient Phone (optional if same)"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="House / Flat No., Building, Street *"
                  value={addrForm.addressLine1}
                  onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })}
                  className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                />
                <input
                  type="text"
                  placeholder="Landmark / Locality (optional)"
                  value={addrForm.addressLine2}
                  onChange={(e) => setAddrForm({ ...addrForm, addressLine2: e.target.value })}
                  className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="City *"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="State *"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="PIN Code *"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    {(["HOME", "WORK", "OTHER"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAddrForm({ ...addrForm, addressType: t })}
                        className={`px-3 py-1 rounded-lg text-[10px] font-serif uppercase tracking-wider ${
                          addrForm.addressType === t
                            ? "bg-[#072618] text-[#f5b92e] font-bold"
                            : "bg-white border border-stone-300 text-stone-700"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAddress(false)}
                      className="px-4 py-2 text-xs text-stone-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#e5a110] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                    >
                      Save Address
                    </button>
                  </div>
                </div>
              </form>
            )}

            {savedAddresses.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-stone-300 text-center space-y-2">
                <MapPin className="w-6 h-6 text-[#e5a110] mx-auto" />
                <p className="text-xs font-serif font-semibold text-stone-800">
                  No delivery addresses saved yet
                </p>
                <p className="text-[11px] text-stone-500">
                  Click &ldquo;Add New Address&rdquo; above to enable checkout and order placement.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      addr.isDefault
                        ? "border-[#072618] bg-emerald-50/40"
                        : "border-stone-200 bg-stone-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#072618] text-[#f5b92e] text-[9px] font-serif uppercase tracking-wider font-bold">
                        {addr.addressType}
                      </span>
                      {addr.isDefault ? (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          Default
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(addr.id)}
                          className="text-[10px] text-[#072618] underline cursor-pointer"
                        >
                          Set Default
                        </button>
                      )}
                    </div>
                    <p className="text-xs font-bold text-stone-900">{addr.fullName}</p>
                    <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                      {addr.addressLine1}
                      {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}, {addr.city},{" "}
                      {addr.state} — {addr.pincode}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-1 font-mono">{addr.phone}</p>
                    <div className="mt-2 pt-2 border-t border-stone-200 flex justify-end">
                      <button
                        type="button"
                        onClick={() => deleteCustomerAddress(addr.id)}
                        className="text-[11px] text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-800">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-stone-400 font-serif uppercase tracking-wider block">
                Total Orders
              </span>
              <span className="font-serif text-2xl font-bold text-[#072618]">
                {orders.length} Handlooms
              </span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-rose-50 rounded-2xl text-rose-700">
              <Heart className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-stone-400 font-serif uppercase tracking-wider block">
                Saved to Wishlist
              </span>
              <span className="font-serif text-2xl font-bold text-stone-900">
                {wishlist.length} Items
              </span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-amber-50 rounded-2xl text-amber-800">
              <Shield className="w-6 h-6 text-[#e5a110]" />
            </div>
            <div>
              <span className="text-xs text-stone-400 font-serif uppercase tracking-wider block">
                Delivery Readiness
              </span>
              <span className="font-serif text-xl font-bold text-[#072618]">
                {isDeliveryProfileComplete ? "Verified" : "Incomplete"}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Orders Preview */}
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between pb-6 border-b border-stone-200 mb-6">
            <h2 className="font-serif text-xl font-bold text-[#072618]">
              Recent Orders &amp; Guild Dispatch
            </h2>
            <Link
              href="/account/orders"
              className="text-xs font-serif uppercase tracking-widest text-[#072618] hover:text-[#e5a110] font-semibold flex items-center space-x-1"
            >
              <span>View All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-6">
              You haven&apos;t placed any orders yet.
            </p>
          ) : (
            <div className="space-y-4">
              {orders.slice(0, 3).map((order) => (
                <div
                  key={order.id}
                  className="p-5 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center space-x-3 mb-1">
                      <span className="font-mono text-sm font-bold text-[#072618]">
                        {order.orderNumber}
                      </span>
                      <span className="px-2.5 py-0.5 bg-[#072618] text-[#f5b92e] text-[10px] font-serif uppercase tracking-wider rounded-md font-semibold">
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 font-sans">
                      Placed on {order.date} • {order.items.length} garments • Delivered to{" "}
                      {order.shippingAddress.city}
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="font-serif text-lg font-bold text-stone-900">
                      {formatPrice(order.total)}
                    </span>
                    <Link
                      href="/account/orders"
                      className="px-4 py-2 bg-white border border-stone-300 rounded-xl text-xs font-serif uppercase tracking-wider text-stone-800 hover:border-[#072618]"
                    >
                      Track Progress
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
