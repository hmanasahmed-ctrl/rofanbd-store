import { PRODUCTS, ProductItem, MainCategoryKey } from "./products";

export const CUSTOM_PRODUCTS_STORAGE_KEY = "rufaan_custom_products_v1";
export const HIDDEN_PRODUCTS_STORAGE_KEY = "rufaan_hidden_default_products_v1";

export interface CustomProductSection {
  title: string;
  body: string;
}

export interface CustomProductInput {
  id: string;
  name: string;
  category: MainCategoryKey;
  categoryLabel: string;
  subCategory: string;
  salePrice: number;
  regularPrice: number;
  badge: string;
  spec: string;
  image: string;
  youtubeUrl?: string;
  description: string;
  bannerTitle?: string;
  bannerSubtitle?: string;
  variants?: string[];
  highlights?: string[];
  sections?: CustomProductSection[];
}

export function getCustomProductsFromStorage(): CustomProductInput[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getHiddenDefaultProductIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HIDDEN_PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function getCombinedProducts(): ProductItem[] {
  const customList = getCustomProductsFromStorage();
  const hiddenIds = getHiddenDefaultProductIds();

  const customMap = new Map<string, CustomProductInput>();
  for (const item of customList) {
    if (item.id) {
      customMap.set(String(item.id), item);
    }
  }

  const mappedDefaults: ProductItem[] = PRODUCTS.filter(
    (p) => !hiddenIds.includes(String(p.id))
  ).map((p) => {
    const overridden = customMap.get(String(p.id));
    if (!overridden) return p;
    return {
      ...p,
      name: overridden.name || p.name,
      category: overridden.category || p.category,
      categoryLabel: overridden.categoryLabel || p.categoryLabel,
      subCategory: overridden.subCategory || p.subCategory,
      salePrice:
        typeof overridden.salePrice === "number"
          ? overridden.salePrice
          : p.salePrice,
      regularPrice:
        typeof overridden.regularPrice === "number"
          ? overridden.regularPrice
          : p.regularPrice,
      badge: overridden.badge || p.badge,
      spec: overridden.spec || p.spec,
      image: overridden.image || p.image,
      description: overridden.description || p.description
    };
  });

  const defaultIdSet = new Set(PRODUCTS.map((p) => String(p.id)));
  const purelyCustomAsProducts: ProductItem[] = customList
    .filter((item) => !defaultIdSet.has(String(item.id)))
    .map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      categoryLabel: item.categoryLabel,
      subCategory: item.subCategory,
      salePrice: item.salePrice,
      regularPrice: item.regularPrice,
      badge: item.badge,
      spec: item.spec,
      image: item.image,
      description: item.description
    }));

  return [...purelyCustomAsProducts, ...mappedDefaults];
}