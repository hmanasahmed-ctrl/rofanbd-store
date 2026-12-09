"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PRODUCTS,
  CATEGORY_MENU,
  MainCategoryKey,
  ProductItem
} from "../data/products";
import {
  CUSTOM_PRODUCTS_STORAGE_KEY,
  HIDDEN_PRODUCTS_STORAGE_KEY,
  getCombinedProducts
} from "../data/catalogStore";

const FALLBACK_BANNER_URL =
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80";

const MAIN_BANNER_CANDIDATES = [
  "/Banner",
  "/Banner.jpg",
  "/Banner.png",
  "/Banner.jpeg",
  "/Banner.webp",
  "/banner.jpg",
  "/banner.png",
  FALLBACK_BANNER_URL
];

const SLIDE_2_CANDIDATES = [
  "/banner2.jpg",
  "/banner2.png",
  "/banner2.webp",
  "/Banner",
  "/Banner.jpg",
  FALLBACK_BANNER_URL
];

const SLIDE_3_CANDIDATES = [
  "/banner3.jpg",
  "/banner3.png",
  "/banner3.webp",
  "/Banner",
  "/Banner.jpg",
  FALLBACK_BANNER_URL
];

const MID_BANNER_CANDIDATES = [
  "/mid-banner.jpg",
  "/mid-banner.png",
  "/mid-banner.jpeg",
  "/mid-banner.webp",
  "/mid-banner",
  FALLBACK_BANNER_URL
];

const FACEBOOK_PAGE_URL = "https://www.facebook.com/RuFaAnBD";
const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@rufaanbd";
const WHATSAPP_NUMBER = "8801867401909";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "আসসালামু আলাইকুম, RuFaAn BD থেকে পণ্য সম্পর্কে জানতে চাই।"
)}`;

function hasSection(
  item: { sections?: unknown } | null | undefined,
  sectionName: string
): boolean {
  return Array.isArray(item?.sections) && item.sections.includes(sectionName);
}

function safeIncludes(haystack: unknown, needle: string): boolean {
  if (typeof haystack !== "string") return false;
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

function openSocialSmartLink(
  e: React.MouseEvent<HTMLAnchorElement>,
  platform: "facebook" | "youtube",
  webUrl: string
) {
  if (typeof window === "undefined") return;
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (!isAndroid && !isIOS) {
    return;
  }

  e.preventDefault();

  if (isAndroid) {
    if (platform === "facebook") {
      const intentUrl =
        "intent://facewebmodal/f?href=https://www.facebook.com/RuFaAnBD#Intent;scheme=fb;package=com.facebook.katana;S.browser_fallback_url=" +
        encodeURIComponent(webUrl) +
        ";end";
      window.location.href = intentUrl;
      return;
    }
    if (platform === "youtube") {
      const intentUrl =
        "intent://www.youtube.com/@rufaanbd#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=" +
        encodeURIComponent(webUrl) +
        ";end";
      window.location.href = intentUrl;
      return;
    }
  }

  if (isIOS) {
    const appScheme =
      platform === "facebook"
        ? "fb://profile"
        : "youtube://www.youtube.com/@rufaanbd";
    const start = Date.now();
    window.location.href = appScheme;
    setTimeout(() => {
      if (Date.now() - start < 1800) {
        window.open(webUrl, "_blank", "noopener,noreferrer");
      }
    }, 1100);
    return;
  }

  window.open(webUrl, "_blank", "noopener,noreferrer");
}

type PaymentMethodKey = "bKash" | "Nagad" | "Rocket";

const PAYMENT_INFO: Record<
  PaymentMethodKey,
  {
    title: string;
    accentBg: string;
    badgeText: string;
    logoSrc: string;
    accountNumber: string;
    accountType: string;
    instruction: string;
  }
> = {
  bKash: {
    title: "বিকাশ পেমেন্ট",
    accentBg: "bg-[#e2136e]",
    badgeText: "বিকাশ",
    logoSrc: "/bkash.png",
    accountNumber: "01867401909",
    accountType: "Personal / Send Money",
    instruction:
      "নিচের বিকাশ নম্বরে Send Money করে আপনার বিকাশ নম্বর, টাকার পরিমাণ ও ট্রানজেকশন আইডি (TrxID) দিন।"
  },
  Nagad: {
    title: "নগদ পেমেন্ট",
    accentBg: "bg-[#f36f21]",
    badgeText: "নগদ",
    logoSrc: "/nagad.png",
    accountNumber: "01867401909",
    accountType: "Personal / Send Money",
    instruction:
      "নিচের নগদ নম্বরে Send Money করে আপনার নগদ নম্বর, টাকার পরিমাণ ও ট্রানজেকশন আইডি (TrxID) দিন।"
  },
  Rocket: {
    title: "রকেট পেমেন্ট",
    accentBg: "bg-[#8c3494]",
    badgeText: "রকেট",
    logoSrc: "/rocket.png",
    accountNumber: "01867401909",
    accountType: "Personal / Send Money",
    instruction:
      "নিচের রকেট নম্বরে Send Money করে আপনার রকেট নম্বর, টাকার পরিমাণ ও ট্রানজেকশন আইডি (TrxID) দিন।"
  }
};

const LIVE_ORDERS: { district: string; name: string }[] = [
  { district: "মৌলভীবাজার", name: "মিস তৃষা" },
  { district: "শরীয়তপুর", name: "মিস নন্দিনী" },
  { district: "কুড়িগ্রাম", name: "মিস ঝর্ণা" },
  { district: "কুমিল্লা", name: "নজরুল ইসলাম" },
  { district: "ঢাকা", name: "তানভীর আহমেদ" },
  { district: "চট্টগ্রাম", name: "সাদিয়া আফরিন" },
  { district: "সিলেট", name: "মাহমুদুল হাসান" },
  { district: "রাজশাহী", name: "ফারহানা ইয়াসমিন" },
  { district: "খুলনা", name: "রাকিবুল ইসলাম" },
  { district: "রংপুর", name: "মিস নুসরাত জাহান" },
  { district: "বগুড়া", name: "আশরাফুল আলম" },
  { district: "যশোর", name: "মিস তাসনিমা" },
  { district: "ময়মনসিংহ", name: "শরিফুল ইসলাম" },
  { district: "বরিশাল", name: "মিস লাবণ্য" },
  { district: "গাজীপুর", name: "জাহিদুল হক" },
  { district: "নারায়ণগঞ্জ", name: "মিস রূপা" },
  { district: "টাঙ্গাইল", name: "সোহাগ মিয়া" },
  { district: "দিনাজপুর", name: "মিস মিম" },
  { district: "পাবনা", name: "কামরুল হাসান" },
  { district: "ফেনী", name: "মিস সুমাইয়া" },
  { district: "নোয়াখালী", name: "রেজাউল করিম" },
  { district: "কক্সবাজার", name: "মিস জেরিন" },
  { district: "সাতক্ষীরা", name: "হাবিবুর রহমান" },
  { district: "কুষ্টিয়া", name: "মিস মৌসুমী" },
  { district: "ফরিদপুর", name: "মিজানুর রহমান" },
  { district: "জামালপুর", name: "মিস পপি" },
  { district: "কিশোরগঞ্জ", name: "সাইফুল ইসলাম" },
  { district: "নরসিংদী", name: "মিস আঁখি" },
  { district: "ব্রাহ্মণবাড়িয়া", name: "তারেক আজিজ" },
  { district: "চাঁদপুর", name: "মিস নিপা" },
  { district: "লক্ষ্মীপুর", name: "ইমরান হোসেন" },
  { district: "হবিগঞ্জ", name: "মাসুদ রানা" },
  { district: "সুনামগঞ্জ", name: "মিস প্রিয়া" },
  { district: "নেত্রকোনা", name: "আনোয়ার হোসেন" },
  { district: "শেরপুর", name: "মিস শিলা" },
  { district: "মানিকগঞ্জ", name: "মিলন মাহমুদ" },
  { district: "মুন্সীগঞ্জ", name: "মিস সাথী" },
  { district: "রাজবাড়ী", name: "সজীব খান" },
  { district: "মাদারীপুর", name: "মিস কনা" },
  { district: "গোপালগঞ্জ", name: "মিস নদী" },
  { district: "বাগেরহাট", name: "রফিকুল গাজী" },
  { district: "নড়াইল", name: "মিস ইতি" },
  { district: "চুয়াডাঙ্গা", name: "বিল্লাল হোসেন" },
  { district: "মেহেরপুর", name: "মিস ডলি" },
  { district: "ঝিনাইদহ", name: "আব্দুল্লাহ আল মামুন" },
  { district: "মাগুরা", name: "মিস শিমু" },
  { district: "নাটোর", name: "নাজমুল হুদা" },
  { district: "নওগাঁ", name: "মিস রিনা" },
  { district: "চাঁপাইনবাবগঞ্জ", name: "মনিরুল ইসলাম" },
  { district: "জয়পুরহাট", name: "মিস চৈতি" },
  { district: "নীলফামারী", name: "খায়রুল ইসলাম" },
  { district: "লালমনিরহাট", name: "মিস মিতু" },
  { district: "ঠাকুরগাঁও", name: "শামীম রেজা" },
  { district: "পঞ্চগড়", name: "মিস বীথি" },
  { district: "বান্দরবান", name: "উচিং মারমা" },
  { district: "খাগড়াছড়ি", name: "মিস তমা" },
  { district: "রাঙামাটি", name: "বিপ্লব চাকমা" },
  { district: "ভোলা", name: "মিস রুমানা" },
  { district: "পটুয়াখালী", name: "মাহবুব আলম" },
  { district: "ঝালকাঠি", name: "মিস সায়মা" },
  { district: "পিরোজপুর", name: "অপূর্ব হালদার" },
  { district: "বরগুনা", name: "মিস শ্রাবণী" }
];

function ensureMinimumProducts(
  items: ProductItem[],
  fallbackPool: ProductItem[],
  minCount: number
) {
  const result = [...items];
  for (const item of fallbackPool) {
    if (result.length >= minCount) break;
    if (!result.some((r) => String(r.id) === String(item.id))) {
      result.push(item);
    }
  }
  let idx = 0;
  while (result.length < minCount && fallbackPool.length > 0) {
    const base = fallbackPool[idx % fallbackPool.length];
    result.push({
      ...base,
      id: `${base.id}-extra-${result.length + 1}`
    });
    idx += 1;
  }
  return result;
}

export default function HomePage() {
  const [allProducts, setAllProducts] = useState<ProductItem[]>(PRODUCTS);
  const [activeCategory, setActiveCategory] =
    useState<MainCategoryKey>("all-products");
  const [activeSubCategory, setActiveSubCategory] = useState<string>("");
  const [hoveredCategory, setHoveredCategory] = useState<MainCategoryKey | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);

  const [logoSrc, setLogoSrc] = useState("/logo.png");
  const [slide1Idx, setSlide1Idx] = useState(0);
  const [slide2Idx, setSlide2Idx] = useState(0);
  const [slide3Idx, setSlide3Idx] = useState(0);
  const [midBannerIdx, setMidBannerIdx] = useState(0);

  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});
  const [activePaymentMethod, setActivePaymentMethod] =
    useState<PaymentMethodKey | null>(null);
  const [senderNumber, setSenderNumber] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [trxId, setTrxId] = useState("");
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const [orderToastIdx, setOrderToastIdx] = useState(0);
  const [orderToastVisible, setOrderToastVisible] = useState(false);

  const totalSlides = 3;

  useEffect(() => {
    const syncProducts = () => {
      try {
        const combined = getCombinedProducts();
        setAllProducts(Array.isArray(combined) ? combined : PRODUCTS);
      } catch {
        setAllProducts(PRODUCTS);
      }
    };

    syncProducts();

    const handleStorageChange = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === CUSTOM_PRODUCTS_STORAGE_KEY ||
        e.key === HIDDEN_PRODUCTS_STORAGE_KEY
      ) {
        syncProducts();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", syncProducts);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", syncProducts);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    let showTimer: ReturnType<typeof setTimeout>;
    let stayTimer: ReturnType<typeof setTimeout>;

    const scheduleNext = () => {
      if (isCancelled) return;
      showTimer = setTimeout(() => {
        if (isCancelled) return;
        setOrderToastVisible(true);

        stayTimer = setTimeout(() => {
          if (isCancelled) return;
          setOrderToastVisible(false);
          setOrderToastIdx((prev) => (prev + 1) % LIVE_ORDERS.length);
          scheduleNext();
        }, 3000);
      }, 12000);
    };

    scheduleNext();

    return () => {
      isCancelled = true;
      clearTimeout(showTimer);
      clearTimeout(stayTimer);
    };
  }, []);

  const openPaymentModal = (method: PaymentMethodKey) => {
    setActivePaymentMethod(method);
    setPaymentSubmitted(false);
    setPaymentError("");
  };

  const handlePaymentConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderNumber.trim() || !paymentAmount.trim()) {
      setPaymentError("অনুগ্রহ করে আপনার অ্যাকাউন্ট নম্বর ও টাকার পরিমাণ লিখুন।");
      return;
    }
    setPaymentError("");
    setPaymentSubmitted(true);
  };

  const pool = Array.isArray(allProducts) ? allProducts : PRODUCTS;

  const bestSellers = ensureMinimumProducts(
    pool.filter((p) => hasSection(p, "best-sellers")),
    pool,
    4
  );
  const newProducts = ensureMinimumProducts(
    pool.filter((p) => hasSection(p, "new-arrivals")),
    pool,
    4
  );
  const specialOffers = ensureMinimumProducts(
    pool.filter((p) => hasSection(p, "special-offers")),
    pool,
    4
  );

  const rawFilteredProducts = pool.filter((item) => {
    if (!item) return false;

    const matchesCategory =
      activeCategory === "all-products" || activeCategory === "offers"
        ? activeCategory === "offers"
          ? item.category === "offers" || hasSection(item, "special-offers")
          : true
        : item.category === activeCategory;

    const matchesSub =
      !activeSubCategory ||
      activeSubCategory === "New Arrivals" ||
      activeSubCategory === "Best Sellers"
        ? activeSubCategory === "New Arrivals"
          ? hasSection(item, "new-arrivals")
          : activeSubCategory === "Best Sellers"
          ? hasSection(item, "best-sellers")
          : true
        : item.subCategory === activeSubCategory;

    const q = searchQuery.trim();
    const matchesSearch =
      q === "" ||
      safeIncludes(item.name, q) ||
      safeIncludes(item.categoryLabel, q) ||
      safeIncludes(item.subCategory, q) ||
      safeIncludes(item.description, q);

    return matchesCategory && matchesSub && matchesSearch;
  });

  const isDefaultAllCatalog =
    activeCategory === "all-products" &&
    !activeSubCategory &&
    searchQuery.trim() === "";

  const catalogProducts = isDefaultAllCatalog
    ? ensureMinimumProducts(rawFilteredProducts, pool, 8)
    : rawFilteredProducts;

  const handleSelectCategory = (cat: MainCategoryKey, sub = "") => {
    setActiveCategory(cat);
    setActiveSubCategory(sub);
    setHoveredCategory(null);
    const el = document.getElementById("filtered-catalog-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const slideSources = [
    MAIN_BANNER_CANDIDATES[
      Math.min(slide1Idx, MAIN_BANNER_CANDIDATES.length - 1)
    ],
    SLIDE_2_CANDIDATES[Math.min(slide2Idx, SLIDE_2_CANDIDATES.length - 1)],
    SLIDE_3_CANDIDATES[Math.min(slide3Idx, SLIDE_3_CANDIDATES.length - 1)]
  ];

  const handleSlideImgError = (slideIndex: number) => {
    if (slideIndex === 0) {
      setSlide1Idx((prev) =>
        prev < MAIN_BANNER_CANDIDATES.length - 1 ? prev + 1 : prev
      );
    } else if (slideIndex === 1) {
      setSlide2Idx((prev) =>
        prev < SLIDE_2_CANDIDATES.length - 1 ? prev + 1 : prev
      );
    } else {
      setSlide3Idx((prev) =>
        prev < SLIDE_3_CANDIDATES.length - 1 ? prev + 1 : prev
      );
    }
  };

  const activeMidBannerSrc =
    MID_BANNER_CANDIDATES[
      Math.min(midBannerIdx, MID_BANNER_CANDIDATES.length - 1)
    ];

  const hoveredMenuObj = CATEGORY_MENU.find((c) => c.key === hoveredCategory);
  const currentLiveOrder = LIVE_ORDERS[orderToastIdx];

  const renderProductCard = (
    product: ProductItem,
    keyPrefix: string,
    index: number
  ) => (
    <div
      key={`${keyPrefix}-${product.id}-${index}`}
      className="w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] bg-[#22251f] border border-[#343b30] hover:border-[#d99b26] rounded-xl overflow-hidden flex flex-col justify-between transition duration-300"
    >
      <div>
        <Link
          href={`/product/${product.id}`}
          className="block relative h-52 bg-[#2b2f27] overflow-hidden"
        >
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover hover:scale-105 transition duration-500"
          />
          <span className="absolute top-2.5 left-2.5 bg-[#1b3b1e] text-[#d99b26] border border-[#d99b26]/40 text-[11px] font-bold px-2 py-0.5 rounded">
            {product.badge}
          </span>
          <span className="absolute top-2.5 right-2.5 bg-[#181b16]/90 text-neutral-200 border border-[#3d4638] text-[11px] font-semibold px-2 py-0.5 rounded">
            {product.categoryLabel}
          </span>
        </Link>

        <div className="p-4">
          <span className="inline-block text-[11px] font-semibold text-[#d99b26] bg-[#1b3b1e]/80 px-2 py-0.5 rounded">
            {product.spec}
          </span>
          <Link href={`/product/${product.id}`}>
            <h3 className="font-bold text-sm sm:text-base text-white hover:text-[#d99b26] transition mt-2 line-clamp-1">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-neutral-300/80 mt-1 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-base sm:text-lg font-extrabold text-[#d99b26]">
              ৳{product.salePrice}
            </span>
            <span className="text-xs text-neutral-400 line-through">
              ৳{product.regularPrice}
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 pb-4">
        <Link
          href={`/product/${product.id}`}
          className="block w-full text-center bg-[#d99b26] hover:bg-[#c88a1e] text-white hover:text-[#181b16] font-extrabold py-2.5 rounded-lg transition text-xs sm:text-sm"
        >
          বিস্তারিত ও অর্ডার
        </Link>
      </div>
    </div>
  );

  const renderSectionHeaderRow = (
    title: string,
    actionLabel: string,
    onAction: () => void
  ) => (
    <div className="mb-6 pb-3 border-b border-[#2e352b] flex items-center justify-between gap-4">
      <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold tracking-wide text-white text-left">
        {title}
      </h2>
      <button
        type="button"
        onClick={onAction}
        className="text-xs sm:text-sm font-bold text-[#d99b26] hover:text-[#f5d08a] hover:underline cursor-pointer shrink-0 transition"
      >
        {actionLabel} →
      </button>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#181b16] text-white font-sans relative">
      {/* হেডার ও মেনুবার */}
      <header
        className="bg-[#1b3b1e] border-b border-[#2e5a32] sticky top-0 z-50 shadow-md"
        onMouseLeave={() => setHoveredCategory(null)}
      >
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-col lg:flex-row items-center justify-between gap-3 lg:gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src={logoSrc}
              alt="RuFaAn BD"
              onError={() => {
                if (logoSrc === "/logo.png") setLogoSrc("/logo.jpg");
                else if (logoSrc === "/logo.jpg") setLogoSrc("/logo");
              }}
              className="h-11 sm:h-12 w-auto object-contain rounded-lg bg-[#0f2412] border border-[#d99b26]/60 px-2.5 py-1 shadow-sm"
            />
            <span className="font-extrabold text-base sm:text-lg tracking-wide text-white">
              RuFaAn BD
            </span>
          </Link>

          <div className="w-full lg:flex-1 lg:max-w-2xl flex items-center bg-[#232720] rounded-lg overflow-hidden border border-[#3d4638] focus-within:border-[#d99b26]">
            <div className="relative flex-1 flex items-center">
              {searchQuery === "" && (
                <span className="pointer-events-none select-none absolute left-4 text-xs sm:text-sm text-neutral-300/60">
                  আপনার পণ্য খুঁজুন...
                </span>
              )}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="আপনার পণ্য খুঁজুন"
                className="w-full px-4 py-2 text-xs sm:text-sm text-white bg-transparent focus:outline-none"
              />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="px-2.5 text-neutral-300 hover:text-white text-xs cursor-pointer"
                title="Clear"
              >
                ✕
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("filtered-catalog-section");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
              aria-label="পণ্য খুঁজুন"
              className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-bold px-4 py-2 text-sm transition cursor-pointer shrink-0 flex items-center justify-center"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-semibold shrink-0 relative">
            <Link
              href="/admin"
              className="hover:text-[#d99b26] text-white px-2.5 py-1.5 rounded-md transition"
            >
              অ্যাডমিন
            </Link>
            <Link
              href="/product/1#order-box"
              className="bg-[#d99b26] hover:bg-[#c88a1e] text-white hover:text-[#181b16] font-extrabold px-3.5 py-1.5 rounded-md transition"
            >
              অর্ডার
            </Link>
            <Link
              href="/product/1#order-box"
              className="hover:text-[#d99b26] text-white px-2.5 py-1.5 rounded-md transition"
            >
              কার্ট
            </Link>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              className="hover:text-[#d99b26] text-white px-2.5 py-1.5 rounded-md transition cursor-pointer"
            >
              আরও ▾
            </button>

            {moreOpen && (
              <div className="absolute right-0 top-11 w-44 bg-[#22251f] border border-[#3d4638] rounded-lg shadow-xl py-1.5 text-xs z-50">
                <a
                  href="#best-sellers-section"
                  onClick={() => setMoreOpen(false)}
                  className="block px-4 py-2 hover:bg-[#1b3b1e] text-white"
                >
                  বেস্ট সেলিং পণ্য
                </a>
                <a
                  href="#new-products-section"
                  onClick={() => setMoreOpen(false)}
                  className="block px-4 py-2 hover:bg-[#1b3b1e] text-white"
                >
                  নতুন পণ্যসমূহ
                </a>
                <a
                  href="#special-offers-section"
                  onClick={() => setMoreOpen(false)}
                  className="block px-4 py-2 hover:bg-[#1b3b1e] text-white"
                >
                  বিশেষ অফার
                </a>
                <a
                  href="#filtered-catalog-section"
                  onClick={() => setMoreOpen(false)}
                  className="block px-4 py-2 hover:bg-[#1b3b1e] text-white"
                >
                  সকল পণ্য
                </a>
                <a
                  href="#why-rufaan-section"
                  onClick={() => setMoreOpen(false)}
                  className="block px-4 py-2 hover:bg-[#1b3b1e] text-white"
                >
                  কেন RuFaAn BD থেকে অর্ডার করবেন?
                </a>
              </div>
            )}
          </div>
        </div>

        <nav className="bg-[#152e17] border-t border-[#294f2d]">
          <div className="w-full max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-center gap-2 sm:gap-4 flex-wrap text-sm sm:text-base font-bold">
            <Link
              href="/"
              onClick={() => {
                setActiveCategory("all-products");
                setActiveSubCategory("");
              }}
              className="px-3.5 py-1.5 rounded-md text-white hover:text-[#d99b26] whitespace-nowrap transition"
            >
              হোম
            </Link>

            {CATEGORY_MENU.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onMouseEnter={() => setHoveredCategory(cat.key)}
                onClick={() => handleSelectCategory(cat.key)}
                className={`px-3.5 py-1.5 rounded-md transition whitespace-nowrap cursor-pointer ${
                  activeCategory === cat.key
                    ? "bg-[#d99b26] text-white hover:text-[#181b16] font-extrabold"
                    : "text-white hover:text-[#d99b26]"
                }`}
              >
                {cat.label} ▾
              </button>
            ))}
          </div>
        </nav>

        {hoveredMenuObj && (
          <div className="w-full bg-[#1b1e18] border-t border-b border-[#3a4235] shadow-2xl">
            <div className="w-full max-w-7xl mx-auto px-4 py-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="text-base sm:text-lg font-extrabold text-[#d99b26]">
                  {hoveredMenuObj.label} — সাব-ক্যাটাগরি
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectCategory(hoveredMenuObj.key)}
                  className="text-sm sm:text-base font-bold text-white hover:text-[#d99b26] cursor-pointer"
                >
                  সব দেখুন →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.isArray(hoveredMenuObj.subCategories) &&
                  hoveredMenuObj.subCategories.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() =>
                        handleSelectCategory(hoveredMenuObj.key, sub)
                      }
                      className="w-full text-center bg-[#242821] hover:bg-[#d99b26] text-white hover:text-[#181b16] border border-[#3d4638] hover:border-[#d99b26] text-sm sm:text-base font-extrabold px-5 py-3 rounded-xl transition cursor-pointer shadow-xs"
                    >
                      {sub}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* হিরো স্লাইড ব্যানার ও ৩টি কলাম */}
      <section className="max-w-7xl mx-auto px-4 pt-5">
        <div className="relative w-full h-64 sm:h-96 md:h-[420px] rounded-xl overflow-hidden border border-[#2f352b] bg-[#22251f]">
          {slideSources.map((src, idx) => (
            <img
              key={`slide-img-${idx}`}
              src={src}
              alt={`RuFaAn BD Banner ${idx + 1}`}
              onError={() => handleSlideImgError(idx)}
              className={`absolute inset-0 w-full h-full object-cover block transition-opacity duration-700 ease-in-out ${
                currentSlide === idx ? "opacity-100 z-10" : "opacity-0 z-0"
              }`}
            />
          ))}

          <button
            type="button"
            onClick={() =>
              setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides)
            }
            aria-label="Previous Banner"
            className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#181b16]/85 hover:bg-[#d99b26] text-white hover:text-[#181b16] font-bold cursor-pointer transition"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev + 1) % totalSlides)}
            aria-label="Next Banner"
            className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#181b16]/85 hover:bg-[#d99b26] text-white hover:text-[#181b16] font-bold cursor-pointer transition"
          >
            ›
          </button>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#181b16]/80 px-3 py-1.5 rounded-full">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentSlide === idx ? "w-7 bg-[#d99b26]" : "w-2.5 bg-neutral-500"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="bg-[#22251f] border border-[#3d4638] hover:border-[#d99b26] rounded-lg px-5 py-4 flex items-center justify-center gap-3 text-base sm:text-lg font-semibold text-[#f7e7c4] transition">
            <span className="text-[#d99b26] text-xl font-bold">✓</span>
            <span>মানসম্মত ও যাচাইকৃত পণ্য</span>
          </div>
          <div className="bg-[#22251f] border border-[#3d4638] hover:border-[#d99b26] rounded-lg px-5 py-4 flex items-center justify-center gap-3 text-base sm:text-lg font-semibold text-[#f7e7c4] transition">
            <span className="text-[#d99b26] text-xl font-bold">🚚</span>
            <span>২৪–৪৮ ঘণ্টায় ঢাকা ও সারাদেশে ডেলিভারি</span>
          </div>
          <div className="bg-[#22251f] border border-[#3d4638] hover:border-[#d99b26] rounded-lg px-5 py-4 flex items-center justify-center gap-3 text-base sm:text-lg font-semibold text-[#f7e7c4] transition">
            <span className="text-[#d99b26] text-xl font-bold">↺</span>
            <span>সহজ এক্সচেঞ্জ ও ক্যাশ অন ডেলিভারি</span>
          </div>
        </div>
      </section>

      {/* সেকশন ১: বেস্ট সেলিং পণ্য */}
      <section
        id="best-sellers-section"
        className="max-w-7xl mx-auto px-4 pt-10 pb-4"
      >
        <div className="bg-[#1e221b] rounded-2xl p-4 sm:p-6">
          {renderSectionHeaderRow("বেস্ট সেলিং পণ্য", "সব দেখুন", () =>
            handleSelectCategory("all-products", "Best Sellers")
          )}
          <div className="flex flex-wrap justify-center gap-6">
            {bestSellers.map((product, idx) =>
              renderProductCard(product, "best", idx)
            )}
          </div>
        </div>
      </section>

      {/* সেকশন ২: নতুন পণ্যসমূহ */}
      <section
        id="new-products-section"
        className="max-w-7xl mx-auto px-4 pt-6 pb-4"
      >
        <div className="bg-[#1e221b] rounded-2xl p-4 sm:p-6">
          {renderSectionHeaderRow("নতুন পণ্যসমূহ", "সব দেখুন", () =>
            handleSelectCategory("all-products", "New Arrivals")
          )}
          <div className="flex flex-wrap justify-center gap-6">
            {newProducts.map((product, idx) =>
              renderProductCard(product, "new", idx)
            )}
          </div>
        </div>
      </section>

      {/* মাঝের ব্যানার */}
      <section className="max-w-7xl mx-auto px-4 py-5">
        <div className="w-full h-44 sm:h-60 md:h-64 rounded-xl overflow-hidden border border-[#3d4638] bg-[#22251f] relative">
          <img
            src={activeMidBannerSrc}
            alt="RuFaAn BD Mid Banner"
            onError={() => {
              setMidBannerIdx((prev) =>
                prev < MID_BANNER_CANDIDATES.length - 1 ? prev + 1 : prev
              );
            }}
            className="w-full h-full object-cover block"
          />
          <div className="absolute inset-x-0 bottom-0 bg-[#181b16]/75 flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#d99b26]">
                RuFaAn BD Collection
              </span>
              <h3 className="text-base sm:text-xl font-extrabold text-white mt-0.5">
                গ্যাজেট, ফ্যাশন, অ্যাক্সেসরিজ, হোম ও বিউটি কালেকশন
              </h3>
            </div>
            <a
              href="#filtered-catalog-section"
              className="bg-[#d99b26] hover:bg-[#c88a1e] text-white hover:text-[#181b16] font-extrabold px-5 py-2.5 rounded-lg text-xs sm:text-sm shrink-0 transition"
            >
              ক্যাটালগ দেখুন
            </a>
          </div>
        </div>
      </section>

      {/* সেকশন ৩: বিশেষ অফার */}
      <section
        id="special-offers-section"
        className="max-w-7xl mx-auto px-4 pt-6 pb-4"
      >
        <div className="bg-[#1e221b] rounded-2xl p-4 sm:p-6">
          {renderSectionHeaderRow("বিশেষ অফার", "সব দেখুন", () =>
            handleSelectCategory("offers")
          )}
          <div className="flex flex-wrap justify-center gap-6">
            {specialOffers.map((product, idx) =>
              renderProductCard(product, "offer", idx)
            )}
          </div>
        </div>
      </section>

      {/* সেকশন ৪: সকল পণ্য */}
      <section
        id="filtered-catalog-section"
        className="max-w-7xl mx-auto px-4 pt-6 pb-8"
      >
        <div className="bg-[#1e221b] rounded-2xl p-4 sm:p-6">
          {renderSectionHeaderRow(
            activeCategory === "all-products" && !activeSubCategory
              ? "সকল পণ্য"
              : `${CATEGORY_MENU.find((c) => c.key === activeCategory)?.label}${
                  activeSubCategory ? ` — ${activeSubCategory}` : ""
                }`,
            activeCategory !== "all-products" ||
              activeSubCategory ||
              searchQuery.trim()
              ? "সব দেখুন"
              : "অ্যাডমিন প্যানেল",
            () => {
              if (
                activeCategory !== "all-products" ||
                activeSubCategory ||
                searchQuery.trim()
              ) {
                setActiveCategory("all-products");
                setActiveSubCategory("");
                setSearchQuery("");
              } else {
                window.location.href = "/admin";
              }
            }
          )}

          {catalogProducts.length === 0 ? (
            <div className="bg-[#22251f] border border-[#343b30] rounded-xl p-8 text-center space-y-3">
              <p className="text-base font-extrabold text-white">
                কোনো পণ্য খুঁজে পাওয়া যায়নি
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all-products");
                  setActiveSubCategory("");
                  setSearchQuery("");
                }}
                className="bg-[#d99b26] text-[#181b16] font-extrabold px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                সব পণ্য দেখুন
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-6">
              {catalogProducts.map((product, idx) =>
                renderProductCard(product, "catalog", idx)
              )}
            </div>
          )}
        </div>
      </section>

      {/* কেন RuFaAn BD থেকে অর্ডার করবেন? (সেন্টার অ্যালাইন + হোভার ইফেক্ট) */}
      <section
        id="why-rufaan-section"
        className="max-w-7xl mx-auto px-4 pt-2 pb-6"
      >
        <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="text-center border-b border-[#2e352b] pb-3.5">
            <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-white">
              কেন RuFaAn BD থেকে অর্ডার করবেন?
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              বিশ্বাস, কোয়ালিটি এবং দ্রুত সেবা নিয়ে আমরা আপনার পাশে আছি।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#22251f] border border-[#3d4638] hover:border-[#d99b26] hover:bg-[#272b23] hover:-translate-y-1 hover:shadow-lg hover:shadow-[#d99b26]/10 rounded-xl p-5 space-y-2 transition-all duration-300">
              <div className="text-[#d99b26] font-extrabold text-base">
                ১. যাচাইকৃত ও প্রিমিয়াম কোয়ালিটি
              </div>
              <p className="text-xs sm:text-sm text-[#f7e7c4] leading-relaxed">
                প্রতিটি পণ্য ডেলিভারির আগে মান, ফিনিশিং ও ব্যবহার উপযোগিতা যাচাই করে পাঠানো হয়।
              </p>
            </div>

            <div className="bg-[#22251f] border border-[#3d4638] hover:border-[#d99b26] hover:bg-[#272b23] hover:-translate-y-1 hover:shadow-lg hover:shadow-[#d99b26]/10 rounded-xl p-5 space-y-2 transition-all duration-300">
              <div className="text-[#d99b26] font-extrabold text-base">
                ২. সাশ্রয়ী মূল্য ও ক্যাশ অন ডেলিভারি
              </div>
              <p className="text-xs sm:text-sm text-[#f7e7c4] leading-relaxed">
                সরাসরি সোর্সিংয়ের ফলে সেরা দামে পণ্য পাবেন এবং হাতে পেয়ে টাকা পরিশোধের সুবিধা রয়েছে।
              </p>
            </div>

            <div className="bg-[#22251f] border border-[#3d4638] hover:border-[#d99b26] hover:bg-[#272b23] hover:-translate-y-1 hover:shadow-lg hover:shadow-[#d99b26]/10 rounded-xl p-5 space-y-2 transition-all duration-300">
              <div className="text-[#d99b26] font-extrabold text-base">
                ৩. দ্রুত ডেলিভারি ও সহজ সাপোর্ট
              </div>
              <p className="text-xs sm:text-sm text-[#f7e7c4] leading-relaxed">
                ঢাকা ও সারাদেশে দ্রুত ডেলিভারি এবং যেকোনো প্রয়োজনে সরাসরি কথা বলার সহজ সাপোর্ট।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* YouTube, বড় হেডিং যোগাযোগ সেকশন ও Facebook */}
      <section className="max-w-7xl mx-auto px-4 pt-2 pb-10 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#1e221b] border border-[#343b30] hover:border-[#d99b26] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 transition">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#ff0000] text-white font-extrabold text-sm">
                  ▶
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  আমাদের YouTube চ্যানেলে ঘুরে আসতে পারেন
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#f7e7c4] leading-relaxed">
                আমাদের পণ্যের রিয়েল রিভিউ, আনবক্সিং ও ব্যবহারের বিস্তারিত ভিডিও দেখতে আজই YouTube চ্যানেলে ঘুরে আসতে পারেন।
              </p>
            </div>
            <div>
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) =>
                  openSocialSmartLink(e, "youtube", YOUTUBE_CHANNEL_URL)
                }
                className="inline-block bg-[#d99b26] hover:bg-[#c88a1e] text-white hover:text-[#181b16] font-extrabold px-4 py-2 rounded-lg text-xs sm:text-sm transition"
              >
                YouTube চ্যানেল দেখুন →
              </a>
            </div>
          </div>

          <div className="bg-[#1e221b] border border-[#343b30] hover:border-[#d99b26] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 transition">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1877f2] text-white font-extrabold text-sm">
                  f
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  নতুন পণ্য ও আপডেট পেতে Facebook পেজে যুক্ত হোন
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#f7e7c4] leading-relaxed">
                যেকোনো তথ্য, বিশেষ অফার, স্টক আপডেট এবং নতুন পণ্য সম্পর্কে সবার আগে জানতে আমাদের Facebook পেজে যুক্ত থাকুন।
              </p>
            </div>
            <div>
              <a
                href={FACEBOOK_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) =>
                  openSocialSmartLink(e, "facebook", FACEBOOK_PAGE_URL)
                }
                className="inline-block bg-[#d99b26] hover:bg-[#c88a1e] text-white hover:text-[#181b16] font-extrabold px-4 py-2 rounded-lg text-xs sm:text-sm transition"
              >
                Facebook পেজে যান →
              </a>
            </div>
          </div>
        </div>

        {/* বড় হেডিং যোগাযোগ সেকশন: বামে বড় লেখা, ডানে কল করুন / WhatsApp ও বড় নম্বর */}
        <div className="bg-[#1e221b] border border-[#343b30] hover:border-[#d99b26] rounded-2xl px-5 sm:px-7 py-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 transition">
          <h2 className="text-base sm:text-xl md:text-2xl font-extrabold text-[#f7e7c4] leading-snug">
            আপনার যেকোনো মতামত জানাতে কিংবা যেকোনো কিছু জানতে আমাদের সাথে যোগাযোগ করুন
          </h2>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={`tel:+${WHATSAPP_NUMBER}`}
              className="inline-flex items-center gap-2 bg-[#232820] hover:bg-[#d99b26] text-white hover:text-[#181b16] border border-[#45503e] hover:border-[#d99b26] font-extrabold px-4 py-2.5 rounded-xl text-sm sm:text-base transition"
            >
              <span>কল করুন</span>
              <span className="text-base sm:text-lg tracking-wide">
                01867401909
              </span>
            </a>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#1b3b1e] hover:bg-[#25d366] text-[#4be885] hover:text-[#102417] border border-[#3b6b40] hover:border-[#25d366] font-extrabold px-4 py-2.5 rounded-xl text-sm sm:text-base transition"
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#25d366] text-[#102417] text-xs font-extrabold">
                ✆
              </span>
              <span>WhatsApp</span>
              <span className="text-base sm:text-lg tracking-wide">
                01867401909
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* ফুটার সেকশন (ভিতরেই পেমেন্ট মেথড + ক্যাশ অন ডেলিভারি + বিকাশ, নগদ, রকেট লোগো) */}
      <footer className="bg-[#152e17] border-t border-[#294f2d] text-xs sm:text-sm text-neutral-300">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2.5">
            <h4 className="text-base font-extrabold text-[#d99b26]">
              RuFaAn BD
            </h4>
            <p className="text-xs leading-relaxed text-[#f7e7c4]">
              মানসম্মত পোশাক, স্মার্ট গ্যাজেট, অ্যাক্সেসরিজ, হোম ও বিউটি কেয়ার পণ্যের নির্ভরযোগ্য অনলাইন শপ।
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-extrabold text-white">কুইক লিংক</h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleSelectCategory("all-products")}
                  className="hover:text-[#d99b26] cursor-pointer"
                >
                  সকল পণ্য
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleSelectCategory("offers")}
                  className="hover:text-[#d99b26] cursor-pointer"
                >
                  বিশেষ অফার
                </button>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#d99b26]">
                  অ্যাডমিন প্যানেল
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-extrabold text-white">
              ডেলিভারি ও সাপোর্ট
            </h4>
            <ul className="space-y-1.5 text-xs text-neutral-300">
              <li>📞 হটলাইন: 01867401909</li>
              <li>🚚 ২৪–৪৮ ঘণ্টায় সারাদেশে ডেলিভারি</li>
              <li>↺ সহজ এক্সচেঞ্জ ও ক্যাশ অন ডেলিভারি</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-extrabold text-white">পেমেন্ট মেথড</h4>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-[#1b3b1e] border border-[#3b6b40] text-[#f7e7c4] font-bold px-2.5 py-1.5 rounded-md">
                ক্যাশ অন ডেলিভারি
              </span>

              {(["bKash", "Nagad", "Rocket"] as PaymentMethodKey[]).map(
                (method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => openPaymentModal(method)}
                    className={`bg-[#1e221b] hover:bg-[#272c23] border rounded-md px-2.5 py-1.5 flex items-center gap-1.5 cursor-pointer transition ${
                      activePaymentMethod === method
                        ? "border-[#d99b26]"
                        : "border-[#3d4638]"
                    }`}
                  >
                    {!brokenLogos[method] && (
                      <img
                        src={PAYMENT_INFO[method].logoSrc}
                        alt={PAYMENT_INFO[method].badgeText}
                        onError={() =>
                          setBrokenLogos((prev) => ({
                            ...prev,
                            [method]: true
                          }))
                        }
                        className="h-5 w-auto max-w-[44px] object-contain rounded-xs bg-white px-1 shrink-0"
                      />
                    )}
                    <span
                      className={`${PAYMENT_INFO[method].accentBg} text-white font-extrabold text-[11px] px-1.5 py-0.5 rounded-xs`}
                    >
                      {PAYMENT_INFO[method].badgeText}
                    </span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* একদম চিকন ও মাঝখানে All Rights Reserved বার */}
        <div className="border-t border-[#294f2d] py-2 px-4 text-center">
          <p className="text-[11px] sm:text-xs font-semibold text-[#f7e7c4]">
            © {new Date().getFullYear()} RuFaAn BD — All Rights Reserved.
          </p>
        </div>
      </footer>

      {/* পেমেন্ট মেথডে ক্লিক করলে স্ক্রিনের একদম মাঝখানে পপআপ ফর্ম */}
      {activePaymentMethod && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4"
          onClick={() => setActivePaymentMethod(null)}
        >
          <div
            className="w-full max-w-md bg-[#1e221b] border border-[#d99b26] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#2e352b] pb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`${PAYMENT_INFO[activePaymentMethod].accentBg} text-white font-extrabold text-xs px-2.5 py-1 rounded-md`}
                >
                  {PAYMENT_INFO[activePaymentMethod].badgeText}
                </span>
                <h4 className="font-extrabold text-sm sm:text-base text-[#d99b26]">
                  {PAYMENT_INFO[activePaymentMethod].title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActivePaymentMethod(null)}
                className="text-xs text-neutral-300 hover:text-white bg-[#282d24] px-2.5 py-1 rounded-md cursor-pointer"
              >
                ✕ বন্ধ করুন
              </button>
            </div>

            <div className="bg-[#161914] border border-[#343b30] rounded-xl p-3 text-xs space-y-1">
              <p className="text-neutral-300">
                নম্বর:{" "}
                <span className="font-extrabold text-white">
                  {PAYMENT_INFO[activePaymentMethod].accountNumber}
                </span>{" "}
                ({PAYMENT_INFO[activePaymentMethod].accountType})
              </p>
              <p className="text-neutral-300 leading-relaxed">
                {PAYMENT_INFO[activePaymentMethod].instruction}
              </p>
            </div>

            {paymentError && (
              <p className="text-xs text-red-300 font-bold">{paymentError}</p>
            )}

            {paymentSubmitted ? (
              <div className="bg-[#1b3b1e] border border-[#d99b26] text-[#f5d08a] text-xs font-bold p-3.5 rounded-xl space-y-2">
                <p>আপনার পেমেন্ট তথ্য গ্রহণ করা হয়েছে। ধন্যবাদ!</p>
                <button
                  type="button"
                  onClick={() => setActivePaymentMethod(null)}
                  className="bg-[#d99b26] text-[#181b16] font-extrabold px-4 py-1.5 rounded-lg text-xs cursor-pointer"
                >
                  ঠিক আছে
                </button>
              </div>
            ) : (
              <form onSubmit={handlePaymentConfirm} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-200 mb-1">
                    আপনার {PAYMENT_INFO[activePaymentMethod].badgeText} নম্বর
                  </label>
                  <input
                    type="text"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-200 mb-1">
                    কত টাকা পাঠিয়েছেন (৳)
                  </label>
                  <input
                    type="text"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="উদাহরণ: 550"
                    className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-200 mb-1">
                    ট্রানজেকশন আইডি (TrxID)
                  </label>
                  <input
                    type="text"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="TrxID লিখুন"
                    className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer transition"
                >
                  পেমেন্ট কনফার্ম করুন
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ডান পাশের মিডিলে ফ্লোটিং লিংক (বক্স ছাড়া; WhatsApp ও YouTube ছোট ও সমান) */}
      <div className="fixed right-3 top-1/2 -translate-y-1/2 z-50 flex flex-col items-end gap-2 text-[11px] font-extrabold">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-20 text-center py-1.5 px-2 rounded-lg bg-[#25d366] hover:bg-[#1ebe5d] text-[#102417] shadow-lg transition whitespace-nowrap"
        >
          WhatsApp
        </a>
        <a
          href={FACEBOOK_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) =>
            openSocialSmartLink(e, "facebook", FACEBOOK_PAGE_URL)
          }
          className="text-center py-1.5 px-3 rounded-lg bg-[#1877f2] hover:bg-[#1464cc] text-white shadow-lg transition whitespace-nowrap text-xs"
        >
          Facebook পেজ
        </a>
        <a
          href={YOUTUBE_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) =>
            openSocialSmartLink(e, "youtube", YOUTUBE_CHANNEL_URL)
          }
          className="w-20 text-center py-1.5 px-2 rounded-lg bg-[#25d366] hover:bg-[#1ebe5d] text-[#102417] shadow-lg transition whitespace-nowrap"
        >
          YouTube
        </a>
      </div>

      {/* সর্বনিম্নে এক লাইনের চিকন লাইভ অর্ডার বার */}
      {orderToastVisible && currentLiveOrder && (
        <div className="fixed bottom-2 left-1/2 -translate-x-1/2 z-50 bg-[#1e221b]/95 border border-[#d99b26] text-white rounded-full px-4 py-1.5 shadow-xl max-w-[95vw] text-[11px] sm:text-xs whitespace-nowrap overflow-hidden text-ellipsis">
          <span className="font-extrabold text-[#d99b26]">
            {currentLiveOrder.name} ({currentLiveOrder.district})
          </span>{" "}
          <span className="text-neutral-200">
            কিছুক্ষণ আগে কনফার্ম করেছেন
          </span>
        </div>
      )}
    </div>
  );
}