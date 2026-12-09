"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PRODUCTS,
  CATEGORY_MENU,
  MainCategoryKey,
  ProductItem
} from "../../data/products";
import {
  CUSTOM_PRODUCTS_STORAGE_KEY,
  HIDDEN_PRODUCTS_STORAGE_KEY,
  getCombinedProducts
} from "../../data/catalogStore";
import {
  LandingPageItem,
  getLandingPages,
  saveLandingPages,
  normalizeSlug
} from "../../data/landingStore";

type OrderStatusKey =
  | "Pending"
  | "Confirmed"
  | "Courier Shipped"
  | "Delivered"
  | "Cancelled";

type AdminNavTab =
  | "new-product"
  | "section-offer"
  | "orders-courier"
  | "all-products"
  | "landing-pages"
  | "store-settings";

type SectionKey = "best-sellers" | "new-arrivals" | "special-offers";

const SECTION_OPTIONS: { key: SectionKey; label: string }[] = [
  { key: "best-sellers", label: "বেস্ট সেলিং পণ্য" },
  { key: "new-arrivals", label: "নতুন পণ্যসমূহ" },
  { key: "special-offers", label: "বিশেষ অফার" }
];

interface AdminOrderItem {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  productName: string;
  variantOrSize?: string;
  colorOption?: string;
  quantity: number;
  totalPrice: number;
  paymentMethod?: string;
  trxId?: string;
  courierName: string;
  trackingId: string;
  settled?: boolean;
  settlementRef?: string;
  adminNote: string;
  status: OrderStatusKey;
  createdAt?: string;
}

interface StoreSettingsState {
  insideDhakaCharge: string;
  outsideDhakaCharge: string;
  hotlinePhone: string;
  whatsappNumber: string;
}

interface FraudCheckSummary {
  totalAttempts: number;
  acceptedCount: number;
  rejectedCount: number;
  riskLabel:
    | "নিরাপদ / ভালো রেকর্ড"
    | "সতর্কতা প্রয়োজন"
    | "উচ্চ ঝুঁকি / ফ্রড সন্দেহ";
  riskBadgeClass: string;
  courierBreakdown: {
    courier: string;
    accepted: number;
    rejected: number;
  }[];
}

interface LandingFormState {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  heroImage: string;
  showcaseImagesText: string;
  videoUrl: string;
  productId: string;
  productName: string;
  categoryType: "fashion" | "accessories";
  regularPrice: string;
  offerPrice: string;
  variantsText: string;
  featuresText: string;
  description: string;
  isActive: boolean;
}

const ORDERS_STORAGE_KEY = "rufaanbd_admin_orders_v1";
const COURIERS_STORAGE_KEY = "rufaanbd_admin_couriers_v1";
const STORE_SETTINGS_STORAGE_KEY = "rufaanbd_store_settings_v1";

const DEFAULT_COURIERS = ["Pathao", "RedX", "Steadfast"];

const DEFAULT_STORE_SETTINGS: StoreSettingsState = {
  insideDhakaCharge: "70",
  outsideDhakaCharge: "120",
  hotlinePhone: "01700000000",
  whatsappNumber: "01700000000"
};

const INITIAL_DEMO_ORDERS: AdminOrderItem[] = [
  {
    id: "ORD-1001",
    customerName: "তানভীর আহমেদ",
    phone: "01711000001",
    address: "উত্তরা সেক্টর ৭, ঢাকা",
    productName: "প্রিমিয়াম প্রোডাক্ট কম্বো",
    variantOrSize: "M",
    colorOption: "Black",
    quantity: 1,
    totalPrice: 890,
    paymentMethod: "ক্যাশ অন ডেলিভারি",
    courierName: "Pathao",
    trackingId: "",
    settled: false,
    settlementRef: "",
    adminNote: "ডেলিভারির আগে কল করবেন",
    status: "Pending",
    createdAt: "আজ"
  },
  {
    id: "ORD-1002",
    customerName: "সাদিয়া আফরিন",
    phone: "01811000002",
    address: "জিইসি মোড়, চট্টগ্রাম",
    productName: "স্মার্ট গ্যাজেট প্যাক",
    variantOrSize: "L",
    colorOption: "Navy Blue",
    quantity: 2,
    totalPrice: 1450,
    paymentMethod: "ক্যাশ অন ডেলিভারি",
    courierName: "Steadfast",
    trackingId: "SF-778899",
    settled: true,
    settlementRef: "SET-501",
    adminNote: "কুরিয়ারে জমা হয়েছে",
    status: "Delivered",
    createdAt: "গতকাল"
  }
];

interface ProductFormState {
  id: string;
  name: string;
  category: MainCategoryKey;
  subCategory: string;
  regularPrice: string;
  salePrice: string;
  stockQty: string;
  badge: string;
  tag: string;
  bannerTitle: string;
  bannerSubtitle: string;
  variantsText: string;
  colorsText: string;
  highlightsText: string;
  image: string;
  youtubeUrl: string;
  description: string;
  sections: SectionKey[];
}

function createEmptyLandingForm(): LandingFormState {
  return {
    id: "",
    slug: "",
    title: "",
    subtitle: "",
    heroImage: "",
    showcaseImagesText: "",
    videoUrl: "",
    productId: "",
    productName: "",
    categoryType: "fashion",
    regularPrice: "",
    offerPrice: "",
    variantsText: "",
    featuresText:
      "১০০% অরিজিনাল ও যাচাইকৃত মানসম্মত পণ্য\nহাতে পেয়ে চেক করে পেমেন্ট করার সুবিধা\nঢাকা ও সারাদেশে দ্রুত হোম ডেলিভারি\nনরম, আরামদায়ক ও টেকসই ফিনিশিং",
    description: "",
    isActive: true
  };
}

function getDefaultSubCategory(cat: MainCategoryKey): string {
  const found = CATEGORY_MENU.find((c) => c.key === cat);
  if (
    found &&
    Array.isArray(found.subCategories) &&
    found.subCategories.length > 0
  ) {
    return found.subCategories[0];
  }
  return "General";
}

export function getAutoVariantsByCategoryAndName(
  category: MainCategoryKey,
  subCategory: string,
  name: string
): string[] {
  const text = `${category} ${subCategory} ${name}`.toLowerCase();

  if (
    text.includes("shoe") ||
    text.includes("shoes") ||
    text.includes("sneaker") ||
    text.includes("loafer") ||
    text.includes("জুতা") ||
    text.includes("স্যান্ডেল") ||
    text.includes("শু")
  ) {
    return ["৩৯", "৪০", "৪১", "৪২", "৪৩"];
  }

  if (
    text.includes("panjabi") ||
    text.includes("পাঞ্জাবি") ||
    text.includes("shirt") ||
    text.includes("শার্ট") ||
    text.includes("t-shirt") ||
    text.includes("টি-শার্ট") ||
    text.includes("hoodie") ||
    text.includes("হুডি") ||
    text.includes("fashion") ||
    text.includes("ফ্যাশন") ||
    text.includes("apparel") ||
    text.includes("clothing")
  ) {
    return ["S", "M", "L", "XL", "XXL"];
  }

  return [];
}

function getCategoryLabel(cat: MainCategoryKey): string {
  const found = CATEGORY_MENU.find((c) => c.key === cat);
  return found ? found.label : "সকল পণ্য";
}

function createEmptyForm(): ProductFormState {
  const defaultCat: MainCategoryKey = "all-products";
  return {
    id: "",
    name: "",
    category: defaultCat,
    subCategory: getDefaultSubCategory(defaultCat),
    regularPrice: "",
    salePrice: "",
    stockQty: "20",
    badge: "",
    tag: "",
    bannerTitle: "",
    bannerSubtitle: "",
    variantsText: "",
    colorsText: "",
    highlightsText: "",
    image: "",
    youtubeUrl: "",
    description: "",
    sections: ["new-arrivals"]
  };
}

function evaluateFraudByPhone(
  phone: string,
  allOrders: AdminOrderItem[]
): FraudCheckSummary {
  const cleanPhone = (phone || "").replace(/\D/g, "");
  const samePhoneOrders = allOrders.filter(
    (o) =>
      (o.phone || "").replace(/\D/g, "") === cleanPhone && cleanPhone.length > 0
  );

  const localDelivered = samePhoneOrders.filter(
    (o) => o.status === "Delivered" || o.status === "Confirmed"
  ).length;
  const localCancelled = samePhoneOrders.filter(
    (o) => o.status === "Cancelled"
  ).length;

  const seedNum = cleanPhone
    .split("")
    .reduce((acc, ch) => acc + Number(ch || 0), 0);

  const pathaoAcc = 2 + (seedNum % 4) + localDelivered;
  const pathaoRej =
    seedNum % 2 === 0 ? 0 + localCancelled : 1 + localCancelled;

  const steadfastAcc = 1 + ((seedNum + 2) % 4);
  const steadfastRej = localCancelled;

  const redxAcc = 1 + ((seedNum + 1) % 3);
  const redxRej = seedNum % 5 === 0 ? 1 : 0;

  const acceptedCount = pathaoAcc + steadfastAcc + redxAcc;
  const rejectedCount = pathaoRej + steadfastRej + redxRej;
  const totalAttempts = acceptedCount + rejectedCount;

  const rejectRatio = totalAttempts > 0 ? rejectedCount / totalAttempts : 0;

  if (rejectRatio >= 0.45 || rejectedCount >= 3) {
    return {
      totalAttempts,
      acceptedCount,
      rejectedCount,
      riskLabel: "উচ্চ ঝুঁকি / ফ্রড সন্দেহ",
      riskBadgeClass: "bg-red-950/80 text-red-200 border-red-700",
      courierBreakdown: [
        { courier: "Pathao", accepted: pathaoAcc, rejected: pathaoRej },
        { courier: "Steadfast", accepted: steadfastAcc, rejected: steadfastRej },
        { courier: "RedX", accepted: redxAcc, rejected: redxRej }
      ]
    };
  }

  if (rejectedCount > 0) {
    return {
      totalAttempts,
      acceptedCount,
      rejectedCount,
      riskLabel: "সতর্কতা প্রয়োজন",
      riskBadgeClass: "bg-amber-950/70 text-[#f5d08a] border-[#d99b26]",
      courierBreakdown: [
        { courier: "Pathao", accepted: pathaoAcc, rejected: pathaoRej },
        { courier: "Steadfast", accepted: steadfastAcc, rejected: steadfastRej },
        { courier: "RedX", accepted: redxAcc, rejected: redxRej }
      ]
    };
  }

  return {
    totalAttempts,
    acceptedCount,
    rejectedCount,
    riskLabel: "নিরাপদ / ভালো রেকর্ড",
    riskBadgeClass: "bg-[#16361a] text-[#4be885] border-[#2e6b36]",
    courierBreakdown: [
      { courier: "Pathao", accepted: pathaoAcc, rejected: pathaoRej },
      { courier: "Steadfast", accepted: steadfastAcc, rejected: steadfastRej },
      { courier: "RedX", accepted: redxAcc, rejected: redxRej }
    ]
  };
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminNavTab>("orders-courier");

  const [products, setProducts] = useState<ProductItem[]>(PRODUCTS);
  const [hiddenProducts, setHiddenProducts] = useState<ProductItem[]>([]);
  const [lastHiddenId, setLastHiddenId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState<string>("");

  const [form, setForm] = useState<ProductFormState>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [landingPages, setLandingPages] = useState<LandingPageItem[]>([]);
  const [landingForm, setLandingForm] = useState<LandingFormState>(
    createEmptyLandingForm
  );
  const [editingLandingId, setEditingLandingId] = useState<string | null>(null);

  const [couriers, setCouriers] = useState<string[]>(DEFAULT_COURIERS);
  const [newCourierName, setNewCourierName] = useState<string>("");

  const [orders, setOrders] = useState<AdminOrderItem[]>(INITIAL_DEMO_ORDERS);
  const [orderFilter, setOrderFilter] = useState<"All" | OrderStatusKey>("All");
  const [orderSearch, setOrderSearch] = useState<string>("");
  const [checkedFraudOrderId, setCheckedFraudOrderId] = useState<string | null>(
    null
  );

  const [storeSettings, setStoreSettings] = useState<StoreSettingsState>(
    DEFAULT_STORE_SETTINGS
  );
  const [statusMessage, setStatusMessage] = useState<string>("");

  const readCustomProducts = (): ProductItem[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(CUSTOM_PRODUCTS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeCustomProducts = (list: ProductItem[]) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(CUSTOM_PRODUCTS_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event("storage"));
  };

  const readHiddenIds = (): string[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(HIDDEN_PRODUCTS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  };

  const writeHiddenIds = (ids: string[]) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(HIDDEN_PRODUCTS_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event("storage"));
  };

  const loadProducts = () => {
    try {
      const combined = getCombinedProducts();
      setProducts(Array.isArray(combined) ? combined : PRODUCTS);

      const hiddenIds = readHiddenIds();
      const customList = readCustomProducts();
      const allKnown: ProductItem[] = [...customList, ...PRODUCTS];
      const uniqueMap = new Map<string, ProductItem>();
      for (const item of allKnown) {
        if (item && item.id !== undefined && !uniqueMap.has(String(item.id))) {
          uniqueMap.set(String(item.id), item);
        }
      }
      const hiddenList = hiddenIds
        .map((id) => uniqueMap.get(String(id)))
        .filter((item): item is ProductItem => Boolean(item));

      setHiddenProducts(hiddenList);
    } catch {
      setProducts(PRODUCTS);
      setHiddenProducts([]);
    }
  };

  const loadOrders = () => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setOrders(parsed);
          return;
        }
      }
      setOrders(INITIAL_DEMO_ORDERS);
    } catch {
      setOrders(INITIAL_DEMO_ORDERS);
    }
  };

  const loadCouriersAndSettings = () => {
    if (typeof window === "undefined") return;
    try {
      const rawCouriers = localStorage.getItem(COURIERS_STORAGE_KEY);
      if (rawCouriers) {
        const parsed = JSON.parse(rawCouriers);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCouriers(parsed.map(String));
        }
      }
    } catch {
      setCouriers(DEFAULT_COURIERS);
    }

    try {
      const rawSettings = localStorage.getItem(STORE_SETTINGS_STORAGE_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (parsed && typeof parsed === "object") {
          setStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...parsed });
        }
      }
    } catch {
      setStoreSettings(DEFAULT_STORE_SETTINGS);
    }

    setLandingPages(getLandingPages());
  };

  const saveOrders = (nextOrders: AdminOrderItem[]) => {
    setOrders(nextOrders);
    if (typeof window !== "undefined") {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(nextOrders));
    }
  };

  useEffect(() => {
    loadProducts();
    loadOrders();
    loadCouriersAndSettings();

    const handleStorageSync = () => {
      loadProducts();
      loadOrders();
      loadCouriersAndSettings();
    };

    window.addEventListener("storage", handleStorageSync);
    window.addEventListener("focus", handleStorageSync);
    return () => {
      window.removeEventListener("storage", handleStorageSync);
      window.removeEventListener("focus", handleStorageSync);
    };
  }, []);

  const handleSelectProductForLanding = (selectedId: string) => {
    const found = products.find((p) => String(p.id) === String(selectedId));
    if (!found) {
      setLandingForm((prev) => ({ ...prev, productId: selectedId }));
      return;
    }
    const rawFound = found as unknown as Record<string, unknown>;
    const foundVariants = Array.isArray(rawFound.variants)
      ? (rawFound.variants as string[]).join(", ")
      : "";
    const foundYoutube = String(rawFound.youtubeUrl || "");
    const catText = `${found.category || ""} ${found.categoryLabel || ""} ${found.subCategory || ""}`.toLowerCase();
    const isAcc =
      catText.includes("gadget") ||
      catText.includes("গ্যাজেট") ||
      catText.includes("accessor") ||
      catText.includes("ইলেকট্রনিক");

    setLandingForm((prev) => ({
      ...prev,
      productId: String(found.id),
      productName: prev.productName || found.name,
      title: prev.title || `${found.name} — বিশেষ অফারে অর্ডার করুন`,
      heroImage: prev.heroImage || found.image,
      videoUrl: prev.videoUrl || foundYoutube,
      categoryType: isAcc ? "accessories" : "fashion",
      regularPrice: prev.regularPrice || String(found.regularPrice || ""),
      offerPrice: prev.offerPrice || String(found.salePrice || ""),
      variantsText: prev.variantsText || foundVariants
    }));
  };

  const handleSaveLandingPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!landingForm.title.trim()) {
      setStatusMessage("ল্যান্ডিং পেজের শিরোনাম লিখুন।");
      return;
    }

    const finalSlug = normalizeSlug(landingForm.slug || landingForm.title);
    const offerNum =
      Number(landingForm.offerPrice) || Number(landingForm.regularPrice) || 0;
    const regularNum = Number(landingForm.regularPrice) || offerNum;

    const variantsList = landingForm.variantsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const featuresList = landingForm.featuresText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const showcaseList = landingForm.showcaseImagesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    const targetId = editingLandingId || `lp-${Date.now()}`;
    const existing = landingPages.find((lp) => lp.id === targetId);

    const record: LandingPageItem = {
      id: targetId,
      slug: finalSlug,
      title: landingForm.title.trim(),
      subtitle:
        landingForm.subtitle.trim() ||
        "সরাসরি অর্ডার করুন এবং দ্রুত ডেলিভারি বুঝে নিন",
      heroImage:
        landingForm.heroImage.trim() ||
        "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
      showcaseImages: showcaseList,
      videoUrl: landingForm.videoUrl.trim(),
      productId: landingForm.productId,
      productName: landingForm.productName.trim() || landingForm.title.trim(),
      categoryType: landingForm.categoryType,
      regularPrice: regularNum,
      offerPrice: offerNum,
      variants: variantsList,
      features: featuresList,
      description:
        landingForm.description.trim() ||
        "এই ল্যান্ডিং পেজের বিশেষ অফারটি সীমিত সময়ের জন্য প্রযোজ্য।",
      isActive: landingForm.isActive,
      createdAt: existing?.createdAt || "আজ"
    };

    const nextList = existing
      ? landingPages.map((lp) => (lp.id === targetId ? record : lp))
      : [record, ...landingPages];

    setLandingPages(nextList);
    saveLandingPages(nextList);
    setEditingLandingId(null);
    setLandingForm(createEmptyLandingForm());
    setStatusMessage(`ল্যান্ডিং পেজ (/lp/${finalSlug}) সংরক্ষণ করা হয়েছে।`);
  };

  const handleEditLandingPage = (lp: LandingPageItem) => {
    setEditingLandingId(lp.id);
    setLandingForm({
      id: lp.id,
      slug: lp.slug,
      title: lp.title,
      subtitle: lp.subtitle,
      heroImage: lp.heroImage,
      showcaseImagesText: Array.isArray(lp.showcaseImages)
        ? lp.showcaseImages.join("\n")
        : "",
      videoUrl: lp.videoUrl || "",
      productId: lp.productId,
      productName: lp.productName,
      categoryType: lp.categoryType === "accessories" ? "accessories" : "fashion",
      regularPrice: String(lp.regularPrice),
      offerPrice: String(lp.offerPrice),
      variantsText: lp.variants.join(", "),
      featuresText: lp.features.join("\n"),
      description: lp.description,
      isActive: lp.isActive
    });
    setStatusMessage(`"${lp.title}" এডিট করার জন্য ফর্মে খোলা হয়েছে।`);
  };

  const handleDeleteLandingPage = (id: string) => {
    const nextList = landingPages.filter((lp) => lp.id !== id);
    setLandingPages(nextList);
    saveLandingPages(nextList);
    if (editingLandingId === id) {
      setEditingLandingId(null);
      setLandingForm(createEmptyLandingForm());
    }
    setStatusMessage("ল্যান্ডিং পেজটি মুছে ফেলা হয়েছে।");
  };

  const handleCopyLandingLink = (slug: string) => {
    if (typeof window === "undefined") return;
    const fullUrl = `${window.location.origin}/lp/${slug}`;
    navigator.clipboard?.writeText(fullUrl);
    setStatusMessage(`লিংক কপি হয়েছে: ${fullUrl}`);
  };

  const handleAddCourier = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCourierName.trim();
    if (!cleaned) {
      setStatusMessage("কুরিয়ারের নাম লিখুন।");
      return;
    }
    if (couriers.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setStatusMessage(`"${cleaned}" কুরিয়ারটি ইতিমধ্যে তালিকায় আছে।`);
      return;
    }
    const nextList = [...couriers, cleaned];
    setCouriers(nextList);
    setNewCourierName("");
    if (typeof window !== "undefined") {
      localStorage.setItem(COURIERS_STORAGE_KEY, JSON.stringify(nextList));
    }
    setStatusMessage(`"${cleaned}" নতুন কুরিয়ার হিসেবে যুক্ত হয়েছে।`);
  };

  const handleSaveStoreSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      localStorage.setItem(
        STORE_SETTINGS_STORAGE_KEY,
        JSON.stringify(storeSettings)
      );
      window.dispatchEvent(new Event("storage"));
    }
    setStatusMessage("স্টোর ও ডেলিভারি চার্জ সেটিংস সংরক্ষণ করা হয়েছে।");
  };

  const handleCategoryChange = (nextCat: MainCategoryKey) => {
    setForm((prev) => ({
      ...prev,
      category: nextCat,
      subCategory: getDefaultSubCategory(nextCat)
    }));
  };

  const toggleFormSection = (sec: SectionKey) => {
    setForm((prev) => {
      const exists = prev.sections.includes(sec);
      const nextSections = exists
        ? prev.sections.filter((s) => s !== sec)
        : [...prev.sections, sec];
      return { ...prev, sections: nextSections };
    });
  };

  const handlePublishProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setStatusMessage("অনুগ্রহ করে পণ্যের নাম লিখুন।");
      return;
    }

    const saleNum = Number(form.salePrice) || Number(form.regularPrice) || 0;
    const regularNum = Number(form.regularPrice) || saleNum;
    const stockNum = Math.max(0, Number(form.stockQty) || 0);
    const customList = readCustomProducts();
    const targetId = editingId || `custom-${Date.now()}`;

    const existingItem =
      products.find((p) => String(p.id) === String(targetId)) ||
      hiddenProducts.find((p) => String(p.id) === String(targetId)) ||
      {};

    const manualVariants = form.variantsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const finalVariants =
      manualVariants.length > 0
        ? manualVariants
        : getAutoVariantsByCategoryAndName(
            form.category,
            form.subCategory,
            form.name
          );

    const colorsList = form.colorsText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    const combinedHighlightsSource = form.highlightsText.trim()
      ? form.highlightsText
      : form.tag;

    const highlightsList = combinedHighlightsSource
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const finalSections: SectionKey[] =
      form.sections.length > 0 ? form.sections : ["new-arrivals"];

    const updatedProduct: Record<string, unknown> = {
      ...existingItem,
      id: targetId,
      name: form.name.trim(),
      category: form.category,
      categoryLabel: getCategoryLabel(form.category),
      subCategory: form.subCategory.trim() || "General",
      regularPrice: regularNum,
      salePrice: saleNum,
      stock: stockNum,
      badge:
        form.badge.trim() ||
        (finalSections.includes("special-offers") ? "অফার" : "নতুন"),
      spec:
        highlightsList[0] ||
        form.tag.trim().split("\n")[0]?.trim() ||
        "প্রিমিয়াম কোয়ালিটি",
      bannerTitle: form.bannerTitle.trim(),
      bannerSubtitle: form.bannerSubtitle.trim(),
      variants: finalVariants,
      colors: colorsList,
      highlights: highlightsList,
      image:
        form.image.trim() ||
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
      youtubeUrl: form.youtubeUrl.trim(),
      description:
        form.description.trim() || "RuFaAn BD থেকে যাচাইকৃত মানসম্মত পণ্য।",
      sections: finalSections
    };

    const existsInCustom = customList.some(
      (item) => String(item.id) === String(targetId)
    );
    const nextCustomList = existsInCustom
      ? customList.map((item) =>
          String(item.id) === String(targetId)
            ? (updatedProduct as unknown as ProductItem)
            : item
        )
      : [updatedProduct as unknown as ProductItem, ...customList];

    writeCustomProducts(nextCustomList);

    const hiddenIds = readHiddenIds();
    if (hiddenIds.includes(String(targetId))) {
      writeHiddenIds(hiddenIds.filter((id) => id !== String(targetId)));
    }

    loadProducts();
    setEditingId(null);
    setForm(createEmptyForm());
    setActiveTab("all-products");
    setStatusMessage(
      editingId
        ? "পণ্যটি সফলভাবে এডিট ও আপডেট হয়েছে।"
        : "নতুন পণ্য সফলভাবে পোস্ট হয়েছে।"
    );
  };

  const handleEditProduct = (item: ProductItem) => {
    const rawItem = item as unknown as Record<string, unknown>;
    const currentSections: SectionKey[] = Array.isArray(rawItem.sections)
      ? (rawItem.sections as string[]).filter(
          (s): s is SectionKey =>
            s === "best-sellers" ||
            s === "new-arrivals" ||
            s === "special-offers"
        )
      : ["new-arrivals"];

    const highlightsArr = Array.isArray(rawItem.highlights)
      ? (rawItem.highlights as string[])
      : [];

    const colorsArr = Array.isArray(rawItem.colors)
      ? (rawItem.colors as string[])
      : [];

    setEditingId(String(item.id));
    setForm({
      id: String(item.id),
      name: item.name || "",
      category: (item.category as MainCategoryKey) || "all-products",
      subCategory: item.subCategory || "General",
      regularPrice: String(item.regularPrice ?? ""),
      salePrice: String(item.salePrice ?? ""),
      stockQty: String(rawItem.stock ?? 20),
      badge: item.badge || "",
      tag:
        highlightsArr.length > 0
          ? highlightsArr.join("\n\n")
          : item.spec || "",
      bannerTitle: String(rawItem.bannerTitle || ""),
      bannerSubtitle: String(rawItem.bannerSubtitle || ""),
      variantsText: Array.isArray(rawItem.variants)
        ? (rawItem.variants as string[]).join(", ")
        : "",
      colorsText: colorsArr.join(", "),
      highlightsText:
        highlightsArr.length > 0 ? highlightsArr.join("\n\n") : "",
      image: item.image || "",
      youtubeUrl: String(rawItem.youtubeUrl || ""),
      description: item.description || "",
      sections: currentSections
    });
    setActiveTab("new-product");
    setStatusMessage(`"${item.name}" এডিট করার জন্য ফর্মে খোলা হয়েছে।`);
  };

  const handleQuickStockChange = (item: ProductItem, nextStock: number) => {
    const safeStock = Math.max(0, Number(nextStock) || 0);
    const updatedItem = {
      ...item,
      stock: safeStock
    } as unknown as ProductItem;

    const customList = readCustomProducts();
    const existsInCustom = customList.some(
      (c) => String(c.id) === String(item.id)
    );
    const nextCustomList = existsInCustom
      ? customList.map((c) =>
          String(c.id) === String(item.id) ? updatedItem : c
        )
      : [updatedItem, ...customList];

    writeCustomProducts(nextCustomList);
    loadProducts();
    setStatusMessage(`"${item.name}"-এর স্টক ${safeStock} টি করা হয়েছে।`);
  };

  const handleQuickToggleSection = (item: ProductItem, sec: SectionKey) => {
    const rawItem = item as unknown as Record<string, unknown>;
    const existingSections: SectionKey[] = Array.isArray(rawItem.sections)
      ? (rawItem.sections as string[]).filter(
          (s): s is SectionKey =>
            s === "best-sellers" ||
            s === "new-arrivals" ||
            s === "special-offers"
        )
      : [];

    const hasSec = existingSections.includes(sec);
    const nextSections = hasSec
      ? existingSections.filter((s) => s !== sec)
      : [...existingSections, sec];

    const updatedItem = {
      ...item,
      badge:
        sec === "special-offers" && !hasSec
          ? "অফার"
          : item.badge || "নতুন",
      sections: nextSections
    } as ProductItem;

    const customList = readCustomProducts();
    const existsInCustom = customList.some(
      (c) => String(c.id) === String(item.id)
    );
    const nextCustomList = existsInCustom
      ? customList.map((c) =>
          String(c.id) === String(item.id) ? updatedItem : c
        )
      : [updatedItem, ...customList];

    writeCustomProducts(nextCustomList);
    loadProducts();
    setStatusMessage(`"${item.name}"-এর সেকশন সেটিংস আপডেট হয়েছে।`);
  };

  const handleDeleteOrHide = (item: ProductItem) => {
    const idStr = String(item.id);
    const hiddenIds = readHiddenIds();
    if (!hiddenIds.includes(idStr)) {
      writeHiddenIds([idStr, ...hiddenIds]);
    }
    setLastHiddenId(idStr);

    if (editingId === idStr) {
      setEditingId(null);
      setForm(createEmptyForm());
    }

    loadProducts();
    setStatusMessage(
      `"${item.name}" মুছে/হাইড করা হয়েছে। নিচ থেকে আনডু বা রিডু করে ফিরিয়ে আনতে পারবেন।`
    );
  };

  const handleRestoreOne = (idStr: string) => {
    const hiddenIds = readHiddenIds();
    const nextHidden = hiddenIds.filter((id) => String(id) !== String(idStr));
    writeHiddenIds(nextHidden);
    if (lastHiddenId === String(idStr)) {
      setLastHiddenId(nextHidden[0] || null);
    }
    loadProducts();
    setStatusMessage("পোস্টটি পুনরায় ফিরিয়ে আনা হয়েছে।");
  };

  const handleUndoRedo = () => {
    const hiddenIds = readHiddenIds();
    if (lastHiddenId && hiddenIds.includes(lastHiddenId)) {
      handleRestoreOne(lastHiddenId);
      return;
    }
    if (hiddenIds.length > 0) {
      handleRestoreOne(hiddenIds[0]);
      return;
    }
    setStatusMessage("ফিরিয়ে আনার মতো কোনো হাইড করা পোস্ট নেই।");
  };

  const updateOrderField = (
    orderId: string,
    patch: Partial<AdminOrderItem>
  ) => {
    const updated = orders.map((ord) =>
      ord.id === orderId ? { ...ord, ...patch } : ord
    );
    saveOrders(updated);
  };

  const handleAcceptPending = (orderId: string) => {
    updateOrderField(orderId, { status: "Confirmed" });
    setStatusMessage(
      `অর্ডার ${orderId} Pending থেকে Confirmed (এক্সেপ্ট) করা হয়েছে।`
    );
  };

  const handleCancelOrder = (orderId: string) => {
    updateOrderField(orderId, { status: "Cancelled" });
    setStatusMessage(`অর্ডার ${orderId} Cancelled করা হয়েছে।`);
  };

  const handleOrderSubmit = (orderId: string) => {
    setStatusMessage(
      `অর্ডার ${orderId} এর কুরিয়ার, জমা হিসাব ও স্ট্যাটাস সেভ হয়েছে।`
    );
  };

  const pendingCount = orders.filter((o) => o.status === "Pending").length;
  const courierCount = orders.filter(
    (o) => o.status === "Courier Shipped"
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;
  const totalRevenue = orders
    .filter((o) => o.status === "Delivered")
    .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

  const settledAmount = orders
    .filter((o) => o.status !== "Cancelled" && o.settled)
    .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

  const unsettledAmount = orders
    .filter((o) => o.status !== "Cancelled" && !o.settled)
    .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

  const courierSettlementSummary = couriers.map((cName) => {
    const cOrders = orders.filter(
      (o) => o.status !== "Cancelled" && o.courierName === cName
    );
    const settledSum = cOrders
      .filter((o) => Boolean(o.settled))
      .reduce((s, o) => s + (Number(o.totalPrice) || 0), 0);
    const pendingSum = cOrders
      .filter((o) => !o.settled)
      .reduce((s, o) => s + (Number(o.totalPrice) || 0), 0);

    return {
      courier: cName,
      parcelCount: cOrders.length,
      settledSum,
      pendingSum
    };
  });

  const filteredOrders = orders.filter((ord) => {
    const matchesStatus =
      orderFilter === "All" ? true : ord.status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return matchesStatus;
    const hay =
      `${ord.id} ${ord.customerName} ${ord.phone} ${ord.productName} ${ord.courierName} ${ord.trackingId}`.toLowerCase();
    return matchesStatus && hay.includes(q);
  });

  const filteredProducts = products.filter((item) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    const hay =
      `${item.name} ${item.categoryLabel || ""} ${item.subCategory || ""}`.toLowerCase();
    return hay.includes(q);
  });

  const previewAutoVariants = getAutoVariantsByCategoryAndName(
    form.category,
    form.subCategory,
    form.name
  );

  const parsedVariantsPreview = form.variantsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const parsedColorsPreview = form.colorsText
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen w-full bg-[#181b16] text-white font-sans">
      <header className="bg-[#1b3b1e] border-b border-[#2e5a32] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="text-xs sm:text-sm font-extrabold text-white hover:text-[#d99b26] transition"
          >
            ← স্টোর দেখুন
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-extrabold">
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(createEmptyForm());
                setActiveTab("new-product");
              }}
              className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] px-3.5 py-1.5 rounded-lg cursor-pointer transition"
            >
              + নতুন পণ্য পোস্ট করুন
            </button>

            <button
              type="button"
              onClick={() => {
                setOrderFilter("Pending");
                setActiveTab("orders-courier");
              }}
              className="bg-[#c2410c] hover:bg-[#ea580c] text-white px-3.5 py-1.5 rounded-lg cursor-pointer transition"
            >
              Pending ({pendingCount})
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setOrderFilter("All");
              setActiveTab("orders-courier");
            }}
            className="text-left bg-[#1e221b] hover:border-[#d99b26] border border-[#343b30] rounded-xl p-4 cursor-pointer transition"
          >
            <p className="text-xs text-neutral-300">মোট অর্ডার</p>
            <p className="text-xl sm:text-2xl font-extrabold text-white mt-1">
              {orders.length}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setOrderFilter("Pending");
              setActiveTab("orders-courier");
            }}
            className="text-left bg-[#1e221b] hover:border-[#d99b26] border border-[#343b30] rounded-xl p-4 cursor-pointer transition"
          >
            <p className="text-xs text-neutral-300">পেন্ডিং অর্ডার</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#d99b26] mt-1">
              {pendingCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setOrderFilter("Courier Shipped");
              setActiveTab("orders-courier");
            }}
            className="text-left bg-[#1e221b] hover:border-[#d99b26] border border-[#343b30] rounded-xl p-4 cursor-pointer transition"
          >
            <p className="text-xs text-neutral-300">কুরিয়ারে রয়েছে</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#93c5fd] mt-1">
              {courierCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setOrderFilter("Delivered");
              setActiveTab("orders-courier");
            }}
            className="text-left bg-[#1e221b] hover:border-[#d99b26] border border-[#343b30] rounded-xl p-4 cursor-pointer transition"
          >
            <p className="text-xs text-neutral-300">ডেলিভারি সম্পন্ন</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#4be885] mt-1">
              {deliveredCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setOrderFilter("Delivered");
              setActiveTab("orders-courier");
            }}
            className="text-left bg-[#1e221b] hover:border-[#d99b26] border border-[#343b30] rounded-xl p-4 cursor-pointer transition"
          >
            <p className="text-xs text-neutral-300">মোট আয় (Delivered)</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#d99b26] mt-1">
              ৳{totalRevenue}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("all-products")}
            className="text-left bg-[#1e221b] hover:border-[#d99b26] border border-[#343b30] rounded-xl p-4 cursor-pointer transition"
          >
            <p className="text-xs text-neutral-300">মোট প্রোডাক্ট</p>
            <p className="text-xl sm:text-2xl font-extrabold text-white mt-1">
              {products.length}
            </p>
          </button>
        </section>

        {statusMessage && (
          <div className="bg-[#1b3b1e] border border-[#d99b26] text-[#f5d08a] px-4 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage("")}
              className="text-xs text-white hover:text-[#d99b26] cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-3 bg-[#1e221b] border border-[#343b30] rounded-2xl p-4 space-y-2.5 lg:sticky lg:top-20">
            <p className="text-xs font-extrabold text-[#d99b26] px-2 pb-1 border-b border-[#2e352b]">
              অ্যাডমিন মেনু লিস্ট
            </p>

            <button
              type="button"
              onClick={() => setActiveTab("new-product")}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center justify-between ${
                activeTab === "new-product"
                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                  : "bg-[#22251f] text-white border-[#343b30] hover:border-[#d99b26]"
              }`}
            >
              <span>নতুন পণ্য পোস্ট করুন</span>
              <span>›</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("section-offer")}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center justify-between ${
                activeTab === "section-offer"
                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                  : "bg-[#22251f] text-white border-[#343b30] hover:border-[#d99b26]"
              }`}
            >
              <span>সেকশন ও অফার কন্ট্রোল</span>
              <span>›</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("orders-courier")}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center justify-between ${
                activeTab === "orders-courier"
                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                  : "bg-[#22251f] text-white border-[#343b30] hover:border-[#d99b26]"
              }`}
            >
              <span>অর্ডার ও কুরিয়ার ম্যানেজমেন্ট</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full ${
                  activeTab === "orders-courier"
                    ? "bg-[#181b16] text-[#d99b26]"
                    : "bg-[#1b3b1e] text-[#d99b26]"
                }`}
              >
                {orders.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("all-products")}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center justify-between ${
                activeTab === "all-products"
                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                  : "bg-[#22251f] text-white border-[#343b30] hover:border-[#d99b26]"
              }`}
            >
              <span>সব পণ্যগুলো দেখুন</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full ${
                  activeTab === "all-products"
                    ? "bg-[#181b16] text-[#d99b26]"
                    : "bg-[#1b3b1e] text-[#d99b26]"
                }`}
              >
                {products.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("landing-pages")}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center justify-between ${
                activeTab === "landing-pages"
                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                  : "bg-[#22251f] text-white border-[#343b30] hover:border-[#d99b26]"
              }`}
            >
              <span>ল্যান্ডিং পেজ ম্যানেজার</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full ${
                  activeTab === "landing-pages"
                    ? "bg-[#181b16] text-[#d99b26]"
                    : "bg-[#1b3b1e] text-[#d99b26]"
                }`}
              >
                {landingPages.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("store-settings")}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center justify-between ${
                activeTab === "store-settings"
                  ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                  : "bg-[#22251f] text-white border-[#343b30] hover:border-[#d99b26]"
              }`}
            >
              <span>স্টোর সেটিংস</span>
              <span>›</span>
            </button>
          </aside>

          <div className="lg:col-span-9 space-y-6">
            {activeTab === "new-product" && (
              <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#2e352b] pb-3">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white">
                    {editingId ? "পণ্য এডিট করুন" : "নতুন পণ্য পোস্ট করুন"}
                  </h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setForm(createEmptyForm());
                      }}
                      className="text-xs bg-[#2a2f26] text-neutral-200 px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      এডিট বাতিল করুন
                    </button>
                  )}
                </div>

                <form
                  onSubmit={handlePublishProduct}
                  className="space-y-4 text-xs sm:text-sm"
                >
                  <div>
                    <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                      পণ্যের নাম *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      placeholder="যেমন: শীতের প্রিমিয়াম হুডি / বাচ্চাদের সফট ব্লাঙ্কেট / স্মার্ট ওয়াচ"
                      className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ক্যাটাগরি
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          handleCategoryChange(e.target.value as MainCategoryKey)
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      >
                        <option value="all-products">সকল পণ্য</option>
                        <option value="offers">বিশেষ অফার</option>
                        {CATEGORY_MENU.map((cat) => (
                          <option key={cat.key} value={cat.key}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        সাব-ক্যাটাগরি
                      </label>
                      <input
                        type="text"
                        value={form.subCategory}
                        onChange={(e) =>
                          setForm({ ...form, subCategory: e.target.value })
                        }
                        placeholder="সাব-ক্যাটাগরি"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        রেগুলার প্রাইস (৳)
                      </label>
                      <input
                        type="number"
                        value={form.regularPrice}
                        onChange={(e) =>
                          setForm({ ...form, regularPrice: e.target.value })
                        }
                        placeholder="রেগুলার প্রাইস"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        সেল প্রাইস (৳)
                      </label>
                      <input
                        type="number"
                        value={form.salePrice}
                        onChange={(e) =>
                          setForm({ ...form, salePrice: e.target.value })
                        }
                        placeholder="সেল প্রাইস"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        স্টক সংখ্যা
                      </label>
                      <input
                        type="number"
                        value={form.stockQty}
                        onChange={(e) =>
                          setForm({ ...form, stockQty: e.target.value })
                        }
                        placeholder="যেমন: 20"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ব্যাজ
                      </label>
                      <input
                        type="text"
                        value={form.badge}
                        onChange={(e) =>
                          setForm({ ...form, badge: e.target.value })
                        }
                        placeholder="যেমন: অফার / নতুন / হট"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        পণ্যের বৈশিষ্ট্য / হাইলাইট (প্রতি লাইনে ১টি — পেজে ✓ চিহ্নসহ দেখাবে)
                      </label>
                      <textarea
                        rows={4}
                        value={form.highlightsText}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            highlightsText: e.target.value,
                            tag: e.target.value
                          })
                        }
                        placeholder={
                          "১০০% অরিজিনাল প্রিমিয়াম ফ্যাব্রিক\nআরামদায়ক ফিট ও নিখুঁত সেলাই\nদ্রুত ডেলিভারি সুবিধা"
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 leading-relaxed text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ব্যানার টাইটেল (ডিটেইলস পেজের উপরের শিরোনাম)
                      </label>
                      <input
                        type="text"
                        value={form.bannerTitle}
                        onChange={(e) =>
                          setForm({ ...form, bannerTitle: e.target.value })
                        }
                        placeholder="যেমন: শীতের বিশেষ আকর্ষণীয় পোশাক"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ব্যানার সাবটাইটেল
                      </label>
                      <input
                        type="text"
                        value={form.bannerSubtitle}
                        onChange={(e) =>
                          setForm({ ...form, bannerSubtitle: e.target.value })
                        }
                        placeholder="ব্যানারের সংক্ষিপ্ত সাবটাইটেল"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="bg-[#161914] border border-[#343b30] rounded-xl p-4 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        সাইজ অপশন (কমা দিয়ে লিখুন — খালি রাখলে ফ্যাশনে S, M, L, XL, XXL অটো আসবে)
                      </label>
                      <input
                        type="text"
                        value={form.variantsText}
                        onChange={(e) =>
                          setForm({ ...form, variantsText: e.target.value })
                        }
                        placeholder="যেমন: S, M, L, XL, XXL অথবা 40, 42, 45"
                        className="w-full bg-[#1e221b] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                      <div className="pt-1.5 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-[#d99b26] font-bold">
                          সাইজ প্রিভিউ:
                        </span>
                        {(parsedVariantsPreview.length > 0
                          ? parsedVariantsPreview
                          : previewAutoVariants
                        ).map((rawOpt, idx) => {
                          const isStruck =
                            rawOpt.startsWith("~") &&
                            rawOpt.endsWith("~") &&
                            rawOpt.length > 2;
                          const cleanOpt = isStruck
                            ? rawOpt.slice(1, -1).trim()
                            : rawOpt;
                          return (
                            <span
                              key={`${cleanOpt}-${idx}`}
                              className={`px-2.5 py-1 rounded-lg text-xs border ${
                                isStruck
                                  ? "line-through text-red-300/80 border-red-900/60 bg-red-950/30"
                                  : "text-[#f7e7c4] border-[#3d4638] bg-[#22251f] font-semibold"
                              }`}
                            >
                              {cleanOpt}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-[#2a3027] pt-3">
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        কালার সিলেক্ট করুন অপশন (কমা দিয়ে লিখুন — খালি রাখলে পেজে দেখাবে না)
                      </label>
                      <input
                        type="text"
                        value={form.colorsText}
                        onChange={(e) =>
                          setForm({ ...form, colorsText: e.target.value })
                        }
                        placeholder="যেমন: Black, Navy Blue, Olive, Maroon"
                        className="w-full bg-[#1e221b] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                      {parsedColorsPreview.length > 0 && (
                        <div className="pt-1.5 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-[#4be885] font-bold">
                            কালার প্রিভিউ:
                          </span>
                          {parsedColorsPreview.map((col, idx) => (
                            <span
                              key={`${col}-${idx}`}
                              className="px-2.5 py-1 rounded-lg text-xs border border-[#3d4638] bg-[#22251f] text-white font-semibold"
                            >
                              {col}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ছবির লিংক বা পাথ
                      </label>
                      <input
                        type="text"
                        value={form.image}
                        onChange={(e) =>
                          setForm({ ...form, image: e.target.value })
                        }
                        placeholder="/Banner.jpg অথবা ছবির URL"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        YouTube ভিডিও লিংক
                      </label>
                      <input
                        type="text"
                        value={form.youtubeUrl}
                        onChange={(e) =>
                          setForm({ ...form, youtubeUrl: e.target.value })
                        }
                        placeholder="https://youtube.com/watch?v=... বা youtu.be/..."
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="bg-[#161914] border border-[#343b30] rounded-xl p-3.5 space-y-2">
                    <p className="text-xs font-extrabold text-[#d99b26]">
                      হোম পেজের কোন সেকশনে দেখাবেন?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SECTION_OPTIONS.map((opt) => {
                        const active = form.sections.includes(opt.key);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => toggleFormSection(opt.key)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                              active
                                ? "bg-[#d99b26] text-[#181b16] border-[#d99b26]"
                                : "bg-[#22251f] text-neutral-300 border-[#3d4638]"
                            }`}
                          >
                            {active ? "✓ " : ""}
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                      বিস্তারিত বিবরণ
                    </label>
                    <textarea
                      rows={4}
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      placeholder="পণ্যের বিস্তারিত বিবরণ লিখুন..."
                      className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 leading-relaxed text-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold px-6 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer transition"
                  >
                    {editingId ? "আপডেট সেভ করুন" : "পণ্য পোস্ট করুন"}
                  </button>
                </form>
              </div>
            )}

            {activeTab === "section-offer" && (
              <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="border-b border-[#2e352b] pb-3">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white">
                    সেকশন ও অফার কন্ট্রোল
                  </h2>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    এক ক্লিকে কোন পণ্য বেস্ট সেলিং, নতুন পণ্য বা বিশেষ অফারে থাকবে তা নির্ধারণ করুন।
                  </p>
                </div>

                <div className="space-y-2.5">
                  {products.map((item) => {
                    const rawItem = item as unknown as Record<string, unknown>;
                    const currentSecs: SectionKey[] = Array.isArray(
                      rawItem.sections
                    )
                      ? (rawItem.sections as string[]).filter(
                          (s): s is SectionKey =>
                            s === "best-sellers" ||
                            s === "new-arrivals" ||
                            s === "special-offers"
                        )
                      : [];

                    return (
                      <div
                        key={`sec-${String(item.id)}`}
                        className="bg-[#22251f] border border-[#343b30] rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-sm text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-neutral-300">
                            ৳{item.salePrice}{" "}
                            <span className="line-through text-neutral-500">
                              ৳{item.regularPrice}
                            </span>{" "}
                            • ব্যাজ: {item.badge || "নতুন"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {SECTION_OPTIONS.map((opt) => {
                            const active = currentSecs.includes(opt.key);
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() =>
                                  handleQuickToggleSection(item, opt.key)
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                                  active
                                    ? "bg-[#1b3b1e] text-[#d99b26] border-[#d99b26]"
                                    : "bg-[#171a15] text-neutral-400 border-[#343b30] hover:text-white"
                                }`}
                              >
                                {active ? "✓ " : ""}
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "orders-courier" && (
              <div className="space-y-5">
                <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#2e352b] pb-3">
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold text-[#d99b26]">
                        কুরিয়ার অ্যাড ও সেটেলমেন্ট রিপোর্ট
                      </h2>
                      <p className="text-xs text-neutral-300 mt-0.5">
                        মোট কুরিয়ারে জমা হয়েছে:{" "}
                        <span className="text-[#4be885] font-extrabold">
                          ৳{settledAmount}
                        </span>{" "}
                        • জমা বাকি / পেন্ডিং:{" "}
                        <span className="text-[#f5d08a] font-extrabold">
                          ৳{unsettledAmount}
                        </span>
                      </p>
                    </div>

                    <form
                      onSubmit={handleAddCourier}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={newCourierName}
                        onChange={(e) => setNewCourierName(e.target.value)}
                        placeholder="নতুন কুরিয়ারের নাম (যেমন: Paperfly)"
                        className="bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold px-3.5 py-1.5 rounded-lg text-xs cursor-pointer shrink-0 transition"
                      >
                        + কুরিয়ার যোগ করুন
                      </button>
                    </form>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    {courierSettlementSummary.map((row) => (
                      <div
                        key={row.courier}
                        className="bg-[#161914] border border-[#2f362c] rounded-xl p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-sm text-white">
                            {row.courier}
                          </span>
                          <span className="text-[11px] bg-[#22251f] text-[#f7e7c4] px-2 py-0.5 rounded">
                            {row.parcelCount} পার্সেল
                          </span>
                        </div>
                        <p className="text-[#4be885] font-bold">
                          জমা হয়েছে: ৳{row.settledSum}
                        </p>
                        <p className="text-[#f5d08a] font-bold">
                          জমা বাকি: ৳{row.pendingSum}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col gap-3 border-b border-[#2e352b] pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h2 className="text-lg sm:text-xl font-extrabold text-white">
                        অর্ডার তালিকা ({filteredOrders.length})
                      </h2>

                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="নাম, মোবাইল নম্বর বা অর্ডার ID দিয়ে খুঁজুন..."
                        className="w-full sm:w-72 bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {(
                        [
                          { key: "All", label: "সব অর্ডার" },
                          { key: "Pending", label: "Pending" },
                          { key: "Confirmed", label: "Confirmed" },
                          { key: "Courier Shipped", label: "Courier Shipped" },
                          { key: "Delivered", label: "Delivered" },
                          { key: "Cancelled", label: "Cancelled" }
                        ] as { key: "All" | OrderStatusKey; label: string }[]
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setOrderFilter(tab.key)}
                          className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                            orderFilter === tab.key
                              ? "bg-[#d99b26] text-[#181b16]"
                              : "bg-[#242821] text-neutral-300 border border-[#3d4638]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <p className="text-xs sm:text-sm text-neutral-400 py-4">
                      এই ফিল্টার বা সার্চে কোনো অর্ডার পাওয়া যায়নি।
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {filteredOrders.map((ord) => {
                        const fraudInfo = evaluateFraudByPhone(
                          ord.phone,
                          orders
                        );
                        const isFraudOpen = checkedFraudOrderId === ord.id;

                        return (
                          <div
                            key={ord.id}
                            className="bg-[#22251f] border border-[#343b30] rounded-xl p-4 space-y-3.5 text-xs"
                          >
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                              <div className="lg:col-span-4 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-extrabold text-sm text-[#d99b26]">
                                    {ord.customerName} — {ord.phone}
                                  </p>
                                  <span className="bg-[#161914] border border-[#3d4638] text-[#f7e7c4] px-2 py-0.5 rounded text-[11px] font-bold">
                                    {ord.status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-neutral-400">
                                  অর্ডার ID: {ord.id}
                                </p>
                                <p className="text-neutral-300">{ord.address}</p>
                                <p className="text-white font-bold pt-1">
                                  {ord.productName}{" "}
                                  {ord.variantOrSize
                                    ? `(${ord.variantOrSize})`
                                    : ""}{" "}
                                  {ord.colorOption ? `• রঙ: ${ord.colorOption}` : ""}{" "}
                                  × {ord.quantity} ={" "}
                                  <span className="text-[#d99b26]">
                                    ৳{ord.totalPrice}
                                  </span>
                                </p>
                                <p className="text-[11px]">
                                  কুরিয়ার জমা:{" "}
                                  {ord.settled ? (
                                    <span className="text-[#4be885] font-extrabold">
                                      জমা হয়েছে (৳{ord.totalPrice})
                                    </span>
                                  ) : (
                                    <span className="text-[#f5d08a] font-bold">
                                      জমা বাকি
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="block text-[11px] text-neutral-300 mb-1">
                                    কুরিয়ার নাম
                                  </label>
                                  <select
                                    value={ord.courierName}
                                    onChange={(e) =>
                                      updateOrderField(ord.id, {
                                        courierName: e.target.value
                                      })
                                    }
                                    className="w-full bg-[#151813] border border-[#3d4638] rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
                                  >
                                    {couriers.map((cName) => (
                                      <option key={cName} value={cName}>
                                        {cName}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] text-neutral-300 mb-1">
                                    ট্র্যাকিং / কনসাইনমেন্ট ID
                                  </label>
                                  <input
                                    type="text"
                                    value={ord.trackingId}
                                    onChange={(e) =>
                                      updateOrderField(ord.id, {
                                        trackingId: e.target.value
                                      })
                                    }
                                    placeholder="Tracking ID"
                                    className="w-full bg-[#151813] border border-[#3d4638] rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] text-neutral-300 mb-1">
                                    কুরিয়ারে টাকা জমা হয়েছে?
                                  </label>
                                  <select
                                    value={ord.settled ? "yes" : "no"}
                                    onChange={(e) =>
                                      updateOrderField(ord.id, {
                                        settled: e.target.value === "yes"
                                      })
                                    }
                                    className="w-full bg-[#151813] border border-[#3d4638] rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
                                  >
                                    <option value="no">জমা বাকি</option>
                                    <option value="yes">জমা হয়েছে</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] text-neutral-300 mb-1">
                                    অ্যাডমিন / জমা নোট
                                  </label>
                                  <input
                                    type="text"
                                    value={ord.adminNote}
                                    onChange={(e) =>
                                      updateOrderField(ord.id, {
                                        adminNote: e.target.value
                                      })
                                    }
                                    placeholder="নোট লিখুন"
                                    className="w-full bg-[#151813] border border-[#3d4638] rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
                                  />
                                </div>
                              </div>

                              <div className="lg:col-span-3 space-y-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCheckedFraudOrderId(
                                      isFraudOpen ? null : ord.id
                                    )
                                  }
                                  className="w-full bg-[#242c38] hover:bg-[#2f3a4a] text-[#93c5fd] border border-[#3b5982] font-extrabold py-1.5 px-2.5 rounded-lg cursor-pointer transition"
                                >
                                  {isFraudOpen
                                    ? "যাচাই বন্ধ করুন"
                                    : "ফ্রড ও কুরিয়ার যাচাই করুন"}
                                </button>

                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleAcceptPending(ord.id)}
                                    className="bg-[#1b5e20] hover:bg-[#247a2b] text-white font-extrabold py-1.5 px-2 rounded-lg cursor-pointer transition"
                                  >
                                    Pending এক্সেপ্ট
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCancelOrder(ord.id)}
                                    className="bg-[#7f1d1d] hover:bg-[#991b1b] text-white font-extrabold py-1.5 px-2 rounded-lg cursor-pointer transition"
                                  >
                                    ক্যানসেল করুন
                                  </button>
                                </div>

                                <div>
                                  <label className="block text-[11px] text-neutral-300 mb-1">
                                    Order Status
                                  </label>
                                  <select
                                    value={ord.status}
                                    onChange={(e) =>
                                      updateOrderField(ord.id, {
                                        status: e.target.value as OrderStatusKey
                                      })
                                    }
                                    className="w-full bg-[#151813] border border-[#3d4638] rounded-lg px-2.5 py-1.5 text-white font-bold focus:outline-none"
                                  >
                                    <option value="Pending">Pending</option>
                                    <option value="Confirmed">Confirmed</option>
                                    <option value="Courier Shipped">
                                      Courier Shipped
                                    </option>
                                    <option value="Delivered">Delivered</option>
                                    <option value="Cancelled">Cancelled</option>
                                  </select>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleOrderSubmit(ord.id)}
                                  className="w-full bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold py-2 rounded-lg cursor-pointer transition"
                                >
                                  সাবমিট
                                </button>
                              </div>
                            </div>

                            {isFraudOpen && (
                              <div className="bg-[#161914] border border-[#343b30] rounded-xl p-3.5 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="font-extrabold text-[#f7e7c4]">
                                    নম্বর যাচাই ({ord.phone}): মোট কুরিয়ার চেষ্টা{" "}
                                    {fraudInfo.totalAttempts}টি •
                                    এক্সেপ্ট/ডেলিভারি{" "}
                                    <span className="text-[#4be885]">
                                      {fraudInfo.acceptedCount}টি
                                    </span>{" "}
                                    • রিটার্ন/ক্যানসেল{" "}
                                    <span className="text-red-300">
                                      {fraudInfo.rejectedCount}টি
                                    </span>
                                  </div>

                                  <span
                                    className={`px-2.5 py-1 rounded-md border font-extrabold text-[11px] ${fraudInfo.riskBadgeClass}`}
                                  >
                                    {fraudInfo.riskLabel}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                                  {fraudInfo.courierBreakdown.map((cRow) => (
                                    <div
                                      key={cRow.courier}
                                      className="bg-[#1e221b] border border-[#2e352b] rounded-lg px-3 py-2 flex items-center justify-between"
                                    >
                                      <span className="font-bold text-white">
                                        {cRow.courier}
                                      </span>
                                      <span>
                                        <span className="text-[#4be885] font-bold">
                                          এক্সেপ্ট {cRow.accepted}
                                        </span>{" "}
                                        /{" "}
                                        <span className="text-red-300 font-bold">
                                          রিজেক্ট {cRow.rejected}
                                        </span>
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "all-products" && (
              <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2e352b] pb-3">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white">
                    সব পণ্যগুলো দেখুন ({filteredProducts.length})
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="পণ্য খুঁজুন..."
                      className="bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleUndoRedo}
                      className="bg-[#252a21] hover:bg-[#30372b] text-[#f7e7c4] border border-[#3d4638] px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition"
                    >
                      ↶ আনডু / রিডু ({hiddenProducts.length})
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredProducts.map((item) => {
                    const rawItem = item as unknown as Record<string, unknown>;
                    const currentStock =
                      typeof rawItem.stock === "number"
                        ? rawItem.stock
                        : Number(rawItem.stock ?? 20);

                    return (
                      <div
                        key={String(item.id)}
                        className="bg-[#22251f] border border-[#343b30] hover:border-[#d99b26]/70 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-12 rounded-lg object-cover bg-[#151813] border border-[#343b30] shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-extrabold text-xs sm:text-sm text-white truncate">
                              {item.name}
                            </h3>
                            <p className="text-[11px] text-neutral-300 mt-0.5">
                              {item.categoryLabel || item.category} •{" "}
                              <span className="text-[#d99b26] font-extrabold">
                                ৳{item.salePrice}
                              </span>{" "}
                              •{" "}
                              <span
                                className={
                                  currentStock > 0
                                    ? "text-[#4be885] font-bold"
                                    : "text-red-300 font-bold"
                                }
                              >
                                {currentStock > 0
                                  ? `স্টক: ${currentStock} টি`
                                  : "স্টক আউট"}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1 bg-[#161914] border border-[#343b30] rounded-lg px-2 py-1 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickStockChange(item, currentStock - 1)
                              }
                              className="px-1.5 font-extrabold text-neutral-200 hover:text-[#d99b26] cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-1 font-bold text-[#f7e7c4]">
                              {currentStock}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickStockChange(item, currentStock + 1)
                              }
                              className="px-1.5 font-extrabold text-neutral-200 hover:text-[#d99b26] cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleEditProduct(item)}
                            className="bg-[#1f6f36] hover:bg-[#278742] text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition"
                          >
                            এডিট
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrHide(item)}
                            className="bg-[#991b1b] hover:bg-[#b91c1c] text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition"
                          >
                            মুছুন
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {hiddenProducts.length > 0 && (
                  <div className="bg-[#161914] border border-[#343b30] rounded-xl p-3.5 space-y-2">
                    <p className="text-xs font-extrabold text-[#d99b26]">
                      মুছে/হাইড করা পোস্ট ({hiddenProducts.length}) — রিডু / ফিরিয়ে আনুন
                    </p>
                    <div className="space-y-2">
                      {hiddenProducts.map((hItem) => (
                        <div
                          key={`hidden-${String(hItem.id)}`}
                          className="flex items-center justify-between gap-2 bg-[#1e221b] border border-[#2d342a] rounded-lg px-3 py-2 text-xs"
                        >
                          <span className="truncate text-neutral-200 font-semibold">
                            {hItem.name} (৳{hItem.salePrice})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRestoreOne(String(hItem.id))}
                            className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold px-2.5 py-1 rounded-md text-[11px] cursor-pointer shrink-0"
                          >
                            রিডু / ফিরিয়ে আনুন
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "landing-pages" && (
              <div className="space-y-6">
                <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#2e352b] pb-3">
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-white">
                        {editingLandingId
                          ? "ল্যান্ডিং পেজ এডিট করুন"
                          : "নতুন ল্যান্ডিং পেজ তৈরি করুন"}
                      </h2>
                      <p className="text-xs text-neutral-300 mt-0.5">
                        আলাদা অফার বা ক্যাম্পেইনের জন্য নিজস্ব লিংক (`/lp/...`) ও অর্ডার পেজ তৈরি করুন।
                      </p>
                    </div>
                    {editingLandingId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLandingId(null);
                          setLandingForm(createEmptyLandingForm());
                        }}
                        className="text-xs bg-[#2a2f26] text-neutral-200 px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        বাতিল করুন
                      </button>
                    )}
                  </div>

                  <form
                    onSubmit={handleSaveLandingPage}
                    className="space-y-4 text-xs sm:text-sm"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          বিদ্যমান পণ্য থেকে তথ্য নিন (ঐচ্ছিক)
                        </label>
                        <select
                          value={landingForm.productId}
                          onChange={(e) =>
                            handleSelectProductForLanding(e.target.value)
                          }
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        >
                          <option value="">-- কাস্টম ল্যান্ডিং পেজ --</option>
                          {products.map((p) => (
                            <option key={String(p.id)} value={String(p.id)}>
                              {p.name} (৳{p.salePrice})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          পেজ লিংক স্লাগ (`/lp/...`)
                        </label>
                        <input
                          type="text"
                          value={landingForm.slug}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              slug: e.target.value
                            })
                          }
                          placeholder="যেমন: winter-hoodie-offer"
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          ল্যান্ডিং পেজের প্রধান হেডলাইন *
                        </label>
                        <input
                          type="text"
                          value={landingForm.title}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              title: e.target.value
                            })
                          }
                          placeholder="যেমন: প্রিমিয়াম হুডিতে ধামাকা অফার!"
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          সাব-হেডলাইন / অফার বার্তা
                        </label>
                        <input
                          type="text"
                          value={landingForm.subtitle}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              subtitle: e.target.value
                            })
                          }
                          placeholder="যেমন: সীমিত স্টকে বিশেষ মূল্যছাড় ও ক্যাশ অন ডেলিভারি"
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          পেজের ধরন (ফ্যাশন / অ্যাক্সেসরিজ)
                        </label>
                        <select
                          value={landingForm.categoryType}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              categoryType: e.target.value as
                                | "fashion"
                                | "accessories"
                            })
                          }
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        >
                          <option value="fashion">
                            ফ্যাশন / পোশাক (সাইজ ফাঁকা থাকলে S, M, L, XL)
                          </option>
                          <option value="accessories">
                            অ্যাক্সেসরিজ / গ্যাজেট (সাইজ ফাঁকা থাকলে ডিফল্ট সাইজ নেই)
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          রিভিউ YouTube ভিডিও লিংক
                        </label>
                        <input
                          type="text"
                          value={landingForm.videoUrl}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              videoUrl: e.target.value
                            })
                          }
                          placeholder="https://youtube.com/watch?v=... বা youtu.be/..."
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          রেগুলার প্রাইস (৳)
                        </label>
                        <input
                          type="number"
                          value={landingForm.regularPrice}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              regularPrice: e.target.value
                            })
                          }
                          placeholder="যেমন: 1290"
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          অফার প্রাইস (৳)
                        </label>
                        <input
                          type="number"
                          value={landingForm.offerPrice}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              offerPrice: e.target.value
                            })
                          }
                          placeholder="যেমন: 890"
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                          সাইজ / অপশন (কমা দিয়ে, ঐচ্ছিক)
                        </label>
                        <input
                          type="text"
                          value={landingForm.variantsText}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              variantsText: e.target.value
                            })
                          }
                          placeholder="S, M, L, XL অথবা খালি রাখুন"
                          className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        হিরো ব্যানার / প্রধান ছবির লিংক বা পাথ
                      </label>
                      <input
                        type="text"
                        value={landingForm.heroImage}
                        onChange={(e) =>
                          setLandingForm({
                            ...landingForm,
                            heroImage: e.target.value
                          })
                        }
                        placeholder="/Banner.jpg অথবা ছবির URL"
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        কালেকশন শোকেসের ৩–৪টি ছবি (প্রতি লাইনে ১টি ছবির লিংক বা পাথ)
                      </label>
                      <textarea
                        rows={4}
                        value={landingForm.showcaseImagesText}
                        onChange={(e) =>
                          setLandingForm({
                            ...landingForm,
                            showcaseImagesText: e.target.value
                          })
                        }
                        placeholder={
                          "ছবি ১ এর লিংক বা পাথ\nছবি ২ এর লিংক বা পাথ\nছবি ৩ এর লিংক বা পাথ\nছবি ৪ এর লিংক বা পাথ (ঐচ্ছিক)"
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 leading-relaxed text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        মূল সুবিধা ও বৈশিষ্ট্য (প্রতি লাইনে ১টি)
                      </label>
                      <textarea
                        rows={4}
                        value={landingForm.featuresText}
                        onChange={(e) =>
                          setLandingForm({
                            ...landingForm,
                            featuresText: e.target.value
                          })
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 leading-relaxed text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        বিস্তারিত অফার বিবরণ
                      </label>
                      <textarea
                        rows={3}
                        value={landingForm.description}
                        onChange={(e) =>
                          setLandingForm({
                            ...landingForm,
                            description: e.target.value
                          })
                        }
                        placeholder="ক্যাম্পেইন বা অফারের বিস্তারিত তথ্য..."
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#f7e7c4] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={landingForm.isActive}
                          onChange={(e) =>
                            setLandingForm({
                              ...landingForm,
                              isActive: e.target.checked
                            })
                          }
                          className="accent-[#d99b26]"
                        />
                        <span>ল্যান্ডিং পেজটি লাইভ / সক্রিয় রাখুন</span>
                      </label>

                      <button
                        type="submit"
                        className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold px-6 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer transition"
                      >
                        {editingLandingId
                          ? "ল্যান্ডিং পেজ আপডেট করুন"
                          : "ল্যান্ডিং পেজ তৈরি করুন"}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-3.5">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#d99b26] border-b border-[#2e352b] pb-2.5">
                    তৈরি করা ল্যান্ডিং পেজসমূহ ({landingPages.length})
                  </h3>

                  {landingPages.length === 0 ? (
                    <p className="text-xs text-neutral-400">
                      এখনো কোনো ল্যান্ডিং পেজ তৈরি করা হয়নি।
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {landingPages.map((lp) => (
                        <div
                          key={lp.id}
                          className="bg-[#22251f] border border-[#343b30] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-extrabold text-sm text-white">
                                {lp.title}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  lp.isActive
                                    ? "bg-[#16361a] text-[#4be885]"
                                    : "bg-neutral-800 text-neutral-400"
                                }`}
                              >
                                {lp.isActive ? "ACTIVE" : "PAUSED"}
                              </span>
                            </div>
                            <p className="text-[#d99b26] font-mono">
                              /lp/{lp.slug}
                            </p>
                            <p className="text-neutral-300">
                              অফার মূল্য:{" "}
                              <strong className="text-white">
                                ৳{lp.offerPrice}
                              </strong>{" "}
                              <span className="line-through text-neutral-500">
                                ৳{lp.regularPrice}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Link
                              href={`/lp/${lp.slug}`}
                              target="_blank"
                              className="bg-[#1b3b1e] hover:bg-[#244d28] text-[#f7e7c4] border border-[#3d6e42] font-bold px-3 py-1.5 rounded-lg"
                            >
                              দেখুন ↗
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleCopyLandingLink(lp.slug)}
                              className="bg-[#252a21] hover:bg-[#31382c] text-white border border-[#3d4638] font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                            >
                              লিংক কপি
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditLandingPage(lp)}
                              className="bg-[#1f6f36] hover:bg-[#278742] text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                            >
                              এডিট
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLandingPage(lp.id)}
                              className="bg-[#991b1b] hover:bg-[#b91c1c] text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                            >
                              মুছুন
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "store-settings" && (
              <div className="bg-[#1e221b] border border-[#343b30] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="border-b border-[#2e352b] pb-3">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white">
                    স্টোর ও ডেলিভারি সেটিংস
                  </h2>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    ডেলিভারি চার্জ ও যোগাযোগ নম্বর এখান থেকে নির্ধারণ করুন।
                  </p>
                </div>

                <form
                  onSubmit={handleSaveStoreSettings}
                  className="space-y-4 text-xs sm:text-sm"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ঢাকার ভিতরে ডেলিভারি চার্জ (৳)
                      </label>
                      <input
                        type="number"
                        value={storeSettings.insideDhakaCharge}
                        onChange={(e) =>
                          setStoreSettings({
                            ...storeSettings,
                            insideDhakaCharge: e.target.value
                          })
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        ঢাকার বাহিরে ডেলিভারি চার্জ (৳)
                      </label>
                      <input
                        type="number"
                        value={storeSettings.outsideDhakaCharge}
                        onChange={(e) =>
                          setStoreSettings({
                            ...storeSettings,
                            outsideDhakaCharge: e.target.value
                          })
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        হটলাইন নম্বর
                      </label>
                      <input
                        type="text"
                        value={storeSettings.hotlinePhone}
                        onChange={(e) =>
                          setStoreSettings({
                            ...storeSettings,
                            hotlinePhone: e.target.value
                          })
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#f7e7c4] mb-1">
                        WhatsApp নম্বর
                      </label>
                      <input
                        type="text"
                        value={storeSettings.whatsappNumber}
                        onChange={(e) =>
                          setStoreSettings({
                            ...storeSettings,
                            whatsappNumber: e.target.value
                          })
                        }
                        className="w-full bg-[#151813] border border-[#3d4638] focus:border-[#d99b26] rounded-xl px-3.5 py-2 text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="bg-[#d99b26] hover:bg-[#c88a1e] text-[#181b16] font-extrabold px-6 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer transition"
                  >
                    সেটিংস সেভ করুন
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}