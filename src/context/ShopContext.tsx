"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { fetchCatalog } from "@/utils/catalog";
import * as fpixel from "@/lib/fpixel";
import { fetchHero, type HeroContent } from "@/utils/hero";
import { fetchCategoriesSection, type CategoriesSection } from "@/utils/categories-section";
import { fetchReviewsSection, type ReviewsSection } from "@/utils/reviews-section";
import {
  addCustomLine,
  customLineCount,
  isLine,
  mergeDuplicateLines,
  removeCustomLine as withoutCustomLine,
  replaceCustomLine,
  repriceCustomLines,
  setCustomPreviewUrl,
  setCustomQuantity,
  syncCart,
  type CustomLineInput,
} from "@/utils/cart-lines";
import { customTitle, newId, type CustomLine } from "@/features/custom-necklace/cart";
import { MAX_CUSTOM_LINES } from "@/features/custom-necklace/pricing";
import type { NecklaceSpec } from "@/features/custom-necklace/types";
import {
  addBoxes,
  boxCount,
  boxesOf,
  fetchGiftBoxes,
  giftBoxTotal,
  syncGiftBoxes,
  withBoxes,
  type BoxCounts,
  type GiftBoxConfig,
} from "@/features/gift-box/gift-boxes";

// A color the shopper can pick (shown as a swatch); `image` is its own photo, or "" to use the product image
export interface ProductColor {
  name: string;
  hex: string;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  category: string; // a category key from the dashboard (see ShopCategory)
  price: number;
  oldPrice: number;
  rating: number;
  reviewsCount: number;
  image: string;
  description: string;
  stock: number;
  variants: string[];
  colors: ProductColor[];
}

export interface ShopCategory {
  key: string;
  name: { en: string; ar: string };
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant: string;
  selectedColor?: string; // "" or missing when the product has no colors
  giftBoxes?: BoxCounts; // gift boxes for this line by color, e.g. { pink: 1, black: 2 }; at most `quantity` in all
  giftBox?: string; // older bags: a single box color (read through boxesOf, replaced by giftBoxes on change)
  giftBoxQuantity?: number;
  custom?: CustomLine; // set on custom necklace lines only (identified by custom.lineId, never by product id)
}

interface ShopContextType {
  products: Product[];
  categories: ShopCategory[];
  categoryName: (key: string) => string;
  hero: HeroContent | null;
  categoriesSection: CategoriesSection | null;
  reviewsSection: ReviewsSection | null;
  giftBoxes: GiftBoxConfig | null; // null until the dashboard answers
  cart: CartItem[];
  wishlist: string[];
  lastAdded: { product: Product; color: string; at: number } | null; // drives the "added to bag" toast
  dismissLastAdded: () => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  addToCart: (product: Product, quantity?: number, variant?: string, color?: string, giftBoxes?: BoxCounts) => void;
  removeFromCart: (productId: string, variant: string, color?: string) => void;
  updateQuantity: (productId: string, quantity: number, variant: string, color?: string) => void;
  // Sets how many boxes of one color a line has; 0 takes that color off (the product stays)
  setGiftBoxQuantity: (productId: string, variant: string, color: string, boxColor: string, boxes: number) => void;
  toggleWishlist: (productId: string) => void;
  clearCart: () => void;
  // Custom necklace lines (see utils/cart-lines.ts). addCustomToCart returns false when the bag already holds the most designs allowed.
  addCustomToCart: (input: CustomLineInput) => boolean;
  updateCustomLine: (lineId: string, input: CustomLineInput) => void;
  removeCustomLine: (lineId: string) => void;
  updateCustomQuantity: (lineId: string, quantity: number) => void;
  setCustomLinePreviewUrl: (lineId: string, previewUrl: string) => void;
  repriceCustom: (priceOf: (spec: NecklaceSpec) => number) => void;
  refreshProducts: () => Promise<void>;
  cartTotal: number;
  cartCount: number;
  language: 'en' | 'ar';
  setLanguage: (lang: 'en' | 'ar') => void;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

// How often the storefront re-checks the dashboard for catalog changes
const CATALOG_POLL_MS = 15_000;

// Reuse unchanged product objects so polling doesn't reset UI that depends on them (e.g. a selected variant)
function keepIdentity(prev: Product[], incoming: Product[]): Product[] {
  return incoming.map((p) => {
    const old = prev.find((o) => o.id === p.id);
    return old && JSON.stringify(old) === JSON.stringify(p) ? old : p;
  });
}

// Bag line matching (isLine) and catalog sync (syncCart) live in utils/cart-lines.ts

// Dashboard data loaded on the server, so the first render already shows the live catalog
export interface InitialShopData {
  products: Product[];
  categories: ShopCategory[];
  hero: HeroContent | null;
  categoriesSection: CategoriesSection | null;
  reviewsSection: ReviewsSection | null;
}

export function ShopProvider({ children, initial }: { children: React.ReactNode; initial?: InitialShopData }) {
  // Catalog and categories come only from the dashboard — empty if the server couldn't reach it
  const [products, setProducts] = useState<Product[]>(initial?.products ?? []);
  const [categories, setCategories] = useState<ShopCategory[]>(initial?.categories ?? []);
  const categoryListJsonRef = useRef(JSON.stringify(initial?.categories ?? []));
  // null until the dashboard answers — Hero then falls back to the built-in translations
  const [hero, setHero] = useState<HeroContent | null>(initial?.hero ?? null);
  const heroJsonRef = useRef(initial?.hero ? JSON.stringify(initial.hero) : "");
  const [categoriesSection, setCategoriesSection] = useState<CategoriesSection | null>(initial?.categoriesSection ?? null);
  const categoriesJsonRef = useRef(initial?.categoriesSection ? JSON.stringify(initial.categoriesSection) : "");
  // null until the dashboard answers — CustomerReviews then falls back to the screenshots bundled in public/reviews
  const [reviewsSection, setReviewsSection] = useState<ReviewsSection | null>(initial?.reviewsSection ?? null);
  const reviewsJsonRef = useRef(initial?.reviewsSection ? JSON.stringify(initial.reviewsSection) : "");
  const [giftBoxes, setGiftBoxes] = useState<GiftBoxConfig | null>(null);
  const giftBoxesJsonRef = useRef("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [lastAdded, setLastAdded] = useState<ShopContextType["lastAdded"]>(null);
  const dismissLastAdded = useCallback(() => setLastAdded(null), []);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [language, setLanguage] = useState<'en' | 'ar'>('en');

  const productsRef = useRef<Product[]>(initial?.products ?? []);

  const applyCatalog = useCallback((incoming: Product[]) => {
    const list = keepIdentity(productsRef.current, incoming);
    productsRef.current = list;
    setProducts(list);
    setCart((prev) => syncCart(prev, list));
    setWishlist((prev) => {
      const kept = prev.filter((id) => list.some((p) => p.id === id));
      return kept.length === prev.length ? prev : kept;
    });
  }, []);

  const applyCategories = useCallback((list: ShopCategory[] | undefined) => {
    if (!list) return; // older dashboard without categories — keep the current list
    const json = JSON.stringify(list);
    if (json === categoryListJsonRef.current) return;
    categoryListJsonRef.current = json;
    setCategories(list);
    // A filter on a category that no longer exists would show nothing
    setSelectedCategory((prev) => (prev === "All" || list.some((c) => c.key === prev) ? prev : "All"));
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      const { products: list, categories: cats } = await fetchCatalog();
      applyCatalog(list);
      applyCategories(cats);
    } catch (e) {
      // Dashboard offline: keep showing the last known catalog
      console.warn("Could not refresh catalog from dashboard", e);
    }
  }, [applyCatalog, applyCategories]);

  // Pull the live catalog from the dashboard, then keep it fresh (poll + tab focus)
  useEffect(() => {
    const load = () => {
      fetchCatalog()
        .then(({ products: list, categories: cats }) => {
          applyCatalog(list);
          applyCategories(cats);
        })
        .catch((e) => console.warn("Could not load catalog from dashboard", e));
      fetchHero()
        .then((next) => {
          const json = JSON.stringify(next);
          if (json === heroJsonRef.current) return; // unchanged — skip the re-render
          heroJsonRef.current = json;
          setHero(next);
        })
        .catch((e) => console.warn("Could not load hero content from dashboard", e));
      fetchCategoriesSection()
        .then((next) => {
          const json = JSON.stringify(next);
          if (json === categoriesJsonRef.current) return;
          categoriesJsonRef.current = json;
          setCategoriesSection(next);
        })
        .catch((e) => console.warn("Could not load categories section from dashboard", e));
      fetchReviewsSection()
        .then((next) => {
          const json = JSON.stringify(next);
          if (json === reviewsJsonRef.current) return;
          reviewsJsonRef.current = json;
          setReviewsSection(next);
        })
        .catch((e) => console.warn("Could not load reviews section from dashboard", e));
      fetchGiftBoxes()
        .then((next) => {
          const json = JSON.stringify(next);
          if (json === giftBoxesJsonRef.current) return;
          giftBoxesJsonRef.current = json;
          setGiftBoxes(next);
          // A box the dashboard stopped offering leaves the bag (its product stays)
          setCart((prev) => syncGiftBoxes(prev, next));
        })
        .catch((e) => console.warn("Could not load gift boxes from dashboard", e));
    };
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, CATALOG_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", load);
    };
  }, [applyCatalog, applyCategories]);

  // Load cart and wishlist from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem("aurea_cart");
    const savedWishlist = localStorage.getItem("aurea_wishlist");
    if (savedCart) {
      try {
        setCart(mergeDuplicateLines(JSON.parse(savedCart)));
      } catch (e) {
        console.error(e);
      }
    }
    if (savedWishlist) {
      try {
        setWishlist(JSON.parse(savedWishlist));
      } catch (e) {
        console.error(e);
      }
    }
    const savedLanguage = localStorage.getItem("aurea_language");
    if (savedLanguage === 'en' || savedLanguage === 'ar') {
      setLanguage(savedLanguage);
    }
  }, []);

  // Save cart and wishlist when changed
  useEffect(() => {
    localStorage.setItem("aurea_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("aurea_wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem("aurea_language", language);
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const addToCart = (product: Product, quantity = 1, variant?: string, color?: string, giftBoxes: BoxCounts = {}) => {
    if (product.stock <= 0) return;
    const selectedVariant = variant || product.variants[0] || "Standard";
    const selectedColor = product.colors.some((c) => c.name === color) ? color! : product.colors[0]?.name ?? "";
    
    setCart((prev) => {
      // Never let the bag hold more units than the dashboard has in stock (across all variants)
      const inBag = prev.filter((item) => item.product.id === product.id).reduce((n, item) => n + item.quantity, 0);
      const addable = Math.min(quantity, product.stock - inBag);
      if (addable <= 0) return prev;

      // Pieces and boxes add up when the same line is already in the bag (never more boxes than pieces)
      const existing = prev.find((item) => isLine(item, product.id, selectedVariant, selectedColor));
      if (existing) {
        const merged = withBoxes({ ...existing, quantity: existing.quantity + addable }, addBoxes(boxesOf(existing), giftBoxes));
        return prev.map((item) => (item === existing ? merged : item));
      }
      return [...prev, withBoxes({ product, quantity: addable, selectedVariant, selectedColor }, giftBoxes)];
    });
    
    // Google Tag Manager - GA4 add_to_cart event
    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: "add_to_cart",
        ecommerce: {
          currency: "EGP",
          value: product.price * quantity,
          items: [
            {
              item_id: product.id,
              item_name: product.name,
              price: product.price,
              quantity: quantity,
            },
          ],
        },
      });
    }

    fpixel.event("AddToCart", {
      currency: fpixel.CURRENCY,
      value: product.price * quantity,
      content_ids: [product.id],
      content_name: product.name,
      content_category: product.category,
      content_type: "product",
      contents: [{ id: product.id, quantity, item_price: product.price }],
    });

    // Confirm with a toast that links to the cart page
    setLastAdded({ product, color: selectedColor, at: Date.now() });
  };

  const removeFromCart = (productId: string, variant: string, color = "") => {
    setCart((prev) => prev.filter((item) => !isLine(item, productId, variant, color)));
  };

  const updateQuantity = (productId: string, quantity: number, variant: string, color = "") => {
    if (quantity <= 0) {
      removeFromCart(productId, variant, color);
      return;
    }
    setCart((prev) => {
      const target = prev.find((item) => isLine(item, productId, variant, color));
      if (!target) return prev;
      const otherVariants = prev
        .filter((item) => item.product.id === productId && item !== target)
        .reduce((n, item) => n + item.quantity, 0);
      const capped = Math.min(quantity, Math.max(target.product.stock - otherVariants, 1));
      // Fewer pieces than boxes: the boxes come down too
      const next = Object.keys(boxesOf(target)).length ? withBoxes({ ...target, quantity: capped }, boxesOf(target)) : { ...target, quantity: capped };
      return prev.map((item) => (item === target ? next : item));
    });
  };

  const setGiftBoxQuantity = (productId: string, variant: string, color: string, boxColor: string, boxes: number) => {
    setCart((prev) => {
      const target = prev.find((item) => isLine(item, productId, variant, color));
      if (!target) return prev;
      const current = boxesOf(target);
      const count = Math.max(0, Math.floor(boxes));
      // No room for another box: one per piece at most
      if (count > (current[boxColor] ?? 0) && boxCount(current) >= target.quantity) return prev;
      const others = { ...current };
      delete others[boxColor];
      const next = withBoxes(target, count ? { ...current, [boxColor]: count } : others);
      return prev.map((item) => (item === target ? next : item));
    });
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  // ---------- custom necklace lines ----------

  const addCustomToCart = (input: CustomLineInput) => {
    if (customLineCount(cart) >= MAX_CUSTOM_LINES) return false;
    const lineId = newId();
    setCart((prev) => addCustomLine(prev, input, lineId));
    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: "add_to_cart",
        ecommerce: { currency: "EGP", value: input.price, items: [{ item_id: `custom-${input.spec.kind}-necklace`, item_name: customTitle(input.spec, "en"), price: input.price, quantity: 1 }] },
      });
    }
    const customId = `custom-${input.spec.kind}-necklace`;
    fpixel.event("AddToCart", {
      currency: fpixel.CURRENCY,
      value: input.price,
      content_ids: [customId],
      content_name: customTitle(input.spec, "en"),
      content_category: "custom",
      content_type: "product",
      contents: [{ id: customId, quantity: 1, item_price: input.price }],
    });
    // The toast shows the design photo and its name in the shopper's language
    setLastAdded({
      product: { id: lineId, name: customTitle(input.spec, language), category: "custom", price: input.price, oldPrice: 0, rating: 0, reviewsCount: 0, image: input.preview, description: "", stock: 1, variants: [], colors: [] },
      color: "",
      at: Date.now(),
    });
    return true;
  };

  const updateCustomLine = (lineId: string, input: CustomLineInput) => setCart((prev) => replaceCustomLine(prev, lineId, input));
  const removeCustomLine = (lineId: string) => setCart((prev) => withoutCustomLine(prev, lineId));
  const updateCustomQuantity = (lineId: string, quantity: number) => setCart((prev) => setCustomQuantity(prev, lineId, quantity));
  const setCustomLinePreviewUrl = (lineId: string, previewUrl: string) => setCart((prev) => setCustomPreviewUrl(prev, lineId, previewUrl));
  const repriceCustom = useCallback((priceOf: (spec: NecklaceSpec) => number) => setCart((prev) => repriceCustomLines(prev, priceOf)), []);

  // Localized display name of a category key (Arabic falls back to English)
  const categoryName = (key: string) => {
    const c = categories.find((x) => x.key === key);
    return (language === "ar" && c?.name.ar) || c?.name.en || key;
  };

  // Includes the gift boxes picked for each line
  const cartTotal = cart.reduce((total, item) => total + item.product.price * item.quantity + giftBoxTotal(item, giftBoxes), 0);
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <ShopContext.Provider
      value={{
        products,
        categories,
        categoryName,
        hero,
        categoriesSection,
        reviewsSection,
        giftBoxes,
        cart,
        wishlist,
        lastAdded,
        dismissLastAdded,
        wishlistOpen,
        setWishlistOpen,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        sortBy,
        setSortBy,
        addToCart,
        removeFromCart,
        updateQuantity,
        setGiftBoxQuantity,
        toggleWishlist,
        clearCart,
        addCustomToCart,
        updateCustomLine,
        removeCustomLine,
        updateCustomQuantity,
        setCustomLinePreviewUrl,
        repriceCustom,
        refreshProducts,
        cartTotal,
        cartCount,
        language,
        setLanguage,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error("useShop must be used within a ShopProvider");
  }
  return context;
}
