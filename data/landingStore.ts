"use client";

export interface LandingPageItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  heroImage: string;
  showcaseImages: string[];
  videoUrl: string;
  productId: string;
  productName: string;
  categoryType: "fashion" | "accessories";
  regularPrice: number;
  offerPrice: number;
  variants: string[];
  features: string[];
  description: string;
  isActive: boolean;
  createdAt: string;
}

export const LANDING_PAGES_STORAGE_KEY = "rufaanbd_landing_pages_v1";

export function normalizeSlug(input: string): string {
  const cleaned = String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return cleaned || `offer-${Date.now()}`;
}

export const INITIAL_LANDING_PAGES: LandingPageItem[] = [
  {
    id: "lp-101",
    slug: "special-combo-offer",
    title: "আমাদের নতুন কালেকশন প্রিমিয়াম হুডি ও বিশেষ অফারে স্টক ক্লিয়ারেন্স",
    subtitle: "সীমিত স্টকে প্রিমিয়াম কোয়ালিটি পণ্যে বিশেষ ছাড় ও সারাদেশে ক্যাশ অন ডেলিভারি",
    heroImage:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
    showcaseImages: [],
    videoUrl: "",
    productId: "",
    productName: "প্রিমিয়াম হুডি কালেকশন",
    categoryType: "fashion",
    regularPrice: 1490,
    offerPrice: 990,
    variants: ["S", "M", "L", "XL"],
    features: [
      "১০০% অরিজিনাল ও যাচাইকৃত মানসম্মত পণ্য",
      "হাতে পেয়ে চেক করে মূল্য পরিশোধের সুবিধা",
      "ঢাকা ও সারাদেশে দ্রুত হোম ডেলিভারি",
      "নরম, আরামদায়ক ও টেকসই ফিনিশিং"
    ],
    description:
      "এই বিশেষ অফার ল্যান্ডিং পেজ থেকে সরাসরি অর্ডার করলে পাচ্ছেন আকর্ষণীয় ছাড় ও অগ্রাধিকার ডেলিভারি। স্টক শেষ হওয়ার আগেই বুকিং নিশ্চিত করুন।",
    isActive: true,
    createdAt: "আজ"
  }
];

export function getLandingPages(): LandingPageItem[] {
  if (typeof window === "undefined") return INITIAL_LANDING_PAGES;
  try {
    const raw = localStorage.getItem(LANDING_PAGES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        LANDING_PAGES_STORAGE_KEY,
        JSON.stringify(INITIAL_LANDING_PAGES)
      );
      return INITIAL_LANDING_PAGES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((item) => ({
          ...item,
          showcaseImages: Array.isArray(item.showcaseImages)
            ? item.showcaseImages
            : [],
          videoUrl: String(item.videoUrl || ""),
          categoryType:
            item.categoryType === "accessories" ? "accessories" : "fashion"
        }))
      : INITIAL_LANDING_PAGES;
  } catch {
    return INITIAL_LANDING_PAGES;
  }
}

export function saveLandingPages(list: LandingPageItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LANDING_PAGES_STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("storage"));
}