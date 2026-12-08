"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/utils";
import confetti from "canvas-confetti";
import {
  ShieldCheck,
  CreditCard,
  QrCode,
  Truck,
  Gift,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Lock,
  Sparkles,
  Plus,
  AlertCircle,
  MapPin,
} from "lucide-react";

interface CompletedOrderItem {
  product_name_snapshot?: string;
  productName?: string;
  selected_size?: string;
  size?: string;
  selected_color?: string;
  color?: string;
  quantity: number;
  price_snapshot?: number;
  price?: number;
}

interface CompletedOrder {
  id?: string;
  order_number?: string;
  orderNumber?: string;
  customerEmail?: string;
  status: string;
  total: number;
  items?: CompletedOrderItem[];
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    cartSubtotal,
    cartDiscount,
    cartShipping,
    cartTotal,
    appliedCoupon,
    createOrder,
    clearCart,
    customerProfile,
    savedAddresses,
    isDeliveryProfileComplete,
    updateCustomerProfile,
    addCustomerAddress,
    showToast,
  } = useStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [addingNewAddress, setAddingNewAddress] = useState(false);

  // Form Fields synced from Account Profile & Default Address
  const [contact, setContact] = useState({
    name: customerProfile.fullName || "",
    email: customerProfile.email || "",
    phone: customerProfile.phone || "",
  });

  const [address, setAddress] = useState({
    street: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    queueMicrotask(() => {
      setContact((prev) => ({
        name: prev.name || customerProfile.fullName || "",
        email: prev.email || customerProfile.email || "",
        phone: prev.phone || customerProfile.phone || "",
      }));
    });
  }, [customerProfile]);

  useEffect(() => {
    if (savedAddresses.length > 0) {
      const def =
        savedAddresses.find((a) => a.id === selectedAddressId) ||
        savedAddresses.find((a) => a.isDefault) ||
        savedAddresses[0];
      if (def) {
        queueMicrotask(() => {
          setSelectedAddressId(def.id);
          setAddress({
            street: `${def.addressLine1}${def.addressLine2 ? `, ${def.addressLine2}` : ""}`,
            city: def.city,
            state: def.state,
            pincode: def.pincode,
          });
        });
      }
    }
  }, [savedAddresses, selectedAddressId]);

  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express">("standard");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "UPI_MANUAL" | "BANK_TRANSFER">("COD");
  const [isGift, setIsGift] = useState(false);
  const [giftNote, setGiftNote] = useState("");

  const isCurrentFormValid = Boolean(
    contact.name.trim().length >= 2 &&
      contact.email.trim().includes("@") &&
      contact.phone.replace(/\D/g, "").length >= 10 &&
      address.street.trim().length >= 5 &&
      address.city.trim().length >= 2 &&
      address.state.trim().length >= 2 &&
      address.pincode.trim().length >= 5
  );

  const handleNextToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCurrentFormValid) {
      showToast("Please complete your full name, email, 10-digit phone number, and delivery address.", "error");
      return;
    }

    // Save/update account profile and save address if none exists or adding new
    updateCustomerProfile({
      fullName: contact.name.trim(),
      email: contact.email.trim(),
      phone: contact.phone.trim(),
    });

    if (savedAddresses.length === 0 || addingNewAddress) {
      const created = addCustomerAddress({
        fullName: contact.name.trim(),
        phone: contact.phone.trim(),
        addressLine1: address.street.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
        country: "India",
        addressType: "HOME",
        isDefault: savedAddresses.length === 0,
      });
      setSelectedAddressId(created.id);
      setAddingNewAddress(false);
    }

    setStep(2);
  };

  const handlePlaceOrder = async () => {
    if (!isCurrentFormValid || !isDeliveryProfileComplete) {
      showToast("Complete your phone number and delivery address in Account before placing an order.", "error");
      setStep(1);
      return;
    }
    setIsProcessing(true);

    try {
      const orderPayload = {
        customer_name: contact.name,
        customer_email: contact.email,
        customer_phone: contact.phone,
        shipping_address: {
          full_name: contact.name,
          phone: contact.phone,
          address_line_1: address.street,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          country: "India",
          address_type: "HOME" as const,
        },
        items: cart.map((i) => ({
          product_id: i.product.id,
          product_name: i.product.name,
          sku: `LL-${i.product.id.slice(0, 8).toUpperCase()}`,
          image: i.product.images[0] || "/logo.png",
          price: i.product.price,
          quantity: i.quantity,
          selected_size: i.size,
          selected_color: i.color,
        })),
        payment_method: paymentMethod,
        payment_reference: paymentMethod === "UPI_MANUAL" ? `UPI/2026/${Date.now().toString().slice(-6)}` : undefined,
        subtotal: cartSubtotal,
        discount: cartDiscount,
        shipping_fee: cartShipping,
        total: cartTotal,
        customer_note: isGift ? `Gift Note: ${giftNote}` : undefined,
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();
      const realOrder = data.success ? data.order : null;

      // Also clear local cart & record in local store
      createOrder({
        customerName: contact.name,
        customerEmail: contact.email,
        customerPhone: contact.phone,
        total: cartTotal,
        paymentMethod: paymentMethod === "COD" ? "Cash on Delivery" : paymentMethod,
        paymentStatus: paymentMethod === "COD" ? "Pending" : "Paid",
        status: "Pending",
        items: cart.map((i) => ({
          productName: i.product.name,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          price: i.product.price,
          image: i.product.images[0] || "/logo.png",
        })),
        shippingAddress: address,
      });

      clearCart();
      setIsProcessing(false);
      setCompletedOrder(realOrder || {
        order_number: `LL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        id: "ord-new",
        total: cartTotal,
        status: "PENDING",
        customer_email: contact.email,
        items: cart.map((i) => ({
          product_name_snapshot: i.product.name,
          quantity: i.quantity,
          price_snapshot: i.product.price,
          selected_size: i.size,
          selected_color: i.color,
        })),
      });
      setStep(3);

      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}
    } catch (err) {
      console.error("Order creation failed:", err);
      setIsProcessing(false);
    }
  };

  if (completedOrder && step === 3) {
    return (
      <div className="bg-[#FAF7F2] text-stone-900 min-h-screen py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="w-20 h-20 rounded-full bg-[#072618] text-[#f5b92e] flex items-center justify-center mx-auto mb-6 shadow-2xl">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <span className="text-xs font-serif uppercase tracking-[0.25em] text-[#072618] font-bold">
            Heirloom Reserved
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold uppercase tracking-wider text-[#072618] mt-1">
            THANK YOU FOR SUPPORTING THE WEAVERS
          </h1>
          <p className="mt-3 text-stone-600 font-sans text-sm leading-relaxed">
            Your handcrafted order has been received by our master guild. A confirmation email with artisan details has been dispatched to <strong>{completedOrder.customerEmail}</strong>.
          </p>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 mt-8 text-left shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-stone-200">
              <div>
                <span className="text-[10px] font-serif uppercase tracking-widest text-stone-400">Order Reference</span>
                <h3 className="font-mono text-base font-bold text-[#072618]">
                  {completedOrder.order_number || completedOrder.orderNumber}
                </h3>
              </div>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-serif uppercase tracking-wider rounded-full border border-emerald-200 font-bold">
                {completedOrder.status}
              </span>
            </div>

            <div className="space-y-3">
              {completedOrder.items?.map((it: CompletedOrderItem, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="font-serif text-stone-800">
                    {it.product_name_snapshot || it.productName} ({it.selected_size || it.size || "Free Size"} / {it.selected_color || it.color || "Standard"}) × {it.quantity}
                  </span>
                  <span className="font-mono font-semibold">
                    {formatPrice((it.price_snapshot || it.price || 0) * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-stone-200 flex justify-between font-serif text-base font-bold text-[#072618]">
              <span>Grand Total</span>
              <span>{formatPrice(completedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={completedOrder.id ? `/account/orders/${completedOrder.id}` : "/account/orders"}
              className="px-8 py-3.5 bg-[#072618] text-[#f5b92e] font-serif text-xs uppercase tracking-widest font-bold rounded-xl shadow-lg flex items-center justify-center space-x-2"
            >
              <span>Track Live Dispatch Timeline</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/track-order"
              className="px-8 py-3.5 bg-white border border-stone-300 text-stone-800 font-serif text-xs uppercase tracking-widest rounded-xl hover:border-[#072618]"
            >
              Public Tracker
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF7F2] text-stone-900 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-stone-300 mb-8">
          <Link href="/" className="font-serif text-xl sm:text-2xl font-bold uppercase tracking-[0.2em] text-[#072618]">
            LOOM LOFT
          </Link>
          <div className="flex items-center space-x-2 text-xs font-serif text-stone-600">
            <Lock className="w-4 h-4 text-[#e5a110]" />
            <span>256-Bit Encrypted Secure Checkout</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Main Checkout Form Left */}
          <div className="lg:col-span-7">
            {step === 1 ? (
              <form onSubmit={handleNextToPayment} className="space-y-8 bg-white p-6 sm:p-10 rounded-3xl border border-stone-200 shadow-sm">
                <div>
                  <h2 className="font-serif text-xl font-bold uppercase tracking-wider text-[#072618] mb-1">
                    1. Contact Information
                  </h2>
                  <p className="text-xs text-stone-500 font-sans mb-4">
                    Guest checkout enabled. We will send tracking updates to this contact.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={contact.name}
                        onChange={(e) => setContact({ ...contact, name: e.target.value })}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={contact.email}
                        onChange={(e) => setContact({ ...contact, email: e.target.value })}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">Phone Number (with WhatsApp)</label>
                      <input
                        type="tel"
                        required
                        value={contact.phone}
                        onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                      />
                    </div>
                  </div>
                </div>

                {/* Delivery Address */}
                <div className="pt-6 border-t border-stone-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="font-serif text-xl font-bold uppercase tracking-wider text-[#072618]">
                        2. Insured Shipping Address
                      </h2>
                      <p className="text-xs text-stone-500 font-sans">
                        Select a saved address or add a new delivery address to place your order.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingNewAddress((v) => !v);
                        if (!addingNewAddress) {
                          setAddress({ street: "", city: "", state: "", pincode: "" });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#072618] text-[#f5b92e] text-[11px] font-serif uppercase tracking-wider font-bold cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{addingNewAddress ? "Use Saved" : "Add New Address"}</span>
                    </button>
                  </div>

                  {!isDeliveryProfileComplete && (
                    <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          Complete your phone number &amp; delivery address to place an order.
                        </p>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          Fill in all fields below to save automatically, or{" "}
                          <Link href="/account" className="underline font-semibold">
                            update in My Account
                          </Link>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  {savedAddresses.length > 0 && !addingNewAddress && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                      {savedAddresses.map((addr) => {
                        const isSelected = addr.id === selectedAddressId;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => setSelectedAddressId(addr.id)}
                            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              isSelected
                                ? "border-[#072618] bg-emerald-50/50 ring-1 ring-[#072618]"
                                : "border-stone-200 bg-stone-50 hover:border-stone-400"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="inline-flex items-center gap-1 text-[10px] font-serif uppercase tracking-wider font-bold text-[#072618]">
                                <MapPin className="w-3 h-3" /> {addr.addressType}
                              </span>
                              {addr.isDefault && (
                                <span className="text-[9px] font-semibold text-emerald-700">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-bold text-stone-900">{addr.fullName}</p>
                            <p className="text-[11px] text-stone-600 line-clamp-2 mt-0.5">
                              {addr.addressLine1}, {addr.city}, {addr.state} — {addr.pincode}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">Street Address & Landmark</label>
                      <input
                        type="text"
                        required
                        value={address.street}
                        onChange={(e) => setAddress({ ...address, street: e.target.value })}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">City</label>
                        <input
                          type="text"
                          required
                          value={address.city}
                          onChange={(e) => setAddress({ ...address, city: e.target.value })}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">State</label>
                        <input
                          type="text"
                          required
                          value={address.state}
                          onChange={(e) => setAddress({ ...address, state: e.target.value })}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-serif uppercase tracking-wider text-stone-700 mb-1">PIN Code</label>
                        <input
                          type="text"
                          required
                          value={address.pincode}
                          onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Gift Option */}
                <div className="pt-6 border-t border-stone-200">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGift}
                      onChange={(e) => setIsGift(e.target.checked)}
                      className="w-4 h-4 accent-[#072618] rounded"
                    />
                    <div className="flex items-center space-x-2 text-xs font-serif uppercase tracking-wider text-stone-800">
                      <Gift className="w-4 h-4 text-[#e5a110]" />
                      <span>Complimentary Heritage Gift Wrapping with Calligraphy Card</span>
                    </div>
                  </label>
                  {isGift && (
                    <textarea
                      rows={2}
                      value={giftNote}
                      onChange={(e) => setGiftNote(e.target.value)}
                      placeholder="Write your custom blessing or message for the recipient..."
                      className="w-full mt-3 p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-[#072618]"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-[#072618] hover:bg-[#0d3824] text-[#f5b92e] font-serif font-bold uppercase tracking-[0.2em] text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center space-x-2"
                >
                  <span>Continue to Payment Method</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              /* Step 2: Payment Selector */
              <div className="space-y-6 bg-white p-6 sm:p-10 rounded-3xl border border-stone-200 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                  <h2 className="font-serif text-xl font-bold uppercase tracking-wider text-[#072618]">
                    Select Payment Gateway
                  </h2>
                  <button
                    onClick={() => setStep(1)}
                    className="text-xs font-serif uppercase tracking-wider text-stone-500 hover:text-[#072618] underline flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Edit Address</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      key: "COD" as const,
                      title: "Cash on Delivery (COD)",
                      label: "Pay cash or digital scan upon parcel arrival at your doorstep.",
                      icon: Truck,
                    },
                    {
                      key: "UPI_MANUAL" as const,
                      title: "Direct UPI Transfer (Manual)",
                      label: "Pay via Google Pay, PhonePe, or BHIM UPI to LoomLoft atelier VPA.",
                      icon: QrCode,
                    },
                    {
                      key: "BANK_TRANSFER" as const,
                      title: "Guild Bank Transfer (NEFT / RTGS)",
                      label: "Direct transfer to LoomLoft Master Artisan Cooperative account.",
                      icon: ShieldCheck,
                    },
                  ].map((method) => {
                    const Icon = method.icon;
                    const isSelected = paymentMethod === method.key;
                    return (
                      <button
                        key={method.key}
                        onClick={() => setPaymentMethod(method.key)}
                        className={`w-full p-4 rounded-2xl border text-left flex items-center space-x-4 transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#072618] bg-emerald-50/50 shadow-sm"
                            : "border-stone-200 hover:border-stone-400 bg-white"
                        }`}
                      >
                        <div
                          className={`p-2.5 rounded-xl ${
                            isSelected
                              ? "bg-[#072618] text-[#f5b92e]"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-serif text-sm font-bold text-stone-900">
                            {method.title}
                          </h4>
                          <p className="text-[11px] text-stone-500 font-sans mt-0.5">
                            {method.label}
                          </p>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? "border-[#072618]" : "border-stone-300"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-2 h-2 rounded-full bg-[#072618]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-600 space-y-1">
                  <p className="font-serif font-bold text-stone-800">Delivering to:</p>
                  <p>{contact.name} • {contact.phone}</p>
                  <p className="text-stone-500">{address.street}, {address.city}, {address.state} - {address.pincode}</p>
                </div>

                <button
                  onClick={handlePlaceOrder}
                  disabled={isProcessing}
                  className="w-full py-4 bg-[#072618] hover:bg-[#0d3824] text-[#f5b92e] font-serif font-bold uppercase tracking-[0.2em] text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center space-x-2"
                >
                  {isProcessing ? (
                    <span>Securing Handloom Order...</span>
                  ) : (
                    <>
                      <span>Pay {formatPrice(cartTotal)} &amp; Confirm Order</span>
                      <ShieldCheck className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Summary Column */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm sticky top-28">
            <h3 className="font-serif text-lg font-bold uppercase tracking-wider text-[#072618] pb-4 border-b border-stone-200">
              Order Breakdown ({cart.reduce((s, i) => s + i.quantity, 0)} Items)
            </h3>

            <div className="divide-y divide-stone-100 max-h-64 overflow-y-auto space-y-3">
              {cart.map((item) => (
                <div key={item.id} className="pt-3 first:pt-0 flex gap-3 items-center">
                  <div className="relative w-14 h-18 rounded-lg overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                    <Image src={item.product.images[0]} alt={item.product.name} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-serif text-xs font-semibold text-stone-900 truncate">{item.product.name}</h4>
                    <p className="text-[10px] text-stone-500 font-sans">{item.size} • {item.color} • Qty {item.quantity}</p>
                    <span className="font-serif text-xs font-bold text-[#072618]">{formatPrice(item.product.price * item.quantity)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-xs text-stone-600 pt-4 border-t border-stone-200">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono text-stone-900 font-semibold">{formatPrice(cartSubtotal)}</span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Privilege Coupon</span>
                  <span className="font-mono">-{formatPrice(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Insured Shipping</span>
                <span>{cartShipping === 0 ? "Complimentary" : formatPrice(cartShipping)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-stone-900 pt-3 border-t border-stone-200">
                <span className="font-serif">Total Amount</span>
                <span className="font-serif text-xl text-[#072618]">{formatPrice(cartTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
