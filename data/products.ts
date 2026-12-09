export type MainCategoryKey =
  | "all-products"
  | "gadgets"
  | "fashion"
  | "accessories"
  | "home-living"
  | "beauty-care"
  | "trending"
  | "offers";

export type HomeSectionTag =
  | "best-sellers"
  | "new-arrivals"
  | "trending-products"
  | "special-offers";

export interface CategoryMenuItem {
  key: MainCategoryKey;
  label: string;
  subCategories: string[];
}

export const CATEGORY_MENU: CategoryMenuItem[] = [
  {
    key: "all-products",
    label: "সকল পণ্য",
    subCategories: ["New Arrivals", "Best Sellers"]
  },
  {
    key: "gadgets",
    label: "গ্যাজেট",
    subCategories: ["মোবাইল গ্যাজেট", "স্মার্ট ডিভাইস", "কম্পিউটার অ্যাক্সেসরিজ"]
  },
  {
    key: "fashion",
    label: "ফ্যাশন",
    subCategories: ["টি-শার্ট", "হুডি", "পোলো", "জার্সি"]
  },
  {
    key: "accessories",
    label: "অ্যাক্সেসরিজ",
    subCategories: ["ঘড়ি", "ওয়ালেট", "ব্যাগ", "সানগ্লাস"]
  },
  {
    key: "home-living",
    label: "হোম ও লিভিং",
    subCategories: ["কিচেন", "হোম ডেকোর", "অর্গানাইজার"]
  },
  {
    key: "beauty-care",
    label: "বিউটি ও কেয়ার",
    subCategories: ["স্কিন কেয়ার", "গ্রুমিং", "পার্সোনাল কেয়ার"]
  },
  {
    key: "trending",
    label: "ট্রেন্ডিং",
    subCategories: ["ভাইরাল প্রোডাক্ট", "জনপ্রিয় পণ্য"]
  },
  {
    key: "offers",
    label: "অফার",
    subCategories: ["ডিসকাউন্ট", "কম্বো অফার", "স্পেশাল ডিল"]
  }
];

export interface ProductItem {
  id: number;
  name: string;
  category: Exclude<MainCategoryKey, "all-products">;
  categoryLabel: string;
  subCategory: string;
  sections: HomeSectionTag[];
  spec: string;
  regularPrice: number;
  salePrice: number;
  image: string;
  badge: string;
  description: string;
  highlights: string[];
}

export const PRODUCTS: ProductItem[] = [
  {
    id: 1,
    name: "প্রিমিয়াম কটন পোলো ও টি-শার্ট সেট",
    category: "fashion",
    categoryLabel: "ফ্যাশন",
    subCategory: "পোলো",
    sections: ["best-sellers", "trending-products"],
    spec: "সাইজ: M, L, XL, XXL • পোলো",
    regularPrice: 1450,
    salePrice: 1090,
    image:
      "https://images.unsplash.com/photo-1622122201714-77da0ca8e5d2?auto=format&fit=crop&w=800&q=80",
    badge: "Best Seller",
    description:
      "আরামদায়ক ফেব্রিক ও পরিপাটি স্টিচিংয়ে তৈরি নিয়মিত ও ক্যাজুয়াল ব্যবহারের ফ্যাশন আইটেম।",
    highlights: [
      "আরামদায়ক ও শ্বাস-প্রশ্বাসযোগ্য ফেব্রিক",
      "নিখুঁত সেলাই ও রঙের স্থায়িত্ব",
      "ক্যাশ অন ডেলিভারি সুবিধা"
    ]
  },
  {
    id: 2,
    name: "স্মার্ট ওয়্যারলেস ইয়ারবাডস ও মোবাইল গ্যাজেট",
    category: "gadgets",
    categoryLabel: "গ্যাজেট",
    subCategory: "মোবাইল গ্যাজেট",
    sections: ["best-sellers", "trending-products", "special-offers"],
    spec: "ফাস্ট চার্জিং • মোবাইল গ্যাজেট",
    regularPrice: 1650,
    salePrice: 1290,
    image:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
    badge: "Trending",
    description:
      "ক্লিয়ার ভয়েস কল, ভালো ব্যাটারি ব্যাকআপ এবং দৈনন্দিন ব্যবহারের স্মার্ট মোবাইল গ্যাজেট।",
    highlights: [
      "স্থিতিশীল ওয়ারলেস কানেকশন",
      "পকেট-ফ্রেন্ডলি চার্জিং কেস",
      "কল ও মিউজিকের জন্য স্পষ্ট সাউন্ড"
    ]
  },
  {
    id: 3,
    name: "ক্লাসিক রিস্ট ওয়াচ ও লেদার ওয়ালেট কম্বো",
    category: "accessories",
    categoryLabel: "অ্যাক্সেসরিজ",
    subCategory: "ঘড়ি",
    sections: ["best-sellers", "special-offers"],
    spec: "ঘড়ি • প্রিমিয়াম অ্যাক্সেসরিজ",
    regularPrice: 1850,
    salePrice: 1390,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    badge: "Special Offer",
    description:
      "স্টাইলিশ লুক ও টেকসই বিল্ড কোয়ালিটির ঘড়ি ও অ্যাক্সেসরিজ কালেকশন।",
    highlights: [
      "আকর্ষণীয় ডায়াল ও আরামদায়ক স্ট্র্যাপ",
      "উপহার বা দৈনন্দিন ব্যবহারের উপযোগী",
      "সারাদেশে দ্রুত হোম ডেলিভারি"
    ]
  },
  {
    id: 4,
    name: "উইন্টার হুডি ও স্পোর্টস জার্সি কালেকশন",
    category: "fashion",
    categoryLabel: "ফ্যাশন",
    subCategory: "হুডি",
    sections: ["new-arrivals", "trending-products"],
    spec: "সাইজ: M, L, XL • হুডি",
    regularPrice: 1550,
    salePrice: 1190,
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
    badge: "New Arrival",
    description:
      "নতুন আসা আরামদায়ক হুডি ও ট্রেন্ডি ফ্যাশন কালেকশন।",
    highlights: [
      "টেকসই ও আরামদায়ক ফেব্রিক",
      "মডার্ন ফিট ও নিখুঁত ফিনিশিং",
      "সহজ সাইজ এক্সচেঞ্জ সুবিধা"
    ]
  },
  {
    id: 5,
    name: "মিনি পোর্টেবল স্মার্ট ডিভাইস / গ্যাজেট",
    category: "gadgets",
    categoryLabel: "গ্যাজেট",
    subCategory: "স্মার্ট ডিভাইস",
    sections: ["new-arrivals", "special-offers"],
    spec: "USB রিচার্জেবল • স্মার্ট ডিভাইস",
    regularPrice: 1150,
    salePrice: 850,
    image:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    badge: "New Arrival",
    description:
      "ডেস্ক, ট্রাভেল ও ঘরের কাজের জন্য হালকা ও বহনযোগ্য স্মার্ট ডিভাইস।",
    highlights: [
      "সহজে চার্জযোগ্য পোর্টেবল ডিজাইন",
      "হালকা ও সহজে বহনযোগ্য",
      "দৈনন্দিন কাজের জন্য উপযোগী"
    ]
  },
  {
    id: 6,
    name: "হোম ডেকোর ও কিচেন অর্গানাইজার সেট",
    category: "home-living",
    categoryLabel: "হোম ও লিভিং",
    subCategory: "হোম ডেকোর",
    sections: ["new-arrivals", "trending-products", "special-offers"],
    spec: "হোম ডেকোর • অর্গানাইজার",
    regularPrice: 1290,
    salePrice: 950,
    image:
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=800&q=80",
    badge: "Special Offer",
    description:
      "ঘর ও কিচেন গুছিয়ে রাখতে ও নান্দনিক সাজ দিতে হোম ও লিভিং আইটেম।",
    highlights: [
      "জায়গা সাশ্রয়ী ও পরিপাটি ডিজাইন",
      "টেকসই ম্যাটেরিয়াল",
      "ক্যাশ অন ডেলিভারি সুবিধা"
    ]
  }
];