"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PRODUCTS, ProductItem } from "../../../data/products";
import {
  CUSTOM_PRODUCTS_STORAGE_KEY,
  getCombinedProducts
} from "../../../data/catalogStore";

interface StoreSettingsState {
  insideDhakaCharge: string;
  outsideDhakaCharge: string;
  hotlinePhone: string;
  whatsappNumber: string;
}

const STORE_SETTINGS_STORAGE_KEY = "rufaanbd_store_settings_v1";
const ORDERS_STORAGE_KEY = "rufaanbd_admin_orders_v1";

const DEFAULT_FASHION_SIZES = ["S", "M", "L", "XL", "XXL"];
const DEFAULT_SHOE_SIZES = ["৩৯", "৪০", "৪১", "৪২", "৪৩"];

const CONFIRMED_LIVE_ORDERS = [
  { buyer: "সাব্বির আহমেদ", area: "রাজশাহী" },
  { buyer: "মেহেদী হাসান", area: "উত্তরা, ঢাকা" },
  { buyer: "নুসরাত জাহান", area: "চট্টগ্রাম" },
  { buyer: "রাকিবুল ইসলাম", area: "মিরপুর, ঢাকা" },
  { buyer: "তাসনিম আক্তার", area: "সিলেট" },
  { buyer: "ফারহানা ইয়াসমিন", area: "খুলনা" }
];

function extractYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;

  const patterns = [
    /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{6,})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];

  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m && m[1]) return m[1];
  }

  try {
    const parsed = new URL(
      trimmed.startsWith("http") ? trimmed : `https://${trimmed}`
    );
    const vParam = parsed.searchParams.get("v");
    if (vParam && /^[a-zA-Z0-9_-]{6,}$/.test(vParam)) return vParam;

    const parts = parsed.pathname.split("/").filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      if (/^[a-zA-Z0-9_-]{6,}$/.test(parts[i])) {
        return parts[i];
      }
    }
  } catch {
    // ignore invalid URL
  }

  return null;
}

function getYouTubeEmbedUrl(url?: string): string | null {
  const id = extractYouTubeVideoId(url);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
}

function normalizeYouTubeWatchUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  const id = extractYouTubeVideoId(trimmed);
  if (id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }
  return trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
}

function cleanPhoneForWhatsApp(raw?: string): string {
  const digits = String(raw || "01700000000").replace(/\D/g, "");
  if (!digits) return "8801700000000";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return `880${digits}`;
}

function parseStringList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .flatMap((item) => String(item || "").split(","))
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (typeof val === "string" && val.trim()) {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function parseLinesList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .flatMap((item) => String(item || "").split(/\r?\n/))
      .map((line) => line.trim())
      .filter(Boolean);
  }
  if (typeof val === "string" && val.trim()) {
    return val
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = String(params?.id || "");

  const [allProducts, setAllProducts] = useState<ProductItem[]>(PRODUCTS);
  const [product, setProduct] = useState<ProductItem | null>(null);

  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryZone, setDeliveryZone] = useState<"inside" | "outside">(
    "inside"
  );

  // ২ ইঞ্চি × ২ ইঞ্চি স্কয়ার এরিয়া জুম লেন্স
  const [zoomActive, setZoomActive] = useState<boolean>(false);
  const [zoomPos, setZoomPos] = useState<{
    xPercent: number;
    yPercent: number;
    pxX: number;
    pxY: number;
  }>({
    xPercent: 50,
    yPercent: 50,
    pxX: 0,
    pxY: 0
  });

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [orderSuccessId, setOrderSuccessId] = useState<string | null>(null);

  const [toastIndex, setToastIndex] = useState<number>(0);
  const [toastVisible, setToastVisible] = useState<boolean>(false);

  const [storeSettings, setStoreSettings] = useState<StoreSettingsState>({
    insideDhakaCharge: "70",
    outsideDhakaCharge: "120",
    hotlinePhone: "01700000000",
    whatsappNumber: "01700000000"
  });

  const loadProductAndSettings = () => {
    let baseList: ProductItem[] = PRODUCTS;
    try {
      const combined = getCombinedProducts();
      if (Array.isArray(combined) && combined.length > 0) {
        baseList = combined;
      }
    } catch {
      baseList = PRODUCTS;
    }

    const customMap = new Map<string, Record<string, unknown>>();
    try {
      const rawCustom = localStorage.getItem(CUSTOM_PRODUCTS_STORAGE_KEY);
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom);
        if (Array.isArray(parsedCustom)) {
          for (const item of parsedCustom) {
            if (item && item.id !== undefined) {
              customMap.set(
                String(item.id),
                item as unknown as Record<string, unknown>
              );
            }
          }
        }
      }
    } catch {
      // ignore
    }

    const mergedList = baseList.map((p) => {
      const override = customMap.get(String(p.id));
      return override ? ({ ...p, ...override } as ProductItem) : p;
    });

    setAllProducts(mergedList);

    const matched =
      mergedList.find((p) => String(p.id) === productId) ||
      mergedList[0] ||
      null;
    setProduct(matched);

    try {
      const rawSettings = localStorage.getItem(STORE_SETTINGS_STORAGE_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        setStoreSettings((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadProductAndSettings();

    const syncHandler = () => {
      loadProductAndSettings();
    };

    window.addEventListener("storage", syncHandler);
    window.addEventListener("focus", syncHandler);
    return () => {
      window.removeEventListener("storage", syncHandler);
      window.removeEventListener("focus", syncHandler);
    };
  }, [productId]);

  const rawProd = useMemo(
    () => ((product || {}) as unknown as Record<string, unknown>),
    [product]
  );

  const sizeOptions = useMemo(() => {
    if (!product) return [];
    const customList = parseStringList(rawProd.variants);

    if (customList.length > 0) {
      return customList.map((raw) => {
        const struck =
          raw.startsWith("~") && raw.endsWith("~") && raw.length > 2;
        return {
          label: struck ? raw.slice(1, -1).trim() : raw,
          disabled: struck
        };
      });
    }

    const catText = `${product.category || ""} ${product.categoryLabel || ""} ${
      product.subCategory || ""
    }`.toLowerCase();

    if (
      catText.includes("shoe") ||
      catText.includes("sneaker") ||
      catText.includes("loafer") ||
      catText.includes("জুতা") ||
      catText.includes("স্যান্ডেল")
    ) {
      return DEFAULT_SHOE_SIZES.map((s) => ({ label: s, disabled: false }));
    }

    if (
      catText.includes("fashion") ||
      catText.includes("ফ্যাশন") ||
      catText.includes("apparel") ||
      catText.includes("clothing") ||
      catText.includes("পোশাক")
    ) {
      return DEFAULT_FASHION_SIZES.map((s) => ({ label: s, disabled: false }));
    }

    return [];
  }, [product, rawProd]);

  const colorOptions: string[] = useMemo(() => {
    return parseStringList(rawProd.colors);
  }, [rawProd]);

  useEffect(() => {
    const firstEnabled = sizeOptions.find((o) => !o.disabled)?.label || "";
    setSelectedSize((prev) =>
      sizeOptions.some((o) => o.label === prev && !o.disabled)
        ? prev
        : firstEnabled
    );
  }, [sizeOptions]);

  useEffect(() => {
    if (colorOptions.length > 0) {
      setSelectedColor((prev) =>
        colorOptions.includes(prev) ? prev : colorOptions[0]
      );
    } else {
      setSelectedColor("");
    }
  }, [colorOptions]);

  const highlightsList: string[] = useMemo(() => {
    if (!product) return [];

    const fromHighlights = parseLinesList(rawProd.highlights);
    if (fromHighlights.length > 0) return fromHighlights;

    const fromSpec = parseLinesList(product.spec);
    if (fromSpec.length > 0) return fromSpec;

    return [
      "১০০% অরিজিনাল ও যাচাইকৃত মানসম্মত পণ্য",
      "হাতে পেয়ে চেক করে মূল্য পরিশোধের সুবিধা",
      "ঢাকা ও সারাদেশে দ্রুত হোম ডেলিভারি"
    ];
  }, [product, rawProd]);

  const youtubeRawUrl = String(rawProd.youtubeUrl || "").trim();
  const embedUrl = useMemo(
    () => getYouTubeEmbedUrl(youtubeRawUrl),
    [youtubeRawUrl]
  );
  const watchUrl = useMemo(
    () => normalizeYouTubeWatchUrl(youtubeRawUrl),
    [youtubeRawUrl]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const others = allProducts.filter(
      (p) => String(p.id) !== String(product.id)
    );
    const sameCat = others.filter(
      (p) =>
        p.category === product.category ||
        (p.subCategory &&
          product.subCategory &&
          p.subCategory.toLowerCase() === product.subCategory.toLowerCase())
    );
    const merged = [...sameCat, ...others];
    const unique: ProductItem[] = [];
    const seen = new Set<string>();
    for (const item of merged) {
      const k = String(item.id);
      if (!seen.has(k)) {
        seen.add(k);
        unique.push(item);
      }
      if (unique.length >= 4) break;
    }
    return unique;
  }, [allProducts, product]);

  useEffect(() => {
    let hideTimeout: number | undefined;

    const triggerOnce = () => {
      setToastIndex((prev) => (prev + 1) % CONFIRMED_LIVE_ORDERS.length);
      setToastVisible(true);
      hideTimeout = window.setTimeout(() => {
        setToastVisible(false);
      }, 2500);
    };

    const initialDelay = window.setTimeout(triggerOnce, 2000);
    const interval = window.setInterval(triggerOnce, 12000);

    return () => {
      window.clearTimeout(initialDelay);
      window.clearInterval(interval);
      if (hideTimeout) window.clearTimeout(hideTimeout);
    };
  }, []);

  if (!product) {
    return (
      <div className="min-h-screen bg-[#181b16] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <h1 className="text-lg font-extrabold text-[#d99b26]">
            পণ্যটি পাওয়া যায়নি
          </h1>
          <Link
            href="/"
            className="inline-block bg-[#d99b26] text-[#181b16] font-extrabold px-4 py-2 rounded-xl text-xs"
          >
            হোম পেজে ফিরে যান
          </Link>
        </div>
      </div>
    );
  }

  const unitPrice = Number(product.salePrice || product.regularPrice || 0);
  const regularPrice = Number(product.regularPrice || unitPrice);
  const hasDiscount = regularPrice > unitPrice && unitPrice > 0;
  const deliveryCharge =
    deliveryZone === "inside"
      ? Number(storeSettings.insideDhakaCharge) || 70
      : Number(storeSettings.outsideDhakaCharge) || 120;
  const subtotal = unitPrice * quantity;
  const grandTotal = subtotal + deliveryCharge;

  const bannerTitle =
    String(rawProd.bannerTitle || "").trim() ||
    `${product.name} — বিশেষ অফারে অর্ডার করুন`;
  const bannerSubtitle =
    String(rawProd.bannerSubtitle || "").trim() ||
    "হাতে পেয়ে চেক করে বুঝে নিতে পারবেন — ক্যাশ অন ডেলিভারি সুবিধা";

  const waNumber = cleanPhoneForWhatsApp(storeSettings.whatsappNumber);
  const whatsappMsg = encodeURIComponent(
    `আসসালামু আলাইকুম, আমি "${product.name}"${
      selectedSize ? ` (সাইজ: ${selectedSize})` : ""
    }${selectedColor ? ` (কালার: ${selectedColor})` : ""} × ${quantity} অর্ডার করতে চাচ্ছি।`
  );
  const whatsappLink = `https://wa.me/${waNumber}?text=${whatsappMsg}`;
  const currentToast = CONFIRMED_LIVE_ORDERS[toastIndex];

  const handleScrollToOrderForm = () => {
    const el = document.getElementById("product-order-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleMouseMoveZoom = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const clampedX = Math.max(0, Math.min(rawX, rect.width));
    const clampedY = Math.max(0, Math.min(rawY, rect.height));

    const xPercent = rect.width > 0 ? (clampedX / rect.width) * 100 : 50;
    const yPercent = rect.height > 0 ? (clampedY / rect.height) * 100 : 50;

    setZoomPos({
      xPercent,
      yPercent,
      pxX: clampedX,
      pxY: clampedY
    });
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setErrorMsg("অনুগ্রহ করে নাম, মোবাইল নম্বর এবং ঠিকানা লিখুন।");
      return;
    }
    setErrorMsg("");

    const newOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: `${address.trim()} (${
        deliveryZone === "inside" ? "ঢাকার ভিতরে" : "ঢাকার বাহিরে"
      })`,
      productName: product.name,
      variantOrSize: selectedSize || "Standard",
      colorOption: selectedColor || "",
      quantity,
      totalPrice: grandTotal,
      paymentMethod: "ক্যাশ অন ডেলিভারি",
      courierName: "Pathao",
      trackingId: "",
      settled: false,
      settlementRef: "",
      adminNote: note.trim() || "প্রোডাক্ট ডিটেইলস পেজ থেকে অর্ডার",
      status: "Pending",
      createdAt: new Date().toLocaleString("bn-BD")
    };

    try {
      const rawExisting = localStorage.getItem(ORDERS_STORAGE_KEY);
      const existing = rawExisting ? JSON.parse(rawExisting) : [];
      const nextList = Array.isArray(existing)
        ? [newOrder, ...existing]
        : [newOrder];
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(nextList));
      window.dispatchEvent(new Event("storage"));
    } catch {
      // ignore
    }

    setOrderSuccessId(newOrder.id);
    setCustomerName("");
    setPhone("");
    setAddress("");
    setNote("");
  };

  return (
    <div className="min-h-screen bg-[#181b16] text-white font-sans pb-16">
      {/* ১ম সেকশন: টপ বার */}
      <header className="bg-[#1b3b1e] border-b border-[#2e5a32] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="bg-[#234927] hover:bg-[#2b5930] text-[#f7e7c4] border border-[#3d7343] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition"
            >
              ← ব্যাক / হোম
            </Link>
            <Link
              href="/"
              className="text-base sm:text-xl font-extrabold text-white hover:text-[#d99b26] transition"
            >
              RuFaAn BD
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold">
            <span className="hidden md:inline-block text-[#f7e7c4] font-bold">
              অর্ডার করতে আগ্রহী? কল করুন:
            </span>
            <a
              href={`tel:${storeSettings.hotlinePhone}`}
              className="bg-[#1f6f36] hover:bg-[#278742] text-white px-3.5 py-2 rounded-xl transition"
            >
              কল করুন: {storeSettings.hotlinePhone}
            </a>
            <button
              type="button"
              onClick={handleScrollToOrderForm}
              className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] px-4 py-2 rounded-xl cursor-pointer transition"
            >
              অর্ডার করুন
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 space-y-8">
        {/* ২য় সেকশন: টাইটেল ও পাশে "অফারটি সীমিত সময়ের জন্য" + নিচে বড় ও হাইলাইটেড প্রাইস বাটন */}
        <section className="bg-[#1e221b] border border-[#343b30] rounded-2xl px-6 py-8 sm:px-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-2">
            <span className="inline-block bg-[#1b3b1e] text-[#d99b26] border border-[#d99b26]/50 text-xs font-extrabold px-3 py-1 rounded-full">
              {product.categoryLabel || product.category || "বিশেষ অফার"} • হাতে পেয়ে চেক করে বুঝে নিতে পারবেন
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-snug">
              {bannerTitle}
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {bannerSubtitle}
            </p>
          </div>

          <div className="lg:col-span-5 w-full flex flex-col items-stretch space-y-3">
            <div className="w-full bg-[#3b1b1b] text-[#fca5a5] border-2 border-[#d99b26] font-extrabold px-6 py-3 rounded-2xl text-base sm:text-lg lg:text-xl text-center shadow-lg">
              অফারটি সীমিত সময়ের জন্য
            </div>
            <button
              type="button"
              onClick={handleScrollToOrderForm}
              className="w-full bg-[#d99b26] hover:bg-[#eab038] text-[#141712] border-2 border-[#fff3c4] rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition shadow-xl"
            >
              <span className="text-base sm:text-lg lg:text-xl font-black text-[#141712] tracking-tight">
                {hasDiscount
                  ? "বর্তমান প্রাইস / ডিসকাউন্ট প্রাইস"
                  : "বর্তমান প্রাইস"}
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-[#0f120d]">
                  ৳{unitPrice}
                </span>
                {hasDiscount && (
                  <span className="text-sm sm:text-base font-extrabold text-[#3b1b1b] line-through">
                    ৳{regularPrice}
                  </span>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* ৩য় সেকশন: বামে ছবি ও ১ ইঞ্চি নিচে "কেন আমাদের কাছ থেকে নিবেন?"; ডানে ১ ইঞ্চি নিচে ভিডিও রিভিউ ও তার ১ ইঞ্চি নিচে পণ্যের বিবরণ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* বাম পাশ: ২×২ স্কয়ার জুম লেন্সসহ ছবি ও ১ ইঞ্চি (mt-24) নিচে "কেন আমাদের কাছ থেকে নিবেন?" */}
          <div className="lg:col-span-6">
            <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl overflow-hidden">
              <div
                onMouseEnter={() => setZoomActive(true)}
                onMouseLeave={() => setZoomActive(false)}
                onMouseMove={handleMouseMoveZoom}
                className="relative w-full h-80 sm:h-96 bg-[#151813] overflow-hidden cursor-crosshair select-none"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover pointer-events-none block"
                />

                {product.badge && (
                  <span className="absolute top-3 left-3 z-10 bg-[#d99b26] text-[#181b16] text-xs font-extrabold px-3 py-1 rounded-full shadow">
                    {product.badge}
                  </span>
                )}

                {zoomActive && (
                  <div
                    style={{
                      left: `${zoomPos.pxX}px`,
                      top: `${zoomPos.pxY}px`,
                      transform: "translate(-50%, -50%)",
                      backgroundImage: `url("${product.image}")`,
                      backgroundSize: "480% 480%",
                      backgroundPosition: `${zoomPos.xPercent}% ${zoomPos.yPercent}%`,
                      backgroundRepeat: "no-repeat"
                    }}
                    className="hidden sm:block absolute w-48 h-48 border-2 border-[#d99b26] rounded-lg shadow-2xl pointer-events-none z-20 bg-[#151813]"
                  />
                )}

                <span className="absolute bottom-2.5 right-2.5 bg-black/75 text-[#f7e7c4] text-[11px] font-bold px-2.5 py-1 rounded-md pointer-events-none z-10">
                  কার্সার নিয়ে ২×২ জুম দেখুন
                </span>
              </div>

              <div className="p-4 sm:p-5 bg-gradient-to-b from-[#1e221b] to-[#171a15]">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  {product.name}
                </h2>
              </div>
            </div>

            {/* কেন আমাদের কাছ থেকে নিবেন? */}
            <div className="mt-24 bg-[#1e221b] border border-[#343b30] rounded-2xl p-4 sm:p-6 space-y-3">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#d99b26]">
                কেন আমাদের কাছ থেকে নিবেন?
              </h3>
              <ul className="space-y-1.5 text-sm sm:text-base text-[#f7e7c4]">
                {highlightsList.map((feat, idx) => (
                  <li
                    key={`${feat}-${idx}`}
                    className="flex items-center gap-2.5 bg-[#161914]/85 border border-[#2c3329] rounded-lg px-3 py-1.5"
                  >
                    <span className="text-[#4be885] font-extrabold text-sm leading-none shrink-0">
                      ✓
                    </span>
                    <span className="font-semibold leading-snug">
                      {feat}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ডান পাশ: বামের পণ্য থেকে ১ ইঞ্চি (mt-24) ডাউনে ভিডিও রিভিউ + তার ১ ইঞ্চি (mt-24) নিচে লেফট-অ্যালাইনড পণ্যের বিবরণ */}
          <div className="lg:col-span-6">
            <div
              id="product-video-review"
              className="mt-24 bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white">
                  ভিডিও রিভিউ
                </h2>
                <span className="text-xs bg-[#1b3b1e] text-[#d99b26] px-3 py-1 rounded-full font-bold">
                  YouTube Review
                </span>
              </div>

              {embedUrl ? (
                <div className="space-y-2.5">
                  <div className="w-full aspect-video rounded-xl overflow-hidden border border-[#343b30] bg-black">
                    <iframe
                      key={embedUrl}
                      src={embedUrl}
                      title={`${product.name} ভিডিও রিভিউ`}
                      className="w-full h-full block"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                  {watchUrl && (
                    <div className="text-center">
                      <a
                        href={watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs sm:text-sm font-extrabold text-[#d99b26] hover:underline break-all"
                      >
                        YouTube লিংক: {watchUrl} ↗
                      </a>
                    </div>
                  )}
                </div>
              ) : watchUrl ? (
                <div className="rounded-xl border border-[#3d4638] bg-[#161914] p-5 text-center space-y-2.5">
                  <p className="text-sm font-extrabold text-white">
                    ভিডিও রিভিউ লিংক যুক্ত করা হয়েছে
                  </p>
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block bg-[#d99b26] text-[#181b16] font-extrabold px-4 py-2 rounded-xl text-xs break-all"
                  >
                    YouTube-এ ভিডিও দেখুন: {watchUrl} ↗
                  </a>
                </div>
              ) : (
                <div className="aspect-video max-h-72 rounded-xl border border-dashed border-[#3d4638] bg-[#161914] flex flex-col items-center justify-center text-center p-5 space-y-2">
                  <span className="text-3xl text-[#d99b26] font-extrabold">
                    ▶
                  </span>
                  <p className="text-sm font-extrabold text-white">
                    ভিডিও রিভিউ সেকশন
                  </p>
                  <p className="text-xs text-neutral-400 max-w-sm">
                    অ্যাডমিন প্যানেলে পণ্য পোস্ট বা এডিট করার সময় YouTube ভিডিও লিংক দিলে এখানে ভিডিও প্লেয়ার ও লিংক দেখা যাবে।
                  </p>
                </div>
              )}
            </div>

            {/* পণ্যের বিবরণ */}
            <div className="mt-24 bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-3 text-left">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#d99b26] text-left">
                পণ্যের বিবরণ
              </h3>
              <div className="bg-[#141712] border-l-4 border-[#d99b26] rounded-xl p-4 text-left">
                <p className="font-serif text-base sm:text-lg text-[#f7e7c4] leading-relaxed tracking-wide whitespace-pre-line text-left">
                  {product.description}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* নিচে মিডিলে সেন্টার অ্যালাইন অর্ডার করুন সেকশন */}
        <section className="pt-2">
          <div
            id="product-order-form"
            className="max-w-3xl mx-auto w-full bg-[#1e221b] border border-[#d99b26]/70 rounded-2xl p-5 sm:p-8 space-y-5 shadow-xl"
          >
            <div className="text-center border-b border-[#2e352b] pb-3">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#d99b26]">
                অর্ডার করুন
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 mt-0.5">
                সাইজ, কালার ও ডেলিভারি এলাকা নির্বাচন করে অর্ডার কনফার্ম করুন
              </p>
            </div>

            <div className="bg-[#161914] border border-[#d99b26]/50 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-neutral-400">বর্তমান মূল্য</p>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="text-2xl sm:text-3xl font-extrabold text-[#d99b26]">
                      ৳{unitPrice}
                    </span>
                    {regularPrice > unitPrice && (
                      <span className="text-sm text-neutral-400 line-through">
                        ৳{regularPrice}
                      </span>
                    )}
                  </div>
                </div>

                <span className="bg-[#1b3b1e] text-[#4be885] border border-[#4be885]/50 text-sm sm:text-base font-extrabold px-4 py-2 rounded-xl shadow-sm">
                  ক্যাশ অন ডেলিভারি
                </span>
              </div>

              {(sizeOptions.length > 0 || colorOptions.length > 0) && (
                <div className="border-t border-[#2a3027] pt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {sizeOptions.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs sm:text-sm font-extrabold text-[#f7e7c4]">
                        সাইজ নির্বাচন করুন:
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {sizeOptions.map((opt) => {
                          const active = selectedSize === opt.label;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              disabled={opt.disabled}
                              onClick={() => setSelectedSize(opt.label)}
                              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border transition ${
                                opt.disabled
                                  ? "line-through text-neutral-500 border-[#2b3027] bg-[#1e221b] cursor-not-allowed"
                                  : active
                                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26] cursor-pointer"
                                  : "bg-[#22251f] text-white border-[#3d4638] hover:border-[#d99b26] cursor-pointer"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {colorOptions.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs sm:text-sm font-extrabold text-[#f7e7c4]">
                        কালার সিলেক্ট করুন:
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {colorOptions.map((col) => {
                          const active = selectedColor === col;
                          return (
                            <button
                              key={col}
                              type="button"
                              onClick={() => setSelectedColor(col)}
                              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border cursor-pointer transition ${
                                active
                                  ? "bg-[#1f6f36] text-white border-[#4be885]"
                                  : "bg-[#22251f] text-[#f7e7c4] border-[#3d4638] hover:border-[#d99b26]"
                              }`}
                            >
                              {col}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs text-red-300 font-bold bg-red-950/50 border border-red-800/60 p-3 rounded-xl">
                {errorMsg}
              </p>
            )}

            {orderSuccessId && (
              <div className="bg-[#1b3b1e] border border-[#d99b26] text-[#f5d08a] p-4 rounded-xl text-xs sm:text-sm font-bold space-y-1">
                <p>
                  ধন্যবাদ! আপনার অর্ডার ({orderSuccessId}) সফলভাবে রিসিভ করা হয়েছে।
                </p>
                <p className="text-xs text-[#f7e7c4]">
                  অর্ডারটি অ্যাডমিন প্যানেলে যুক্ত হয়েছে; আমাদের প্রতিনিধি দ্রুত যোগাযোগ করবেন।
                </p>
              </div>
            )}

            <form
              onSubmit={handleOrderSubmit}
              className="space-y-4 text-xs sm:text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-[#f7e7c4] mb-1.5">
                    কোয়ান্টিটি
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 rounded-lg bg-[#232720] border border-[#3d4638] font-extrabold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-extrabold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-9 h-9 rounded-lg bg-[#232720] border border-[#3d4638] font-extrabold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-8 w-full bg-[#161914] border border-[#d99b26]/60 rounded-xl p-3 space-y-2">
                  <label className="block text-xs sm:text-sm font-extrabold text-[#d99b26]">
                    ডেলিভারি এলাকা নির্বাচন করুন *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDeliveryZone("inside")}
                      className={`w-full py-2.5 px-3.5 rounded-lg border text-sm sm:text-base font-extrabold cursor-pointer transition ${
                        deliveryZone === "inside"
                          ? "bg-[#d99b26] text-[#181b16] border-[#d99b26] ring-2 ring-[#d99b26]/40"
                          : "bg-[#22251f] text-[#f7e7c4] border-[#3d4638] hover:border-[#d99b26]"
                      }`}
                    >
                      ঢাকার ভিতরে (৳{storeSettings.insideDhakaCharge})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryZone("outside")}
                      className={`w-full py-2.5 px-3.5 rounded-lg border text-sm sm:text-base font-extrabold cursor-pointer transition ${
                        deliveryZone === "outside"
                          ? "bg-[#d99b26] text-[#181b16] border-[#d99b26] ring-2 ring-[#d99b26]/40"
                          : "bg-[#22251f] text-[#f7e7c4] border-[#3d4638] hover:border-[#d99b26]"
                      }`}
                    >
                      ঢাকার বাইরে (৳{storeSettings.outsideDhakaCharge})
                    </button>
                  </div>
                </div>
              </div>

              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="আপনার পুরো নাম *"
                className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              />

              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="মোবাইল নম্বর (01XXXXXXXXX) *"
                className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              />

              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="সম্পূর্ণ ঠিকানা (রোড / বাসা / থানা / জেলা) *"
                className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              />

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="অতিরিক্ত কোনো নোট (ঐচ্ছিক)"
                className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              />

              <div className="bg-[#161914] border border-[#343b30] rounded-xl p-3.5 flex items-center justify-between text-xs sm:text-sm font-bold">
                <span>
                  পণ্য: ৳{subtotal} + ডেলিভারি: ৳{deliveryCharge}
                </span>
                <span className="text-base sm:text-lg font-extrabold text-[#d99b26]">
                  সর্বমোট: ৳{grandTotal}
                </span>
              </div>

              <button
                type="submit"
                className="w-full bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold py-3 rounded-xl text-sm cursor-pointer transition"
              >
                অর্ডার কনফার্ম করুন
              </button>
            </form>

            <div className="border-t border-[#2e352b] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#1f6f36] hover:bg-[#278742] text-white font-extrabold px-4 py-2 rounded-xl transition"
              >
                WhatsApp-এ অর্ডার করুন
              </a>
              <a
                href={`tel:${storeSettings.hotlinePhone}`}
                className="bg-[#232720] hover:bg-[#2d3229] text-[#f7e7c4] border border-[#3d4638] font-extrabold px-4 py-2 rounded-xl transition"
              >
                কল করুন: {storeSettings.hotlinePhone}
              </a>
            </div>
          </div>
        </section>

        {/* নিচের দিকে রিলেটেড / আরো পণ্য */}
        {relatedProducts.length > 0 && (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-2xl font-extrabold text-[#f7e7c4]">
                আরো পণ্য দেখুন
              </h2>
              <Link
                href="/"
                className="text-xs sm:text-sm text-[#d99b26] hover:underline font-bold"
              >
                সব পণ্য →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedProducts.map((rel) => (
                <Link
                  key={String(rel.id)}
                  href={`/product/${rel.id}`}
                  className="bg-[#1e221b] border border-[#343b30] hover:border-[#d99b26] rounded-2xl overflow-hidden transition group block"
                >
                  <div className="w-full h-56 bg-[#151813] overflow-hidden">
                    <img
                      src={rel.image}
                      alt={rel.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="text-sm font-extrabold text-white truncate">
                      {rel.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#d99b26]">
                        ৳{rel.salePrice}
                      </span>
                      {rel.regularPrice > rel.salePrice && (
                        <span className="text-xs text-neutral-400 line-through">
                          ৳{rel.regularPrice}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* নিচে মিডিলে চিকন ১ লাইনের নোটিফিকেশন */}
      {toastVisible && (
        <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div className="bg-[#1b3b1e]/95 border border-[#d99b26] text-[#f7e7c4] px-3 py-1 rounded-md shadow-md text-xs font-semibold whitespace-nowrap">
            {currentToast.buyer} {currentToast.area} থেকে অর্ডার কনফার্ম করেছেন
          </div>
        </div>
      )}
    </div>
  );
}