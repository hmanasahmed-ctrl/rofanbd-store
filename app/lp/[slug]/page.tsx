"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  LandingPageItem,
  getLandingPages,
  normalizeSlug
} from "../../../data/landingStore";
import { PRODUCTS, ProductItem } from "../../../data/products";
import { getCombinedProducts } from "../../../data/catalogStore";

interface StoreSettingsState {
  insideDhakaCharge: string;
  outsideDhakaCharge: string;
  hotlinePhone: string;
  whatsappNumber: string;
}

const STORE_SETTINGS_STORAGE_KEY = "rufaanbd_store_settings_v1";
const ORDERS_STORAGE_KEY = "rufaanbd_admin_orders_v1";
const FASHION_DEFAULT_VARIANTS = ["S", "M", "L", "XL"];

const CONFIRMED_LIVE_ORDERS = [
  { buyer: "সাব্বির আহমেদ", area: "রাজশাহী" },
  { buyer: "মেহেদী হাসান", area: "উত্তরা, ঢাকা" },
  { buyer: "নুসরাত জাহান", area: "চট্টগ্রাম" },
  { buyer: "রাকিবুল ইসলাম", area: "মিরপুর, ঢাকা" },
  { buyer: "তাসনিম আক্তার", area: "সিলেট" },
  { buyer: "ফারহানা ইয়াসমিন", area: "খুলনা" }
];

function safeDecodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw || "").trim();
  } catch {
    return String(raw || "").trim();
  }
}

function extractYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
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

function cleanPhoneForWhatsApp(raw?: string): string {
  const digits = String(raw || "01700000000").replace(/\D/g, "");
  if (!digits) return "8801700000000";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return `880${digits}`;
}

export default function DynamicLandingPage() {
  const params = useParams<{ slug: string }>();
  const rawSlug = String(params?.slug || "");
  const decodedSlug = safeDecodeSlug(rawSlug);

  const [loading, setLoading] = useState<boolean>(true);
  const [landing, setLanding] = useState<LandingPageItem | null>(null);
  const [showcaseItems, setShowcaseItems] = useState<
    { id: string; name: string; image: string; price: number }[]
  >([]);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string>("");

  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryZone, setDeliveryZone] = useState<"inside" | "outside">(
    "inside"
  );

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

  useEffect(() => {
    setLoading(true);
    const pages = getLandingPages();

    const targetLower = decodedSlug.toLowerCase();
    const targetNormalized = normalizeSlug(decodedSlug).toLowerCase();

    const matched =
      pages.find((p) => {
        const pSlug = String(p.slug || "").trim().toLowerCase();
        const pNorm = normalizeSlug(pSlug).toLowerCase();
        return (
          pSlug === targetLower ||
          pSlug === targetNormalized ||
          pNorm === targetLower ||
          pNorm === targetNormalized
        );
      }) || null;

    setLanding(matched);

    if (matched) {
      let allProds: ProductItem[] = PRODUCTS;
      try {
        const combined = getCombinedProducts();
        if (Array.isArray(combined) && combined.length > 0) {
          allProds = combined;
        }
      } catch {
        allProds = PRODUCTS;
      }

      const linkedProduct = matched.productId
        ? allProds.find((p) => String(p.id) === String(matched.productId))
        : undefined;

      const linkedRaw = (linkedProduct || {}) as unknown as Record<
        string,
        unknown
      >;
      const vid =
        String(matched.videoUrl || "").trim() ||
        String(linkedRaw.youtubeUrl || "").trim();
      setResolvedVideoUrl(vid);

      const offerVal = Number(matched.offerPrice || matched.regularPrice || 0);
      const customShowcase = Array.isArray(matched.showcaseImages)
        ? matched.showcaseImages.map((u) => u.trim()).filter(Boolean)
        : [];

      if (customShowcase.length > 0) {
        const primaryCard = {
          id: `${matched.id}-hero`,
          name: matched.productName || matched.title,
          image: matched.heroImage,
          price: offerVal
        };
        const extraCards = allProds
          .filter((p) => String(p.id) !== String(matched.productId))
          .slice(0, 3)
          .map((p) => ({
            id: String(p.id),
            name: p.name,
            image: p.image,
            price: Number(p.salePrice || p.regularPrice || offerVal)
          }));
        const merged = [primaryCard, ...extraCards];

        setShowcaseItems(
          customShowcase.slice(0, 4).map((imgUrl, idx) => ({
            id: `${matched.id}-sc-${idx}`,
            name: merged[idx]?.name || matched.productName || matched.title,
            image: imgUrl,
            price: merged[idx]?.price ?? offerVal
          }))
        );
      } else {
        const primaryCard = {
          id: matched.id,
          name: matched.productName || matched.title,
          image: matched.heroImage,
          price: offerVal
        };

        const extraCards = allProds
          .filter((p) => String(p.id) !== String(matched.productId))
          .slice(0, 2)
          .map((p) => ({
            id: String(p.id),
            name: p.name,
            image: p.image,
            price: Number(p.salePrice || p.regularPrice || offerVal)
          }));

        setShowcaseItems([primaryCard, ...extraCards].slice(0, 3));
      }
    }

    try {
      const rawSettings = localStorage.getItem(STORE_SETTINGS_STORAGE_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        setStoreSettings((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore
    }

    setLoading(false);
  }, [decodedSlug]);

  const effectiveVariants: string[] = useMemo(() => {
    if (!landing) return [];
    const customList = Array.isArray(landing.variants)
      ? landing.variants.map((v) => String(v).trim()).filter(Boolean)
      : [];

    if (customList.length > 0) {
      return customList;
    }

    if (landing.categoryType === "accessories") {
      return [];
    }

    return FASHION_DEFAULT_VARIANTS;
  }, [landing]);

  useEffect(() => {
    if (effectiveVariants.length > 0) {
      setSelectedVariant((prev) =>
        effectiveVariants.includes(prev) ? prev : effectiveVariants[0]
      );
    } else {
      setSelectedVariant("");
    }
  }, [effectiveVariants]);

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

  const embedUrl = useMemo(
    () => getYouTubeEmbedUrl(resolvedVideoUrl),
    [resolvedVideoUrl]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#181b16] text-white flex items-center justify-center p-6">
        <p className="text-sm font-bold text-[#d99b26]">
          ল্যান্ডিং পেজ লোড হচ্ছে...
        </p>
      </div>
    );
  }

  if (!landing) {
    return (
      <div className="min-h-screen bg-[#181b16] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3 max-w-md">
          <h1 className="text-lg font-extrabold text-[#d99b26]">
            ল্যান্ডিং পেজটি পাওয়া যায়নি
          </h1>
          <p className="text-xs text-neutral-300">
            স্লাগ: <span className="font-mono text-white">{decodedSlug}</span> — এই লিংকটি নিষ্ক্রিয় হতে পারে অথবা অ্যাডমিন প্যানেল থেকে মুছে ফেলা হয়েছে।
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Link
              href="/admin"
              className="inline-block bg-[#1b3b1e] text-[#f7e7c4] border border-[#3d6e42] font-extrabold px-4 py-2 rounded-xl text-xs"
            >
              অ্যাডমিন প্যানেল
            </Link>
            <Link
              href="/"
              className="inline-block bg-[#d99b26] text-[#181b16] font-extrabold px-4 py-2 rounded-xl text-xs"
            >
              হোম পেজে যান
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const unitPrice = Number(landing.offerPrice || landing.regularPrice || 0);
  const deliveryCharge =
    deliveryZone === "inside"
      ? Number(storeSettings.insideDhakaCharge) || 70
      : Number(storeSettings.outsideDhakaCharge) || 120;
  const subtotal = unitPrice * quantity;
  const grandTotal = subtotal + deliveryCharge;

  const waNumber = cleanPhoneForWhatsApp(storeSettings.whatsappNumber);
  const inboxMessage = encodeURIComponent(
    `আসসালামু আলাইকুম, আমি "${landing.title}" (${
      selectedVariant ? `সাইজ: ${selectedVariant}, ` : ""
    }পরিমাণ: ${quantity}, মোট: ৳${grandTotal}) অর্ডার করতে চাচ্ছি।`
  );
  const whatsappLink = `https://wa.me/${waNumber}?text=${inboxMessage}`;
  const currentToast = CONFIRMED_LIVE_ORDERS[toastIndex];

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
      productName: `${landing.productName} [LP: /lp/${landing.slug}]`,
      variantOrSize: selectedVariant || "Standard",
      quantity,
      totalPrice: grandTotal,
      paymentMethod: "ক্যাশ অন ডেলিভারি",
      courierName: "Pathao",
      trackingId: "",
      settled: false,
      settlementRef: "",
      adminNote: note.trim() || `ল্যান্ডিং পেজ: ${landing.title}`,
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
      <header className="bg-[#1b3b1e] border-b border-[#2e5a32] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-base sm:text-xl font-extrabold text-white hover:text-[#d99b26]"
          >
            RuFaAn BD
          </Link>

          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#1f6f36] hover:bg-[#278742] text-white px-3 py-2 rounded-xl transition"
            >
              ইনবক্স / WhatsApp
            </a>
            <a
              href="#lp-order-form"
              className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] px-4 py-2 rounded-xl transition"
            >
              অফার লুফে নিন
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 space-y-8">
        <section className="bg-[#1e221b] border border-[#343b30] rounded-2xl px-6 py-10 sm:px-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <span className="inline-block bg-[#1b3b1e] text-[#d99b26] border border-[#d99b26]/50 text-xs font-extrabold px-3 py-1 rounded-full">
              বিশেষ অফার • স্টক ক্লিয়ারেন্স
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-snug">
              {landing.title}
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {landing.subtitle}
            </p>
          </div>

          <div className="lg:col-span-4 bg-[#161914] border border-[#d99b26]/70 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-2.5">
            <span className="text-xs sm:text-sm font-bold text-[#f7e7c4]">
              বিশেষ অফারে মূল্য
            </span>
            <div className="flex items-baseline justify-center gap-2.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#d99b26]">
                ৳{unitPrice}
              </span>
              {landing.regularPrice > unitPrice && (
                <span className="text-sm text-neutral-400 line-through">
                  ৳{landing.regularPrice}
                </span>
              )}
            </div>
            <a
              href="#lp-order-form"
              className="w-full text-center bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition"
            >
              অফার লুফে নিন →
            </a>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-xl font-extrabold text-[#f7e7c4]">
              কালেকশন শোকেস
            </h2>
            <span className="text-xs text-neutral-400">
              হাতে পেয়ে চেক করে পেমেন্ট সুবিধা
            </span>
          </div>

          <div
            className={`w-full grid grid-cols-1 sm:grid-cols-2 ${
              showcaseItems.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            } gap-4`}
          >
            {showcaseItems.map((item) => (
              <div
                key={item.id}
                className="bg-[#1e221b] border border-[#343b30] hover:border-[#d99b26] rounded-2xl overflow-hidden transition group"
              >
                <div className="w-full h-64 sm:h-72 overflow-hidden bg-[#151813]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <p className="font-extrabold text-sm text-white truncate">
                    {item.name}
                  </p>
                  <span className="text-sm font-extrabold text-[#d99b26] shrink-0">
                    ৳{item.price}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#1e221b] border border-[#343b30] rounded-2xl px-6 py-10 sm:px-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#d99b26]">
              কেন এই অফারটি নিবেন?
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-neutral-100 leading-relaxed whitespace-pre-line">
              {landing.description}
            </p>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              আরামদায়ক ফিট, টেকসই ফ্যাব্রিক এবং সাশ্রয়ী অফার মূল্যে সেরা মান নিশ্চিত করতে এই বিশেষ ক্যাম্পেইনটি সাজানো হয়েছে।
            </p>
          </div>

          <div className="lg:col-span-6 bg-[#161914] border border-[#2f362c] rounded-2xl p-6 sm:p-7 space-y-4">
            <h3 className="text-lg sm:text-xl font-extrabold text-white">
              এই অফারের মূল সুবিধাসমূহ
            </h3>
            <ul className="space-y-3 text-sm sm:text-base lg:text-lg text-[#f7e7c4]">
              {landing.features.map((feat, idx) => (
                <li key={`${feat}-${idx}`} className="flex items-start gap-2.5">
                  <span className="text-[#4be885] font-extrabold">✓</span>
                  <span className="leading-relaxed">{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white">
              ভিডিও রিভিউ ও বাস্তব লুক
            </h2>
            <span className="text-xs bg-[#1b3b1e] text-[#d99b26] px-3 py-1 rounded-full font-bold">
              Video Review
            </span>
          </div>

          {embedUrl ? (
            <div className="w-full max-w-4xl mx-auto aspect-video rounded-2xl overflow-hidden border border-[#343b30] bg-black">
              <iframe
                key={embedUrl}
                src={embedUrl}
                title={landing.title}
                className="w-full h-full block"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="w-full max-w-4xl mx-auto aspect-video max-h-80 rounded-2xl border border-dashed border-[#3d4638] bg-[#161914] flex flex-col items-center justify-center text-center p-6 space-y-2">
              <span className="text-3xl text-[#d99b26] font-extrabold">▶</span>
              <p className="text-sm sm:text-base font-extrabold text-white">
                প্রোডাক্ট রিভিউ ভিডিও সেকশন
              </p>
              <p className="text-xs text-neutral-400 max-w-md">
                অ্যাডমিন প্যানেলে ল্যান্ডিং পেজ বা যুক্ত পণ্যে YouTube লিংক দিলে এখানে ভিডিও রিভিউ প্লে হবে।
              </p>
            </div>
          )}
        </section>

        <section
          id="lp-order-form"
          className="bg-[#1e221b] border border-[#d99b26]/60 rounded-2xl p-5 sm:p-8 max-w-4xl mx-auto space-y-6"
        >
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#d99b26]">
              সরাসরি অর্ডার করুন
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300">
              নিচের ফর্ম পূরণ করে অর্ডার কনফার্ম করুন অথবা ইনবক্স / WhatsApp-এ যোগাযোগ করুন
            </p>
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
                আমাদের প্রতিনিধি দ্রুত আপনার সাথে যোগাযোগ করবেন এবং অর্ডারটি অ্যাডমিন প্যানেলে যুক্ত হয়েছে।
              </p>
            </div>
          )}

          <form onSubmit={handleOrderSubmit} className="space-y-4 text-xs sm:text-sm">
            {effectiveVariants.length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs sm:text-sm font-extrabold text-[#f7e7c4]">
                  সাইজ নির্বাচন করুন:
                </label>
                <div className="flex flex-wrap gap-2">
                  {effectiveVariants.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border cursor-pointer transition ${
                        selectedVariant === v
                          ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                          : "bg-[#22251f] text-white border-[#3d4638] hover:border-[#d99b26]"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#f7e7c4] mb-1.5">
                  পরিমাণ
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-lg bg-[#232720] border border-[#3d4638] font-extrabold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-extrabold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-9 h-9 rounded-lg bg-[#232720] border border-[#3d4638] font-extrabold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-[#161914] border border-[#d99b26]/50 rounded-xl p-2.5 space-y-1.5">
                <label className="block text-xs font-extrabold text-[#d99b26]">
                  ডেলিভারি এলাকা নির্বাচন করুন *
                </label>
                <div className="flex gap-2 text-xs font-extrabold">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone("inside")}
                    className={`flex-1 py-2 px-3 rounded-lg border cursor-pointer transition ${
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
                    className={`flex-1 py-2 px-3 rounded-lg border cursor-pointer transition ${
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
              placeholder="অতিরিক্ত কোনো নোট বা ইনবক্স নির্দেশনা (ঐচ্ছিক)"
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

          <div className="border-t border-[#2e352b] pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-neutral-300 font-semibold">
              ইনবক্স বা মেসেজে অর্ডার প্রসেস করতে চাইলে:
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#1f6f36] hover:bg-[#278742] text-white font-extrabold px-4 py-2 rounded-xl transition"
              >
                ইনবক্স / WhatsApp-এ অর্ডার করুন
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
      </main>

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